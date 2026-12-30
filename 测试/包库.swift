import Foundation
@main struct Test {
    static func main() throws {
        let fm=FileManager.default,tmp=fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try fm.createDirectory(at:tmp,withIntermediateDirectories:false)
        defer{try? fm.removeItem(at:tmp)}
        let lib=PackageLibrary(support:tmp)
        var store=Store()
        func rejects(_ action:()throws->Void){do{try action();fatalError("must reject")}catch{}}
        let title="新建工作包 🌙",url=try lib.folder(title),zip=tmp.appendingPathComponent("测试导出.zip")
        let original:Files=[Store.overview:"目录：`素材/C01/`\n目录：`素材/C02/`\n","素材/C01/U001.md":"版本一"]
        try store.save(original,to:url,create:true)
        rejects{try store.save(original,to:url,create:true)}
        rejects{_=try lib.folder("../测试")}
        let second=try lib.folder("另一个包")
        var other=Store()
        try other.save(original,to:second,create:true)
        let sym=try lib.folder("链接")
        try fm.createSymbolicLink(at:sym,withDestinationURL:second)
        let workspace=tmp.appendingPathComponent("Skimold/Workspace.json")
        let empty=try lib.loadWorkspace()
        precondition(empty==nil)
        let state:[String:Any]=["active":"U001","pages":[["id":"U001","top":42]]]
        try lib.saveWorkspace(at:url,view:state)
        let session=try lib.loadWorkspace()
        precondition(session?.0.path==url.path && session?.1["active"] as? String=="U001")
        let text=try String(contentsOf:workspace,encoding:.utf8)
        precondition(!text.contains("版本一") && !text.contains("素材/"))
        try lib.saveWorkspace(at:tmp.appendingPathComponent("外部包"),view:state)
        precondition(!fm.fileExists(atPath:workspace.path))
        try Data("not JSON".utf8).write(to:workspace)
        rejects{_=try lib.loadWorkspace()}
        for bad in ["链接","../外部包","已移走"]{
            try JSONSerialization.data(withJSONObject:["name":bad,"view":state]).write(to:workspace)
            rejects{_=try lib.loadWorkspace()}
        }
        try lib.saveWorkspace(at:nil,view:nil)
        precondition(!fm.fileExists(atPath:workspace.path))
        print("PASS 工作区独立保存、外部包隔离、损坏记录、无效路径、链接和失效包")
        let names=try lib.names()
        precondition(Set(names)==Set([title,"另一个包"]))
        var edited=original
        edited["素材/C01/U001.md"]="版本二"+String(repeating:"长文测试🍀",count:50000)
        rejects{try lib.export(edited,name:title,to:url.appendingPathComponent("x.zip"),current:url)}
        try lib.export(original,name:title,to:zip,current:nil)
        try lib.export(edited,name:title,to:zip,current:url)
        let dest=tmp.appendingPathComponent("展开")
        let t=Process()
        t.executableURL=URL(fileURLWithPath:"/usr/bin/ditto");t.arguments=["-x","-k",zip.path,dest.path]
        try t.run();t.waitUntilExit()
        precondition(t.terminationStatus==0)
        let roots=try fm.contentsOfDirectory(atPath:dest.path)
        let extracted=dest.appendingPathComponent(title)
        let saved=try store.scan(url),opened=try store.scan(extracted)
        precondition(roots==[title] && store.identical(saved,original) && store.identical(opened,edited))
        precondition(fm.fileExists(atPath:extracted.appendingPathComponent("素材/C02").path))
        print("PASS 包库、同名保护、链接、路径、ZIP 覆盖、未保存快照、解压逐字节核对、空目录与隔离")
    }
}
