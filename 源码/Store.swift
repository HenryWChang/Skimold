import Foundation
import Darwin
struct Problem: LocalizedError {
    let message: String
    init(_ m:String){message=m}
    var errorDescription:String? { message }
}
typealias Files = [String:String]
struct Store {
    let fm = FileManager.default
    var root:URL?
    var previous: Files = [:]
    static let overview = "00-总览.md"
    func valid(_ key:String) -> Bool {
        key == Self.overview || key.range(of:"^素材/C[0-9]{2,9}/U[0-9]{3,9}\\.md$",options:.regularExpression) != nil
    }
    func scan(_ url:URL)throws -> Files {
        var files:Files=[:]
        func walk(_ dir:URL,_ prefix:String)throws {
            let v=try dir.resourceValues(forKeys:[.isSymbolicLinkKey,.isDirectoryKey])
            guard v.isSymbolicLink != true && v.isDirectory == true else { throw Problem("不能使用链接目录。") }
            for f in try fm.contentsOfDirectory(at:dir,includingPropertiesForKeys:nil){
                let name=f.lastPathComponent
                let key=prefix+name
                let a=try f.resourceValues(forKeys:[.isSymbolicLinkKey,.isRegularFileKey,.isDirectoryKey,.linkCountKey])
                guard a.isSymbolicLink != true else {throw Problem("包内不允许符号链接。")}
                if a.isDirectory == true && (key == "素材" || key.range(of:"^素材/C[0-9]{2,9}$",options:.regularExpression) != nil) {
                    try walk(f,key+"/")
                } else if a.isRegularFile == true && name == ".DS_Store" { continue }
                else if valid(key) && a.isRegularFile == true && a.linkCount == 1 {
                    files[key]=try String(contentsOf:f,encoding:.utf8)
                } else {throw Problem("请选择独立的 Skimold 包。目录含未知文件、文件夹或链接，未继续读取。")}
            }
        }
        try walk(url,"")
        guard files[Self.overview] != nil else { throw Problem("未找到 00-总览.md。") }
        return files
    }
    func identical(_ a:Files, _ b:Files)->Bool {
        a.count==b.count && a.allSatisfy{ k,v in b[k]?.utf8.elementsEqual(v.utf8) == true }
    }
    mutating func save(_ files:Files,to url:URL,create:Bool,keepOriginalAt backup:URL?=nil)throws {
        guard let index=files[Self.overview],files.keys.allSatisfy(valid) else {throw Problem("无法保存：文件名不合规。")}
        let parent=url.deletingLastPathComponent()
        let stage=backup ?? parent.appendingPathComponent(".skimold-"+UUID().uuidString,isDirectory:true)
        if create && fm.fileExists(atPath:url.path){throw Problem("同名文件或目录已存在，请换个名称。")}
        if !create {
            guard root==url,identical(try scan(url),previous) else {throw Problem("磁盘中的文件已改变。请选择“另存为”保留两个版本。")}
        }
        try fm.createDirectory(at:stage,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        var clean=true
        defer{ if clean {try? fm.removeItem(at:stage)} }
        try fm.createDirectory(at:stage.appendingPathComponent("素材"),withIntermediateDirectories:false)
        for part in index.components(separatedBy:"\n") where part.range(of:"^目录：`素材/C[0-9]{2,9}/`$",options:.regularExpression) != nil {
            let path=String(part.dropFirst(4).dropLast())
            try fm.createDirectory(at:stage.appendingPathComponent(path),withIntermediateDirectories:true)
        }
        for (key,value) in files {
            let f=stage.appendingPathComponent(key)
            try fm.createDirectory(at:f.deletingLastPathComponent(),withIntermediateDirectories:true)
            try Data(value.utf8).write(to:f,options:.withoutOverwriting)
        }
        guard identical(try scan(stage),files) else {throw Problem("写入校验未通过。")}
        if !create, !identical(try scan(url),previous) {throw Problem("磁盘内容刚刚改变，请另存为。")}
        let result=renamex_np(stage.path,url.path,UInt32(create ? RENAME_EXCL : RENAME_SWAP))
        guard result==0 else { throw Problem("无法安全写入，请另存到可写的本机目录，避免同名文件或网络盘。") }
        clean=false
        if !create && backup==nil {
            // Only discard a verified former generation of this dedicated app package.
            if let old=try? scan(stage),identical(old,previous) {try? fm.removeItem(at:stage)}
        }
        root=url;previous=files
    }
}

// The library is separate from the signed application and survives upgrades.
struct PackageLibrary {
    let support:URL
    private let fm=FileManager.default
    private var base:URL {support.appendingPathComponent("Skimold",isDirectory:true)}
    var root:URL {base.appendingPathComponent("Packages",isDirectory:true)}
    private func prepare() throws {
        for dir in [base,root] {
            if !fm.fileExists(atPath:dir.path) {
                try fm.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
            }
            let values=try dir.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
            guard values.isDirectory==true,values.isSymbolicLink != true else {throw Problem("包库目录不可用，请检查本机目录。")}
        }
    }
    static func validate(_ name:String)throws {
        guard !name.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty,!name.hasPrefix("."),
              name.rangeOfCharacter(from:CharacterSet(charactersIn:"/:").union(.controlCharacters))==nil,
              name.utf8.count<=200 else {throw Problem("包名不能为空，不能以点开头、包含斜线或冒号或超过 200 个字节。")}
    }
    func folder(_ name:String)throws -> URL {
        try Self.validate(name)
        try prepare()
        return root.appendingPathComponent(name,isDirectory:true)
    }
    func names()throws -> [String] {
        try prepare()
        let keys:Set<URLResourceKey>=[.isDirectoryKey,.isSymbolicLinkKey,.contentModificationDateKey]
        let entries=try fm.contentsOfDirectory(at:root,includingPropertiesForKeys:Array(keys),options:.skipsHiddenFiles)
        var rows:[(String,Date)]=[]
        for entry in entries {
            guard let item=try? entry.resourceValues(forKeys:keys),item.isDirectory==true,item.isSymbolicLink != true,
                  fm.fileExists(atPath:entry.appendingPathComponent(Store.overview).path) else{continue}
            rows.append((entry.lastPathComponent,item.contentModificationDate ?? .distantPast))
        }
        return rows.sorted { $0.1 == $1.1 ? $0.0.localizedStandardCompare($1.0) == .orderedAscending : $0.1 > $1.1 }.map{$0.0}
    }

