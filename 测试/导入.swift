import Foundation
@main struct ImportTest {
 static func main()throws {
    let fm=FileManager.default
    let tmp=fm.temporaryDirectory.appendingPathComponent("Skimold-import-"+UUID().uuidString)
    try fm.createDirectory(at:tmp,withIntermediateDirectories:false)
    defer{try? fm.removeItem(at:tmp)}
    let lib=PackageLibrary(support:tmp)
    let resources=URL(fileURLWithPath:fm.currentDirectoryPath).appendingPathComponent("源码")
    let fixture=URL(fileURLWithPath:fm.currentDirectoryPath).appendingPathComponent(".build/import-fixtures")
    let json=try Data(contentsOf:fixture.appendingPathComponent("good.json"))
    let files=try JSONDecoder().decode(Files.self,from:json)
    let title="导入 🌙",zip=tmp.appendingPathComponent("换过文件名.zip")
    try lib.export(files,name:title,to:zip,current:nil)
    let archive=try PackageArchive.read(zip)
    try archive.validate(resources:resources)
    precondition(archive.name==title && Store().identical(files,archive.files))
    try lib.insert(archive.files,as:title)
    func reject(_ name:String,_ action:()throws->Void){
        do{try action();fatalError("accepted: "+name)}catch{}
    }
    reject("duplicate"){try lib.insert(files,as:title)}
    let source=try lib.existing(title)
    let copy="工作包副本"
    try lib.insert(Store().scan(source),as:copy)
    reject("rename conflict"){_=try lib.renamePackage(title,to:copy)}
    let renamed=try lib.renamePackage(title,to:"改名")
    let saved=try Store().scan(renamed)
    precondition(saved==files && !fm.fileExists(atPath:source.path))
    let before=try lib.names()
    var bad=0
    for item in try fm.contentsOfDirectory(at:fixture,includingPropertiesForKeys:nil) where item.pathExtension=="zip" {
       if item.lastPathComponent.hasPrefix("good-"){
           try PackageArchive.read(item).validate(resources:resources)
       }else{
           reject(item.lastPathComponent){try PackageArchive.read(item).validate(resources:resources)}
           bad+=1
       }
    }
    let after=try lib.names()
    precondition(bad>=16 && before==after)
    print("PASS 导出再导入、中文包名、内容一致、重名保护、独立复制、重命名，拒绝 \(bad) 个不合格 ZIP")
 }
}
