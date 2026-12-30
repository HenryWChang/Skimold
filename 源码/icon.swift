import AppKit
import CoreText
// Skimold mark and cover. Paths use a 1024-point coordinate system with y down.
let space=CGColorSpace(name:CGColorSpace.sRGB)!
typealias F=CGFloat
func pt(_ x:F,_ y:F)->CGPoint { CGPoint(x:x,y:y) }
func rgb(_ value:Int,_ a:F=1)->CGColor{
    CGColor(colorSpace:space,components:[F((value>>16)&255)/255,F((value>>8)&255)/255,F(value&255)/255,a])!
}
func graphic(_ w:Int,_ h:Int,_ body:(CGContext)->Void)->CGImage {
    let g=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:0,space:space,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
    g.translateBy(x:0,y:F(h));g.scaleBy(x:1,y:-1);g.setAllowsAntialiasing(true);g.setShouldAntialias(true)
    body(g)
    return g.makeImage()!
}
func png(_ im:CGImage)->Data{
    NSBitmapImageRep(cgImage:im).representation(using:.png,properties:[:])!
}
func write(_ data:Data,_ name:String)throws{try data.write(to:URL(fileURLWithPath:name))}
func gradient(_ colors:[CGColor],_ loc:[F]?=nil)->CGGradient{
    CGGradient(colorsSpace:space,colors:colors as CFArray,locations:loc)!
}
func shade(_ g:CGContext,_ path:CGPath,_ stops:[Int],_ a:CGPoint,_ b:CGPoint,_ loc:[F]?=nil){
    g.saveGState();g.addPath(path);g.clip()
    g.drawLinearGradient(gradient(stops.map {rgb($0)},loc),start:a,end:b,options:[.drawsBeforeStartLocation,.drawsAfterEndLocation])
    g.restoreGState()
}
func glow(_ g:CGContext,_ p:CGPoint,_ radius:F,_ color:Int,_ a:F){
    g.drawRadialGradient(gradient([rgb(color,a),rgb(color,a*0.44),rgb(color,0)],[0,0.48,1]),startCenter:p,startRadius:0,endCenter:p,endRadius:radius,options:[])
}
func stroke(_ g:CGContext,_ p:CGPath,_ c:CGColor,_ width:F){
    g.setLineWidth(width);g.setLineJoin(.round);g.setLineCap(.round);g.addPath(p);g.setStrokeColor(c);g.strokePath()
}
func face(_ g:CGContext,_ simple:Bool=false){
    let r=CGRect(x:88,y:88,width:848,height:848)
    let plate=CGPath(roundedRect:r,cornerWidth:195,cornerHeight:195,transform:nil)
    shade(g,plate,[0x23354c,0x111e34,0x0a1124,0x151835],pt(295,65),pt(710,930),[0,0.36,0.76,1])
    g.saveGState();g.addPath(plate);g.clip()
    glow(g,pt(294,205),540,0x3b9db3,0.22)
    glow(g,pt(795,720),485,0x5740dd,0.24)
    glow(g,pt(205,858),315,0x135cf1,0.15)
    stroke(g,plate,rgb(0x84b7fa,0.28),8)
    let rim=CGMutablePath()
    rim.move(to:pt(96,246));rim.addQuadCurve(to:pt(290,90),control:pt(129,90));rim.addLine(to:pt(734,90))
    stroke(g,rim,rgb(0xc0ebff,0.28),3)
    g.translateBy(x:512,y:512)
    g.rotate(by:-11 * .pi/180)
    if simple {g.scaleBy(x:1.08,y:1.08)}
    let bend=CGMutablePath()
    bend.move(to:pt(-258,-98))
    bend.addCurve(to:pt(-61,-276),control1:pt(-258,-204),control2:pt(-180,-276))
    bend.addLine(to:pt(252,-276))
    bend.addQuadCurve(to:pt(262,-263),control:pt(264,-276))
    bend.addCurve(to:pt(102,-127),control1:pt(252,-177),control2:pt(198,-127))
    bend.addLine(to:pt(-113,-127))
    bend.addCurve(to:pt(-239,-26),control1:pt(-185,-127),control2:pt(-227,-100))
    bend.addQuadCurve(to:pt(-258,-98),control:pt(-258,-56))
    bend.closeSubpath()
    let center=CGMutablePath()
    center.move(to:pt(-258,-98))
    center.addCurve(to:pt(-103,-195),control1:pt(-252,-180),control2:pt(-163,-216))
    center.addCurve(to:pt(-81,-93),control1:pt(-143,-157),control2:pt(-127,-112))
    center.addLine(to:pt(125,-39))
    center.addCurve(to:pt(258,98),control1:pt(217,-14),control2:pt(258,24))
    center.addCurve(to:pt(103,195),control1:pt(252,180),control2:pt(163,216))
    center.addCurve(to:pt(81,93),control1:pt(143,157),control2:pt(127,112))
    center.addLine(to:pt(-125,39))
    center.addCurve(to:pt(-258,-98),control1:pt(-217,14),control2:pt(-258,-24))
    center.closeSubpath()
    g.saveGState()
    g.setShadow(offset:CGSize(width:0,height:-17),blur:26,color:rgb(0x010419,0.55))
    g.addPath(center);g.setFillColor(rgb(0x2846cc));g.fillPath()
    g.restoreGState()
    shade(g,center,[0x105775,0x289bc4,0x75e7fc,0x5296fd,0x4336b9,0x26227d],pt(-132,-155),pt(132,155),[0,0.19,0.39,0.63,0.84,1])
    stroke(g,center,rgb(0xc1ecff,0.56),1.8)
    for side in 0...1 {
        g.saveGState()
        if side==1 { g.rotate(by:.pi) }
        g.saveGState();g.addPath(center);g.clip()
        g.setShadow(offset:CGSize(width:0,height:side==0 ? -15:15),blur:28,color:rgb(0x030e37,0.69))
        g.addPath(bend);g.setFillColor(rgb(0x132967));g.fillPath()
        g.restoreGState()
        let stops=side==0 ? [0x2ab4d2,0x50dfeb,0x8dfbea,0xd9fff3] : [0x5351ec,0x6876ff,0x779aff,0xa6dbff]
        shade(g,bend,stops,pt(-237,-56),pt(226,-325),[0,0.34,0.71,1])
        stroke(g,bend,rgb(0xe1fbff,0.56),2)
        g.restoreGState()
    }
    g.restoreGState()
}
func icon(_ n:Int)->Data {
    png(graphic(n,n){g in
        g.scaleBy(x:F(n)/1024,y:F(n)/1024)
        face(g,n<=48)
    })
}
func container(_ tag:String,_ bytes:Data)->Data {
    var len=UInt32(bytes.count+8).bigEndian
    return Data(tag.utf8)+withUnsafeBytes(of:&len){Data($0)}+bytes
}
let fm=FileManager.default
try fm.createDirectory(atPath:"品牌",withIntermediateDirectories:true)
var icons=[Int:Data]()
for n in [16,32,64,128,256,512,1024]{icons[n]=icon(n)}
for n in [16,32,128,256,512] {
    for m in [1,2]{
        try write(icons[n*m]!,".build/Skimold.iconset/icon_\(n)x\(n)"+(m==2 ? "@2x":"")+".png")
    }
}
var bytes=Data()
for (tag,n) in [("icp4",16),("icp5",32),("icp6",64),("ic07",128),("ic08",256),("ic09",512),("ic10",1024),("ic11",32),("ic12",64),("ic13",256),("ic14",512)] {bytes.append(container(tag,icons[n]!))}
try write(container("icns",bytes),"Skimold.app/Contents/Resources/Skimold.icns")
try write(icons[1024]!,"品牌/Skimold.png")

