import Foundation

@main struct DeliveryTest {
    static func main()throws {
        let fm=FileManager.default
        let base=URL(fileURLWithPath:fm.currentDirectoryPath)
        let scratch=base.appendingPathComponent(".build/delivery")
        let resources=base.appendingPathComponent("源码")
        let lib=PackageLibrary(support:scratch)
        for source in CommandLine.arguments.dropFirst() {
            let name=URL(fileURLWithPath:source).deletingPathExtension().lastPathComponent
            let original=try JSONDecoder().decode(Files.self,from:Data(contentsOf:URL(fileURLWithPath:source)))
            let zip=scratch.appendingPathComponent(name+".zip")
            try lib.exportForAI(original,name:name,to:zip,current:nil,resources:resources)
            let restored=try PackageArchive.read(zip)
            try restored.validate(resources:resources)
            precondition(Store().identical(original,restored.files))
            print("PASS",name,"原样导出、导入，Markdown 逐字节一致")
        }
    }
}
