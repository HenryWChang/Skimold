import Foundation
import JavaScriptCore
import zlib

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
                hasFolder=true
                if key=="素材"{continue}
                guard key.range(of:"^素材/C[0-9]{2,9}$",options:.regularExpression) != nil else{throw Problem("ZIP 含有非标准目录。")}
                cats.insert(parts[2])
                continue
            }
            guard paths.valid(key),!key.contains("\n"),!key.contains("\r"),length>0 else{throw Problem("ZIP 包含多余文件或文件名不符合规范。")}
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
            files[key]=text
        }
        var cursor=0
        for r in ranges.sorted(by:{$0.lowerBound<$1.lowerBound}){
            guard r.lowerBound==cursor else{throw invalid}
            cursor=r.upperBound
        }
        guard pos==end,cursor==start,let name=root,hasFolder,files[Store.overview] != nil else{throw Problem("缺少总览或素材目录，或 ZIP 结构不完整。")}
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
        let code=try ["reading","writing","model"].map{try String(contentsOf:resources.appendingPathComponent($0+".js"),encoding:.utf8)}.joined(separator:"\n")
        guard let context=JSContext(),let fn=context.evaluateScript("(function(name,files,dirs){\n"+code+"\nreturn Model.validateImport(name,files,dirs);\n})") else{throw Self.invalid}
        let valid=fn.call(withArguments:[name,files,categories])
        if let error=context.exception {throw Problem(error.forProperty("message")?.toString() ?? "工作包规则不完整。")}
        guard valid?.isBoolean==true,valid?.toBool()==true else{throw Self.invalid}
    }
}
