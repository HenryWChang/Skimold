import Foundation
@main struct Test {
 static func main() throws {
    let fm=FileManager.default
    let tmp=fm.temporaryDirectory.appendingPathComponent("skimold-test-"+UUID().uuidString)
    try fm.createDirectory(at:tmp,withIntermediateDirectories:false)
    defer{try? fm.removeItem(at:tmp)}
    var s=Store()
    let root=tmp.appendingPathComponent("abc")
    var a:Files=["00-总览.md":"目录：`素材/C01/`\n\n目录：`素材/C02/`","素材/C01/U001.md":"【单元】"]
    try s.save(a,to:root,create:true)
    let b=try s.scan(root);precondition(a==b);precondition(fm.fileExists(atPath:root.appendingPathComponent("素材/C02").path))
    func rejects(_ fn:() throws ->Void){do {try fn();fatalError("must reject")}catch{}}
    rejects{try s.save(a,to:root,create:true)}
    a["素材/C01/U001.md"]="中文 🌊\n"+String(repeating:"长稿。",count:60000)
    try s.save(a,to:root,create:false)
    let b2=try s.scan(root);precondition(b2==a)
    let item=root.appendingPathComponent("素材/C01/U001.md")
    try "外部修改".write(to:item,atomically:true,encoding:.utf8)
    rejects{try s.save(a,to:root,create:false)}
    let protected=try String(contentsOf:item,encoding:.utf8);precondition(protected=="外部修改")
    try fm.createSymbolicLink(at:root.appendingPathComponent("素材/C01/U002.md"),withDestinationURL:item)
    rejects{_ = try s.scan(root)}
    rejects{try s.save(["../x":"1","00-总览.md":"2"],to:tmp.appendingPathComponent("bad"),create:true)}
    print("PASS Native create, reopen, empty folder, duplicate, update, external change, symlink & invalid path checks")
 }
}
