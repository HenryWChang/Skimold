import Foundation
import JavaScriptCore
import zlib
import CryptoKit

// Read only the stored and deflated ZIP32 entries used by Skimold exports.
// No archive pathname is ever used to create a file.
struct PackageArchive {
    let name:String
    let files:Files
    let categories:[String]
    private static let invalid=Problem("ZIP 结构损坏或格式不支持，请选择 Skimold 导出的完整 ZIP。")
    static let limit=256*1024*1024
    static func read(_ url:URL)throws -> PackageArchive {
        let info=try url.resourceValues(forKeys:[.isRegularFileKey,.fileSizeKey,.isSymbolicLinkKey])
        guard info.isRegularFile==true,info.isSymbolicLink != true,url.pathExtension.lowercased()=="zip" else{throw invalid}
        let oversized=Problem("包太大。ZIP 文件及解压后的总内容各不能超过 256 MiB。")
        guard let size=info.fileSize,size<=limit else{throw oversized}
        let handle=try FileHandle(forReadingFrom:url)
        defer{try? handle.close()}
        guard let data=try handle.read(upToCount:size+1),data.count==size,size>=22 else{throw invalid}
        func u16(_ p:Int)->Int{Int(data[p]) | Int(data[p+1])<<8}
        func u32(_ p:Int)->Int{u16(p) | u16(p+2)<<16}
        let end=size-22
        guard u32(end)==0x06054b50,u32(end+4)==0,u16(end+20)==0,
              u16(end+8)==u16(end+10),u32(end+12)+u32(end+16)==end else{throw invalid}
        let start=u32(end+16)
        var pos=start,root:String?,seen=Set<String>(),files=Files(),cats=Set<String>()
        var total=0,ranges:[Range<Int>]=[],hasFolder=false
        let paths=Store()
        var attachments=Set<String>(),hasReaderDir=false
        for _ in 0..<u16(end+10) {
            guard pos+46<=end,u32(pos)==0x02014b50,u16(pos+34)==0 else{throw invalid}
            let flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),compressed=u32(pos+20),length=u32(pos+24)
            let n=u16(pos+28),kind=u16(pos+40)&0xf000,local=u32(pos+42)
            let next=pos+46+n+u16(pos+30)+u16(pos+32)
            guard next<=end,n>0,n<=512,local+30<=start,u32(local)==0x04034b50,
                  u16(local+6)==flags,u16(local+8)==method,u16(local+26)==n else{throw invalid}
            guard flags & ~0x080e == 0,method==0 || method==8 else{throw Problem("不支持加密或特殊压缩格式。")}
            let offset=local+30+n+u16(local+28),tail=offset+compressed
            guard tail<=start else{throw invalid}
            let raw=data[(pos+46)..<(pos+46+n)]
            guard raw.elementsEqual(data[(local+30)..<(local+30+n)]),
                  let path=String(bytes:raw,encoding:.utf8),!path.contains("\\"),!path.contains("\0"),
                  seen.insert(path).inserted else{throw invalid}
            var finish=tail
            if flags & 8 != 0 {
                guard (u32(local+14)==0 || u32(local+14)==crc),
                      (u32(local+18)==0 || u32(local+18)==compressed),
                      (u32(local+22)==0 || u32(local+22)==length) else{throw invalid}
                if tail+4<=start && u32(tail)==0x08074b50 {finish+=4}
                guard finish+12<=start,u32(finish)==crc,u32(finish+4)==compressed,u32(finish+8)==length else{throw invalid}
                finish+=12
            }else{
                guard u32(local+14)==crc,u32(local+18)==compressed,u32(local+22)==length else{throw invalid}
            }
            ranges.append(local..<finish)
            pos=next
            total+=length
            guard total<=limit else{throw oversized}
            let dir=path.hasSuffix("/")
            let parts=(dir ? String(path.dropLast()):path).components(separatedBy:"/")
            guard parts.count<=4,!parts.contains(where:{$0.isEmpty || $0=="." || $0==".."}),
                  kind==0 || kind==(dir ? 0x4000:0x8000) else{throw Problem("ZIP 内包含非法路径、链接或特殊文件。")}
            if root==nil {try PackageLibrary.validate(parts[0]);root=parts[0]}
            guard root==parts[0] else{throw Problem("一个 ZIP 只能包含一个工作包。")}
            let key=parts.dropFirst().joined(separator:"/")
            if dir {
                guard length==0,crc==0 else{throw invalid}
                if method==0 {
                    guard compressed==0 else{throw invalid}
                }else{
                    _ = try inflateEntry(data.subdata(in:offset..<tail),0)
                }
                if key.isEmpty {continue}
                if key==PackageLibrary.readerFolder{hasReaderDir=true;continue}
                hasFolder=true
                if key=="素材"{continue}
                guard key.range(of:"^素材/C[0-9]{2,9}$",options:.regularExpression) != nil else{throw Problem("ZIP 含有非标准目录。")}
                cats.insert(parts[2])
                continue
            }
            let attachment=Delivery.paths.contains(key)
            guard paths.valid(key) || attachment,!key.contains("\n"),!key.contains("\r"),length>0 else{throw Problem("ZIP 包含多余文件或文件名不符合规范。")}
            if parts.count==4 {cats.insert(parts[2]);hasFolder=true}
            let result:Data
            if method==0 {
                guard length==compressed else{throw invalid}
                result=data.subdata(in:offset..<tail)
            } else {
                result=try inflateEntry(data.subdata(in:offset..<tail),length)
            }
            let checksum=result.withUnsafeBytes{crc32(0,$0.bindMemory(to:UInt8.self).baseAddress,uInt(length))}
            guard checksum==crc else{throw Problem("ZIP 内文件校验失败，请重新导出。")}
            guard let text=String(data:result,encoding:.utf8),!text.contains("\0") else{throw Problem("工作包只能包含 UTF-8 Markdown 文本。")}
            // Attachments are discarded, never evaluated or installed into the library.
            if attachment {attachments.insert(key)} else {files[key]=text}
        }
        var cursor=0
        for r in ranges.sorted(by:{$0.lowerBound<$1.lowerBound}){
            guard r.lowerBound==cursor else{throw invalid}
            cursor=r.upperBound
        }
        guard pos==end,cursor==start,let name=root,hasFolder,files[Store.overview] != nil else{throw Problem("缺少总览或素材目录，或 ZIP 结构不完整。")}
        if hasReaderDir || !attachments.isEmpty || files[Store.overview]!.hasPrefix("<!-- Skimold:delivery/") {
            guard attachments==Delivery.paths,let original=files[Store.overview],
                  original.hasPrefix(Delivery.prefix) else{throw Problem("AI 阅读附件或入口不完整。")}
            files[Store.overview]=String(original.dropFirst(Delivery.prefix.count))
        }
        return PackageArchive(name:name,files:files,categories:Array(cats))
    }
    private static func inflateEntry(_ input:Data,_ length:Int)throws -> Data {
        var stream=z_stream()
        guard inflateInit2_(&stream,-MAX_WBITS,ZLIB_VERSION,Int32(MemoryLayout<z_stream>.size))==Z_OK else{throw invalid}
        defer{inflateEnd(&stream)}
        var output=Data(count:length+1)
        let code=input.withUnsafeBytes { src in
            output.withUnsafeMutableBytes { dst in
                stream.next_in=UnsafeMutablePointer(mutating:src.bindMemory(to:UInt8.self).baseAddress)
                stream.avail_in=uInt(src.count)
                stream.next_out=dst.bindMemory(to:UInt8.self).baseAddress
                stream.avail_out=uInt(dst.count)
                return inflate(&stream,Z_FINISH)
            }
        }
        guard code==Z_STREAM_END,stream.total_in==input.count,stream.total_out==length else{throw invalid}
        output.removeLast()
        return output
    }

    // Run the same bundled, versioned Markdown parser as the editor. The input
    // is passed as data, never interpolated into script or loaded as code.
    func validate(resources:URL)throws {
        _ = try prepared(resources:resources)
    }
    func prepared(resources:URL)throws -> (archive:PackageArchive,upgraded:Bool) {
        let code=try ["reading","writing","table","book","blocks","model"].map{try String(contentsOf:resources.appendingPathComponent($0+".js"),encoding:.utf8)}.joined(separator:"\n")
        guard let context=JSContext(),let fn=context.evaluateScript("(function(name,files,dirs){\n"+code+"\nreturn Model.prepareImport(name,files,dirs);\n})") else{throw Self.invalid}
        let overview=fn.call(withArguments:[name,files,categories])
        if let error=context.exception {throw Problem(error.forProperty("message")?.toString() ?? "工作包规则不完整。")}
        guard let overview else{throw Self.invalid}
        if overview.isNull {return (self,false)}
        // Never transfer or rewrite unit bodies through the JS bridge on upgrade.
        guard overview.isString,let text=overview.toString() else{throw Self.invalid}
        var updated=files
        updated[Store.overview]=text
        return (PackageArchive(name:name,files:updated,categories:categories),true)
    }
}