// The cover uses the same vector geometry as the app, at 2x display scale.
func cover(_ width:Int)->CGImage {
    graphic(width,width*9/16){ g in
        let scale=F(width)/1600
        g.scaleBy(x:scale,y:scale)
        let rect=CGRect(x:0,y:0,width:1600,height:900)
        shade(g,CGPath(rect:rect,transform:nil),[0x0b2038,0x071120,0x10142e],pt(215,0),pt(1300,940))
        func folds(_ rotated:Bool){
            g.saveGState()
            if rotated {g.translateBy(x:1600,y:900);g.rotate(by:.pi)}
            let c=rotated ? 0x7484ff:0x50f5da
            glow(g,pt(45,105),639,c,0.14)
            glow(g,pt(664,-128),520,rotated ? 0x7a3eee:0x188cdf,0.37)
            let sheet=CGMutablePath()
            sheet.move(to:pt(-10,-20));sheet.addLine(to:pt(1085,-20))
            sheet.addCurve(to:pt(-10,406),control1:pt(766,276),control2:pt(333,-69))
            sheet.closeSubpath()
            g.saveGState()
            g.addPath(sheet);g.clip()
            glow(g,pt(495,266),474,c,0.34)
            glow(g,pt(982,158),368,rotated ? 0x93aaff:0x6be8fe,0.19)
            g.restoreGState()
            for i in 0...65 {
                let k=F(i)/65
                let line=CGMutablePath()
                line.move(to:pt(-17,610-542*k))
                line.addCurve(to:pt(1390-665*k,-12),control1:pt(380-178*k,-192+571*k),control2:pt(1052-503*k,459-665*k))
                stroke(g,line,rgb(c,0.01+0.30*pow(sin(k * .pi),3)),0.95)
            }
            stroke(g,sheet,rgb(c,0.47),1.2)
            g.restoreGState()
        }
        folds(false);folds(true)
        glow(g,pt(413,508),312,0x2774ff,0.12)
        let font=CTFontCreateWithName("AvenirNext-DemiBold" as CFString,162,nil)
        let attr:NSAttributedString=NSAttributedString(string:"Skimold",attributes:[
            .font:font,.foregroundColor:NSColor(srgbRed:0.948,green:0.974,blue:1,alpha:1),.kern:-6.3])
        let word=CTLineCreateWithAttributedString(attr)
        let bounds=CTLineGetBoundsWithOptions(word,[.useGlyphPathBounds])
        let height:F=230,spacing:F=52,left=(1600-height-spacing-bounds.width)/2
        g.saveGState()
        g.translateBy(x:left+height/2,y:450)
        g.scaleBy(x:height/848,y:height/848);g.translateBy(x:-512,y:-512)
        g.setShadow(offset:CGSize(width:0,height:-45),blur:84,color:rgb(0x000408,0.55))
        face(g);g.restoreGState()
        g.saveGState()
        g.translateBy(x:left+height+spacing-bounds.minX,y:450+bounds.midY)
        g.scaleBy(x:1,y:-1);g.textMatrix = .identity
        g.textPosition = .zero;CTLineDraw(word,g);g.restoreGState()
    }
}
try write(png(cover(3200)),"品牌/Skimold-Cover.png")
try write(png(cover(1088)),"品牌/Skimold-Preview.png")
