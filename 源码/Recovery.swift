import Foundation
import Darwin

// At most one pending edit per running editor. A live process holds an
// exclusive lock on its directory, including across atomic file replacements.
final class RecoverySlot {
    private let fm=FileManager.default
    private let dir:URL
    private var fd:Int32
    private var payload:URL { dir.appendingPathComponent("Draft.plist") }
    private struct Draft:Codable {let name:String;let files:Files}
    private static func container(_ library:PackageLibrary)->URL {
        library.root.deletingLastPathComponent().appendingPathComponent("Recovery",isDirectory:true)
    }
    private init?(_ dir:URL){
        let descriptor=open(dir.path,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC)
        guard descriptor>=0 else{return nil}
        guard flock(descriptor,LOCK_EX|LOCK_NB)==0 else{close(descriptor);return nil}
        self.dir=dir;fd=descriptor
    }
    deinit {close(fd)}
    static func create(in library:PackageLibrary)throws -> RecoverySlot {
        let parent=container(library)
        let fm=FileManager.default
        if !fm.fileExists(atPath:parent.path) {
            try fm.createDirectory(at:parent,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        }
        let info=try parent.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
        guard info.isDirectory==true,info.isSymbolicLink != true else{throw Problem("恢复目录不可用。")}
        let dir=parent.appendingPathComponent(UUID().uuidString,isDirectory:true)
        try fm.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        guard let slot=RecoverySlot(dir) else{throw Problem("无法锁定临时草稿。")}
        return slot
    }
    // Check for a pending draft before resuming any saved workspace.
    static func interrupted(in library:PackageLibrary)->RecoverySlot? {
        let parent=container(library)
        let fm=FileManager.default
        guard (try? parent.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink)==false,
              let dirs=try? fm.contentsOfDirectory(at:parent,includingPropertiesForKeys:nil) else{return nil}
        for dir in dirs where UUID(uuidString:dir.lastPathComponent) != nil {
            guard let slot=RecoverySlot(dir),
                  let info=try? slot.payload.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.linkCountKey]),
                  info.isRegularFile==true,info.isSymbolicLink != true,info.linkCount==1 else{continue}
            return slot
        }
        return nil
    }
    func write(_ files:Files,name:String)throws {
        try PackageLibrary.validate(name)
        let encoder=PropertyListEncoder()
        encoder.outputFormat = .binary
        try encoder.encode(Draft(name:name,files:files)).write(to:payload,options:.atomic)
    }
    func discard()throws {
        if fm.fileExists(atPath:payload.path){try fm.removeItem(at:payload)}
        // Never recursively delete unknown items.
        _ = rmdir(dir.path)
    }
    func restore(in library:PackageLibrary,resources:URL)throws -> String {
        let draft=try PropertyListDecoder().decode(Draft.self,from:Data(contentsOf:payload))
        try PackageLibrary.validate(draft.name)
        let overview=draft.files[Store.overview] ?? ""
        let dirs=overview.components(separatedBy:"\n").compactMap{ line -> String? in
            guard line.range(of:"^目录：`素材/C[0-9]{2,9}/`$",options:.regularExpression) != nil else{return nil}
            return String(line.dropFirst(7).dropLast(2))
        }
        let restored=try PackageArchive(name:draft.name,files:draft.files,categories:Array(Set(dirs))).prepared(resources:resources)
        var base=String(draft.name.prefix(74))
        while base.utf8.count>156 {base.removeLast()}
        var suffix=1
        while true {
            let name=base+" 恢复副本"+(suffix==1 ? "":" \(suffix)")
            let url=try library.folder(name)
            if !fm.fileExists(atPath:url.path) {
                try library.insert(restored.archive.files,as:name)
                try discard()
                return name
            }
            suffix+=1
        }
    }
}

// Only accessed by the serial save queue. Successful commits have no recovery
// version; a failed write keeps the latest candidate until retry or discard.
final class PendingEdit {
    private var slot:RecoverySlot?
    private var revision:Int?
    func stage(_ files:Files,name:String,rev:Int,library:PackageLibrary)throws {
        if revision==rev{return}
        if slot==nil {slot=try RecoverySlot.create(in:library)}
        try slot!.write(files,name:name)
        revision=rev
    }
    func clear()throws {
        try slot?.discard()
        slot=nil;revision=nil
    }
}