    // Archive a freshly validated snapshot, never the live package or its siblings.
    static let readerFolder="Skimold"
    func export(_ files:Files,name:String,to zip:URL,current:URL?,attachments:Files=[:])throws {
        try Self.validate(name)
        let parent=zip.deletingLastPathComponent().resolvingSymlinksInPath().standardizedFileURL
        guard zip.pathExtension.lowercased()=="zip" else {throw Problem("请使用 .zip 扩展名。")}
        for location in [root,current].compactMap({$0}) {
            let path=location.resolvingSymlinksInPath().standardizedFileURL.path
            guard parent.path != path && !parent.path.hasPrefix(path+"/") else {throw Problem("请将压缩包导出到工作包和包库以外的目录。")}
        }
        let work=fm.temporaryDirectory.appendingPathComponent("Skimold-"+UUID().uuidString,isDirectory:true)
        try fm.createDirectory(at:work,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        defer {try? fm.removeItem(at:work)}
        let source=work.appendingPathComponent(name,isDirectory:true)
        var snapshot=Store()
        try snapshot.save(files,to:source,create:true)
        if !attachments.isEmpty {
            let dir=source.appendingPathComponent(Self.readerFolder,isDirectory:true)
            try fm.createDirectory(at:dir,withIntermediateDirectories:false)
            for (key,text) in attachments {
                guard ["reader.cjs","reader.py","index.json"].contains(key) else{throw Problem("阅读附件名称无效。")}
                try Data(text.utf8).write(to:dir.appendingPathComponent(key),options:.withoutOverwriting)
            }
        }
        let archive=work.appendingPathComponent(".archive.zip")
        let task=Process()
        task.executableURL=URL(fileURLWithPath:"/usr/bin/ditto")
        task.arguments=["-c","-k","--keepParent","--norsrc","--noextattr","--noacl",source.path,archive.path]
        task.standardError=FileHandle.nullDevice
        try task.run()
        task.waitUntilExit()
        guard task.terminationStatus==0 else {throw Problem("压缩未完成，请检查可用磁盘空间。")}
        if !attachments.isEmpty {try Self.markUTF8(archive)}
        try fm.setAttributes([.posixPermissions:0o600],ofItemAtPath:archive.path)
        // Copy across volumes first, then commit atomically, including confirmed replacements.
        let stage=parent.appendingPathComponent(".skimold-"+UUID().uuidString+".tmp")
        try fm.copyItem(at:archive,to:stage)
        defer {try? fm.removeItem(at:stage)}
        guard rename(stage.path,zip.path)==0 else{throw Problem("无法写入压缩包，请重新选择导出位置。")}
    }

    // ditto writes UTF-8 names without the ZIP encoding bit. Set it in both
    // headers of this freshly generated ZIP32 before publishing the archive.
    private static func markUTF8(_ url:URL)throws {
        let invalid=Problem("无法确认导出文件名编码或 ZIP 超出容量。")
        var data=try Data(contentsOf:url)
        let end=data.count-22
        func short(_ p:Int)->Int {Int(data[p]) | Int(data[p+1])<<8}
        func long(_ p:Int)->Int {short(p) | short(p+2)<<16}
        guard end>=0,data.count<=256*1024*1024,long(end)==0x06054b50 else{throw invalid}
        var pos=long(end+16)
        for _ in 0..<short(end+10) {
            guard pos+46<=end,long(pos)==0x02014b50 else{throw invalid}
            let local=long(pos+42),n=short(pos+28),start=pos+46
            guard local+30<=pos,long(local)==0x04034b50,start+n<=end,
                  String(data:data[start..<start+n],encoding:.utf8) != nil else{throw invalid}
            data[pos+9] |= 0x08
            data[local+7] |= 0x08
            pos=start+n+short(pos+30)+short(pos+32)
        }
        guard pos==end else{throw invalid}
        try data.write(to:url)
    }
}

extension PackageLibrary {
    func existing(_ name:String)throws -> URL {
        let url=try folder(name)
        let attr=try url.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
        guard attr.isDirectory==true,attr.isSymbolicLink != true,
              fm.fileExists(atPath:url.appendingPathComponent(Store.overview).path) else{
            throw Problem("工作包已移走或不再有效，请重新打开包库。")
        }
        return url
    }
    func insert(_ files:Files,as name:String)throws {
        var writer=Store()
        try writer.save(files,to:folder(name),create:true)
    }
    // Use the backup location as staging. A successful atomic swap leaves
    // the original directory intact, including empty folders and metadata.
    func installUpgrade(_ files:Files,over original:Files,at url:URL)throws {
        guard url.deletingLastPathComponent().standardizedFileURL.path==root.standardizedFileURL.path else{
            throw Problem("只能自动升级本机包库中的工作包。")
        }
        let backups=base.appendingPathComponent("UpgradeBackups",isDirectory:true)
        if !fm.fileExists(atPath:backups.path) {
            try fm.createDirectory(at:backups,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        }
        let attr=try backups.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
        guard attr.isDirectory==true,attr.isSymbolicLink != true else{throw Problem("升级备份目录不可用，原包已保留。")}
        let backup=backups.appendingPathComponent(url.lastPathComponent+"-"+UUID().uuidString,isDirectory:true)
        var writer=Store(root:url,previous:original)
        try writer.save(files,to:url,create:false,keepOriginalAt:backup)
    }
    func renamePackage(_ name:String,to newName:String)throws -> URL {
        let source=try existing(name),target=try folder(newName)
        if name==newName{return source}
        guard renamex_np(source.path,target.path,UInt32(RENAME_EXCL))==0 else{
            throw Problem("无法重命名，请检查是否有同名包或目录不可写。")
        }
        return target
    }
    func isCurrent(_ url:URL,_ current:URL?) -> Bool {
        guard let current=current else{return false}
        if url.standardizedFileURL.path==current.standardizedFileURL.path{return true}
        guard let a=try? url.resourceValues(forKeys:[.fileResourceIdentifierKey]).fileResourceIdentifier,
              let b=try? current.resourceValues(forKeys:[.fileResourceIdentifierKey]).fileResourceIdentifier else{return false}
        return a.isEqual(b)
    }
}

// A single local view record, outside the package and its exported archive.
extension PackageLibrary {
    private var workspaceFile:URL {base.appendingPathComponent("Workspace.json")}
    func saveWorkspace(at url:URL?,view:[String:Any]?)throws {
        guard let url,let view,url.deletingLastPathComponent().standardizedFileURL.path == root.standardizedFileURL.path else{
            if fm.fileExists(atPath:workspaceFile.path){
                try prepare()
                try fm.removeItem(at:workspaceFile)
            }
            return
        }
        try prepare()
        let data=try JSONSerialization.data(withJSONObject:["name":url.lastPathComponent,"view":view])
        try data.write(to:workspaceFile,options:.atomic)
    }
    func loadWorkspace()throws -> (URL,[String:Any])? {
        try prepare()
        guard fm.fileExists(atPath:workspaceFile.path) else{return nil}
        let info=try workspaceFile.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey])
        guard info.isRegularFile==true,info.isSymbolicLink != true,
              let record=try JSONSerialization.jsonObject(with:Data(contentsOf:workspaceFile)) as? [String:Any],
              let name=record["name"] as? String,let view=record["view"] as? [String:Any]
        else {throw Problem("上次的工作区记录不可用。")}
        return (try existing(name),view)
    }
}
