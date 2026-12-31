import Foundation
import JavaScriptCore
import Darwin

@main struct RecoveryTest {
    static func main() throws {
        let fm=FileManager.default
        let resources=URL(fileURLWithPath:fm.currentDirectoryPath).appendingPathComponent("源码")
        let code=try ["reading","writing","table","book","blocks","model"].map{
            try String(contentsOf:resources.appendingPathComponent($0+".js"),encoding:.utf8)
        }.joined(separator:"\n")
        let context=JSContext()!
        let make=context.evaluateScript("(function(t){\n"+code+"\nconst p=Model.demo();p.intro+=t;Model.category(p,'空白');return Model.forDisk(p)})")!
        func fixture(_ value:String)->Files {make.call(withArguments:[value])!.toDictionary() as! Files}
        let name="中断测试"
        if CommandLine.arguments.count>1{
            let lib=PackageLibrary(support:URL(fileURLWithPath:CommandLine.arguments[1]))
            let edit=PendingEdit()
            try edit.stage(fixture("第一笔"),name:name,rev:1,library:lib)
            try edit.stage(fixture("最后内容"),name:name,rev:2,library:lib)
            // Abnormal termination of this fixture-only process. No application is targeted.
            _ = withExtendedLifetime(edit){raise(SIGKILL)}
            exit(2)
        }
        let tmp=fm.temporaryDirectory.appendingPathComponent("RecoveryTest-"+UUID().uuidString)
        try fm.createDirectory(at:tmp,withIntermediateDirectories:false)
        defer{try? fm.removeItem(at:tmp)}
        let lib=PackageLibrary(support:tmp)
        let original=fixture("已保存")
        try lib.insert(original,as:name)
        try lib.insert(original,as:name+" 恢复副本")
        let edit=PendingEdit()
        try edit.stage(fixture("临时"),name:name,rev:1,library:lib)
        precondition(RecoverySlot.interrupted(in:lib)==nil,"active window")
        try edit.clear()
        let recoveryDir=tmp.appendingPathComponent("Skimold/Recovery")
        let clean=try fm.contentsOfDirectory(atPath:recoveryDir.path)
        precondition(clean.isEmpty && RecoverySlot.interrupted(in:lib)==nil,"normal close")
        func interrupt()throws {
            let proc=Process()
            proc.executableURL=URL(fileURLWithPath:CommandLine.arguments[0])
            proc.arguments=[tmp.path]
            try proc.run();proc.waitUntilExit()
            precondition(proc.terminationReason == .uncaughtSignal && proc.terminationStatus==SIGKILL)
        }
        try interrupt()
        guard let dead=RecoverySlot.interrupted(in:lib) else{fatalError("missed interruption")}
        precondition(RecoverySlot.interrupted(in:lib)==nil,"double offer")
        let restored=try dead.restore(in:lib,resources:resources)
        let saved=try Store().scan(lib.existing(name))
        let draft=try Store().scan(lib.existing(restored))
        precondition(restored==name+" 恢复副本 2" && saved==original && draft==fixture("最后内容"))
        precondition(RecoverySlot.interrupted(in:lib)==nil,"repeated recovery")
        try interrupt()
        try RecoverySlot.interrupted(in:lib)!.discard()
        let names=try lib.names()
        precondition(names.count==3 && RecoverySlot.interrupted(in:lib)==nil)
        print("PASS 正常清除、排除活跃窗口、异常中断、仅最新草稿、恢复不覆盖、同名保护、丢弃")
    }
}