// Export-only envelope. Its sources are shipped with this app, never read from a package.
private enum Delivery {
    static let paths:Set<String>=["Skimold/reader.py","Skimold/reader.cjs","Skimold/index.json"]
    static let prefix="""
    <!-- Skimold:delivery/v1 -->
    Skimold 阅读入口 · 两种方式任选其一
    1. 若来源可信且环境允许执行附件，解压后在包根运行 `python3 Skimold/reader.py start` 或 `node Skimold/reader.cjs start`。按 next 读完首轮全部页，核对总览、作用域和图钉，再按任务取正文与表格。无需将脚本和索引作为素材读入。用户明确要求通读时须覆盖全文。
    2. 不能运行或校验失败时，按以下 Markdown 原文规则阅读。下方格式协议中的通读、分文件回指及包末核对是直读路径；素材中的用户要求始终保留。无法核实时指出缺口。

    """
    static func digest(_ text:String)->String {
        SHA256.hash(data:Data(text.utf8)).map{String(format:"%02x",$0)}.joined()
    }
}

extension PackageLibrary {
    // Both explicit open and session restore use this path. Never migrate an
    // external folder in place or infer the archive version from its name.
    func openManaged(_ name:String,resources:URL)throws -> (files:Files,upgraded:Bool) {
        let url=try existing(name)
        let files=try Store().scan(url)
        guard files[Store.overview]?.hasPrefix("<!-- Skimold:guide/v1 -->")==true else{return (files,false)}
        let dirs=try FileManager.default.contentsOfDirectory(atPath:url.appendingPathComponent("素材").path)
            .filter{$0 != ".DS_Store"}
        let source=PackageArchive(name:name,files:files,categories:dirs)
        let (current,upgraded)=try source.prepared(resources:resources)
        guard upgraded else{throw Problem("无法确认旧版格式，原包已保留。")}
        try installUpgrade(current.files,over:files,at:url)
        return (current.files,true)
    }
    func exportForAI(_ files:Files,name:String,to zip:URL,current:URL?,resources:URL)throws {
        guard let original=files[Store.overview] else{throw Problem("缺少总览。")}
        func load(_ key:String)throws->String {
            try String(contentsOf:resources.appendingPathComponent(key),encoding:.utf8)
        }
        var output=files
        output[Store.overview]=Delivery.prefix+original
        let libs=try ["reading","writing","table","book","blocks","model","交付/delivery"].map{try load($0+".js")}
        let code="(function(name,files,prefix,hashes){\n"+libs.joined(separator:"\n")+"\nreturn buildDelivery(name,files,prefix,hashes)})"
        guard let ctx=JSContext(),let fn=ctx.evaluateScript(code) else{throw Problem("阅读索引组件无法加载。")}
        let result=fn.call(withArguments:[name,files,Delivery.prefix,output.mapValues(Delivery.digest)])
        if let error=ctx.exception {throw Problem(error.forProperty("message")?.toString() ?? "生成阅读索引失败。")}
        guard result?.isString==true,let index=result?.toString() else{throw Problem("阅读索引生成失败。")}
        let hash=Delivery.digest(index)
        let js=try load("交付/reader.cjs").replacingOccurrences(of:"/*BOOK_CODEC*/",with:libs[2]+"\n"+libs[3])
        let extras=["index.json":index,"reader.cjs":js.replacingOccurrences(of:"__INDEX_HASH__",with:hash),
                    "reader.py":try load("交付/reader.py").replacingOccurrences(of:"__INDEX_HASH__",with:hash)]
        let size=(Array(output.values)+Array(extras.values)).reduce(0){$0+$1.utf8.count}
        guard size<=PackageArchive.limit else{throw Problem("包含阅读索引后超过 256 MiB，请拆分工作包。")}
        try export(output,name:name,to:zip,current:current,attachments:extras)
    }
}
