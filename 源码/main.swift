import AppKit
import WebKit
import UniformTypeIdentifiers

final class App:NSObject,NSApplicationDelegate,WKScriptMessageHandler,NSWindowDelegate,WKNavigationDelegate {
    var window:NSWindow!
    var web:WKWebView!
    var library:PackageLibrary {
        PackageLibrary(support:FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0])
    }
    func zipLocation(_ name:String)->URL? {
        let panel=NSSavePanel()
        panel.allowedContentTypes=[.zip]
        panel.canCreateDirectories=true
        panel.nameFieldStringValue=name+".zip"
        panel.directoryURL=FileManager.default.urls(for:.downloadsDirectory,in:.userDomainMask).first
        panel.prompt="导出"
        panel.message="导出当前工作包，包含本次编辑。"
        return panel.runModal() == .OK ? panel.url:nil
    }
    func importLocation()->URL? {
        let panel=NSOpenPanel()
        panel.allowedContentTypes=[.zip]
        panel.allowsMultipleSelection=false
        panel.canChooseDirectories=false
        panel.canChooseFiles=true
        panel.directoryURL=FileManager.default.urls(for:.downloadsDirectory,in:.userDomainMask).first
        panel.prompt="导入"
        panel.message="选择 Skimold 导出的工作包 ZIP"
        return panel.runModal() == .OK ? panel.url:nil
    }
    func trashPackage(_ url:URL)throws {
        try FileManager.default.trashItem(at:url,resultingItemURL:nil)
    }
    var store=Store()
    var incoming:PackageArchive?
    var pending:(URL,Files)?
    var dirty=false
    var allowClose=false
    var themeItems:[String:NSMenuItem]=[:]
    static let themes = [("code","VS Code"),("gravity","Antigravity"),("codex","Codex")]
    var theme = App.themes.first { $0.0 == UserDefaults.standard.string(forKey:"SkimoldTheme") }?.0 ?? "code"
    var zoom:Int = {
        let value = UserDefaults.standard.integer(forKey:"SkimoldZoom")
        return (70...160).contains(value) ? value : 100
    }()
    func setZoom(_ percent:Int){
        zoom = min(160,max(70,percent))
        web.pageZoom = CGFloat(zoom)/100
        UserDefaults.standard.set(zoom,forKey:"SkimoldZoom")
        send(["zoom":zoom])
    }
    func updateThemeChrome(){
        for (id,item) in themeItems { item.state = (id == theme ? .on : .off) }
        window.backgroundColor = theme == "gravity"
            ? NSColor(srgbRed:0.067,green:0.075,blue:0.098,alpha:1)
            : NSColor(calibratedWhite:theme == "codex" ? 0.078:0.106,alpha:1)
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.appearance=NSAppearance(named:.darkAqua)
        let menu=NSMenu()
        func group(_ name:String)->NSMenu {
            let root=menu.addItem(withTitle:name,action:nil,keyEquivalent:"")
            let m=NSMenu(title:name);root.submenu=m;return m
        }
        let app=group("Skimold")
        app.addItem(withTitle:"关于 Skimold",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        app.addItem(withTitle:"隐藏 Skimold",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"退出 Skimold",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let files=group("文件")
        func command(_ m:NSMenu,_ label:String,_ key:String,_ id:String) {
            let i=m.addItem(withTitle:label,action:#selector(action(_:)),keyEquivalent:key.lowercased())
            if key != key.lowercased(){i.keyEquivalentModifierMask=[.command,.shift]}
            i.target=self;i.representedObject=id
        }
        command(files,"新建包…","N","new")
        command(files,"打开包…","o","open")
        command(files,"导入 ZIP 到包库…","I","importZIP")
        command(files,"打开外部文件夹…","O","external")
        command(files,"新建分文件…","n","addUnit")
        command(files,"新建类别…","K","addCat")
        files.addItem(.separator())
        command(files,"保存","s","save")
        command(files,"另存为新包…","S","as")
        command(files,"导出为 ZIP…","E","export")
        command(files,"关闭标签页","w","closeTab")
        let edit=group("编辑")
        command(edit,"撤销","z","undo")
        command(edit,"重做","Z","redo")
        for (label,key,sel) in [("剪切","x","cut:"),("复制","c","copy:"),("粘贴","v","paste:"),("全选","a","selectAll:")]{
            let i=edit.addItem(withTitle:label,action:Selector(sel),keyEquivalent:key.lowercased())
            if key=="Z"{i.keyEquivalentModifierMask=[.command,.shift]}
        }
        command(edit,"搜索材料","f","search")
        let view=group("显示")
        command(view,"放大","+","zoomIn")
        let alternate=view.addItem(withTitle:"放大",action:#selector(action(_:)),keyEquivalent:"=")
        alternate.target=self;alternate.representedObject="zoomIn"
        alternate.isHidden=true;alternate.allowsKeyEquivalentWhenHidden=true
        command(view,"缩小","-","zoomOut")
        command(view,"实际大小","0","zoomReset")
        view.addItem(.separator())
        command(view,"切换侧栏","b","toggle")
        command(view,"预览 Markdown","p","preview")
        view.addItem(.separator())
        for (id,label) in Self.themes {
            let item=view.addItem(withTitle:label,action:#selector(action(_:)),keyEquivalent:"")
            item.target=self;item.representedObject="theme:"+id;themeItems[id]=item
        }
        command(view,"切换主题","T","toggleTheme")
        NSApp.mainMenu=menu
        let r=NSScreen.main?.visibleFrame ?? NSRect(x:0,y:0,width:1300,height:860)
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:min(1320,r.width*0.94),height:min(855,r.height*0.92)),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.minSize=NSSize(width:830,height:560)
        window.title="Skimold";window.center();window.delegate=self
        window.titlebarAppearsTransparent=true
        updateThemeChrome()
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self,name:"disk")
        let side = UserDefaults.standard.integer(forKey:"SkimoldSide")
        let start=WKUserScript(source:"window.skimoldTheme='\(theme)';window.skimoldZoom=\(zoom);window.skimoldSide=\(side)",injectionTime:.atDocumentStart,forMainFrameOnly:true)
        config.userContentController.addUserScript(start)
        web=WKWebView(frame:.zero,configuration:config)
        web.pageZoom=CGFloat(zoom)/100
        web.navigationDelegate=self
        web.allowsLinkPreview=false
        web.setValue(false,forKey:"drawsBackground")
        window.contentView=web
        guard let f=Bundle.main.url(forResource:"index",withExtension:"html") else {fatalError()}
        web.loadFileURL(f,allowingReadAccessTo:f.deletingLastPathComponent())
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func webView(_ webView:WKWebView,decidePolicyFor nav:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        decisionHandler(nav.request.url==Bundle.main.url(forResource:"index",withExtension:"html") && nav.navigationType == .other ? .allow:.cancel)
    }
    @objc func action(_ i:NSMenuItem) {
        guard let name=i.representedObject as? String else{return}
        switch name {
        case "zoomIn":setZoom(zoom+10)
        case "zoomOut":setZoom(zoom-10)
        case "zoomReset":setZoom(100)
        default:send(["cmd":name])
        }
    }
    func send(_ body:[String:Any]){
        web.callAsyncJavaScript("window.nativeEvent(data)",arguments:["data":body],in:nil,in:.page,completionHandler:nil)
    }
    private let saveQueue=DispatchQueue(label:"local.skimold.save",qos:.userInitiated)
    private var edit=PendingEdit()
    private var interrupted:RecoverySlot?
    private var waitingToClose=false
    private var quitting=false
    private var saving=false
    private var staged:(rev:Int,files:Files)?
    private var webReady=false
    private var generation=0
    private func inLibrary(_ url:URL?) -> Bool {
        guard let url=url else{return false}
        return url.deletingLastPathComponent().standardizedFileURL.path==library.root.standardizedFileURL.path
    }
    private func clearDraft(){
        staged=nil
        let draft=edit
        saveQueue.async {try? draft.clear()}
    }
    func windowDidResignKey(_ notification:Notification){
        if webReady && !waitingToClose {send(["flushOnBlur":true])}
    }
    func webViewWebContentProcessDidTerminate(_ view:WKWebView){
        webReady=false;generation+=1
        saving=false;staged=nil
        if quitting{NSApp.reply(toApplicationShouldTerminate:false)}
        quitting=false;waitingToClose=false
        saveQueue.sync {edit=PendingEdit()}
        interrupted=nil
        store=Store();pending=nil;dirty=false
        view.reload()
    }
    private func openPackage(_ url:URL,session:[String:Any]?=nil)throws {
        let managed=inLibrary(url)
        let files:Files,upgraded:Bool
        if managed {
            guard let resources=Bundle.main.resourceURL else{throw Problem("找不到内置格式规则。")}
            (files,upgraded)=try library.openManaged(url.lastPathComponent,resources:resources)
        } else {
            files=try store.scan(url)
            upgraded=false
        }
        pending=(url,files)
        var message:[String:Any]=["opened":files,"name":url.lastPathComponent,"inLibrary":managed,"upgraded":upgraded]
        if let session {message["session"]=session}
        send(message)
    }
    private func startEditor() {
        interrupted=RecoverySlot.interrupted(in:library)
        if interrupted != nil {send(["recoveryOffer":true]);return}
        do {
            if let (url,view)=try library.loadWorkspace(){
                try openPackage(url,session:view)
                return
            }
            send(["startPackages":try library.names()])
        } catch {
            send(["startPackages":(try? library.names()) ?? [],"unavailable":true])
        }
    }
    private func requestClose(){
        guard !waitingToClose else{return}
        waitingToClose=true
        send(["flushOnClose":true])
    }
    func windowShouldClose(_ sender:NSWindow)->Bool {
        if allowClose || !webReady {return true}
        requestClose()
        return false
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        if allowClose || !webReady {return .terminateNow}
        quitting=true
        requestClose()
        return .terminateLater
    }
    private func finishClose(_ data:[String:Any]){
        guard waitingToClose else{return}
        var ok=data["saved"] as? Bool == true
        if !ok {
            let alert=NSAlert()
            alert.messageText="仍有未保存的修改"
            alert.informativeText=data["reason"] as? String ?? "请返回编辑或放弃本次修改。"
            alert.addButton(withTitle:"返回编辑")
            alert.addButton(withTitle:"放弃修改")
            ok=alert.runModal() == .alertSecondButtonReturn
        }
        waitingToClose=false
        allowClose=ok
        if ok {
            saveQueue.sync{try? edit.clear()}
            // The package name comes only from the accepted on-disk location.
            let view = data["saved"] as? Bool == true ? data["session"] as? [String:Any] : nil
            do {
                try library.saveWorkspace(at:store.root,view:view)
            } catch {
                let alert=NSAlert()
                alert.messageText="无法记录本次编辑位置"
                alert.informativeText="工作包保存状态不受影响。"+error.localizedDescription
                alert.runModal()
            }
        }
        else {send(["closeCancelled":true])}
        if quitting {quitting=false;NSApp.reply(toApplicationShouldTerminate:ok)}
        else if ok {window.close()}
    }
    private func stageEdit(_ data:[String:Any],commit:Bool)throws {
        guard let url=store.root,inLibrary(url),let name=data["name"] as? String,
              name==url.lastPathComponent,let rev=data["rev"] as? Int,
              !saving else{throw Problem("工作包已切换，未覆盖磁盘文件。")}
        let cached = staged?.rev==rev ? staged?.files : nil
        guard let files=(data["files"] as? Files) ?? cached else{throw Problem("未收到当前修改，请重试保存。")}
        staged=commit ? nil : (rev,files)
        let draft=edit,lib=library,old=store,epoch=generation
        if commit{saving=true}
        saveQueue.async {
            var next=old
            var failure:String?,warning:String?
            do {try draft.stage(files,name:name,rev:rev,library:lib)}
            catch {warning="暂时无法写入恢复草稿。"}
            if commit {
                do {
                    try next.save(files,to:url,create:false)
                    do {try draft.clear();warning=nil}
                    catch {warning="工作包已保存，但临时草稿清理失败。"}
                } catch {failure=error.localizedDescription}
            }
            let result=next,errorMessage=failure,notice=warning
            DispatchQueue.main.async {
                guard epoch==self.generation else{return}
                if commit {
                    self.saving=false
                    if errorMessage==nil {self.store=result}
                    self.send(["autoResult":rev,"failure":errorMessage ?? "","warning":notice ?? ""])
                }else if let notice {self.send(["draftWarning":notice])}
            }
        }
    }
    func userContentController(_ controller:WKUserContentController,didReceive msg:WKScriptMessage){
        guard msg.frameInfo.isMainFrame,let data=msg.body as? [String:Any],let op=data["op"] as? String else{return}
        func pick(_ title:String)->URL?{
            let panel=NSOpenPanel();panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.allowsMultipleSelection=false
            panel.prompt=title;panel.message=title;panel.canCreateDirectories=true
            return panel.runModal() == .OK ? panel.url:nil
        }
        do {
            switch op {
            case "editCommand":
                guard window.isKeyWindow, let command=data["command"] as? String,
                      ["copy","cut","paste"].contains(command) else {return}
                if command=="copy",let block=data["text"] as? String {
                    let board=NSPasteboard.general
                    board.clearContents()
                    board.setString(block,forType:.string)
                } else {
                    // Let WebKit deliver the normal editing events to the focused field.
                    NSApp.sendAction(Selector(command+":"),to:web,from:self)
                }
            case "editorReady":
                webReady=true
                startEditor()
            case "restoreDraft","discardDraft":
                guard let slot=interrupted,let resources=Bundle.main.resourceURL else{throw Problem("没有待处理的恢复草稿。")}
                if op=="restoreDraft" {
                    let name=try slot.restore(in:library,resources:resources)
                    interrupted=nil
                    send(["managed":"已恢复为「"+name+"」，原包未改动。"])
                }else{
                    try slot.discard();interrupted=nil
                    send(["cancel":true])
                }
            case "finishClose":finishClose(data)
            case "stageEdit","autoCommit":
                do {try stageEdit(data,commit:op=="autoCommit")}
                catch {send(["autoResult":data["rev"] ?? 0,"failure":error.localizedDescription])}
            case "sidebar":
                if let width=data["width"] as? Int, width==0 || (160...560).contains(width) {
                    UserDefaults.standard.set(width,forKey:"SkimoldSide")
                }
            case "zoomReset":setZoom(100)
            case "theme":
                guard let chosen=data["id"] as? String,themeItems[chosen] != nil else{return}
                theme=chosen
                UserDefaults.standard.set(chosen,forKey:"SkimoldTheme")
                updateThemeChrome()
            case "status":
                dirty=data["dirty"] as? Bool ?? false
                window.isDocumentEdited=dirty
                let name=data["name"] as? String ?? ""
                window.title=name.isEmpty ? "Skimold":name+"  —  Skimold"
            case "importZIP":
                incoming=nil
                guard let url=importLocation() else{send(["importCancel":true]);return}
                guard let resources=Bundle.main.resourceURL else{throw Problem("找不到内置格式规则。")}
                let lib=library
                DispatchQueue.global(qos:.userInitiated).async {
                    do {
                        let (archive,upgraded)=try PackageArchive.read(url).prepared(resources:resources)
                        let names=try lib.names()
                        DispatchQueue.main.async {
                            self.incoming=archive
                            self.send(["importName":archive.name,"names":names,"upgraded":upgraded])
                        }
                    }catch{
                        DispatchQueue.main.async {self.send(["libraryError":error.localizedDescription,"rejected":true])}
                    }
                }
            case "discardImport":incoming=nil
            case "commitImport":
                guard let archive=incoming,let name=data["name"] as? String else{throw Problem("请重新选择要导入的 ZIP。")}
                try library.insert(archive.files,as:name)
                incoming=nil
                send(["managed":"已导入「"+name+"」"])
            case "renamePackage","duplicatePackage","trashPackage":
                guard let name=data["name"] as? String else{throw Problem("未选择工作包。")}
                let source=try library.existing(name)
                let current=library.isCurrent(source,store.root)
                if op=="trashPackage"{
                    guard data["confirmed"] as? Bool==true else{throw Problem("需要确认删除。")}
                    guard !current || !dirty else{throw Problem("当前包还有未保存的修改，请先保存或另存后再删除。")}
                    let files=try store.scan(source)
                    guard !current || store.identical(files,store.previous) else{throw Problem("当前包在磁盘上已改变，请重新打开后再删除。")}
                    try trashPackage(source)
                    if current {clearDraft();store=Store();pending=nil}
                    send(["managed":"已将「"+name+"」移到废纸篓","closedCurrent":current])
                }else{
                    guard let target=data["newName"] as? String else{throw Problem("请输入新包名。")}
                    if op=="duplicatePackage" {
                        let files=try store.scan(source)
                        try library.insert(files,as:target)
                        send(["managed":"已复制为「"+target+"」"])
                    }else{
                        let dest=try library.renamePackage(name,to:target)
                        if current {store.root=dest}
                        send(["managed":"已重命名为「"+target+"」","renamedCurrent":current,"name":target])
                    }
                }
            case "library":
                send(["packages":try library.names()])
            case "open","external":
                pending=nil
                let url:URL
                if op=="open" {
                    guard let name=data["name"] as? String else{throw Problem("请选择工作包。")}
                    url=try library.folder(name)
                } else {
                    guard let picked=pick("打开包含 00-总览.md 的包目录") else{send(["cancel":true]);return}
                    url=picked
                }
                try openPackage(url)
            case "accept":
                if let (url,files)=pending{clearDraft();store.root=url;store.previous=files}
                pending=nil
            case "reset":clearDraft();store=Store();pending=nil
            case "reveal":if let url=store.root{NSWorkspace.shared.selectFile(nil,inFileViewerRootedAtPath:url.path)}
            case "save","create","export":
                guard let files=data["files"] as? Files,let name=data["name"] as? String else {throw Problem("缺少工作包数据。")}
                if op=="export" {
                    try PackageLibrary.validate(name)
                    guard let dest=zipLocation(name) else{send(["cancel":true]);return}
                    let lib=library, current=store.root
                    DispatchQueue.global(qos:.userInitiated).async {
                        do {
                            guard let resources=Bundle.main.resourceURL else{throw Problem("缺少阅读器资源。")}
                            try lib.exportForAI(files,name:name,to:dest,current:current,resources:resources)
                            DispatchQueue.main.async{self.send(["exported":dest.lastPathComponent])}
                        } catch {
                            DispatchQueue.main.async{self.send(["error":error.localizedDescription])}
                        }
                    }
                    return
                }
                let target=op=="create" ? try library.folder(name) : store.root
                guard let url=target else{throw Problem("请先另存为新包。")}
                try store.save(files,to:url,create:op=="create")
                pending=nil
                clearDraft()
                send(["saved":true,"name":url.lastPathComponent,"inLibrary":inLibrary(url)])
            default:break
            }
        } catch {
            let managed=["importZIP","commitImport","duplicatePackage","trashPackage","renamePackage"]
            send([managed.contains(op) ? "libraryError":"error":error.localizedDescription])
        }
    }
}
let app=NSApplication.shared
let delegate=App()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
