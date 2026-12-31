#!/bin/zsh
set -eu
cd "${0:A:h:h}"
mkdir -p .build/QA.app/Contents/{Resources,MacOS}
cp 源码/{index.html,board.js,table.js,book.js,blocks.js,grid-edit.js,tables-ui.js,studio.js,tables.css,ui.js,session.js,autosave.js,workspace.js,reading.js,model.js,writing.js,style.css} .build/QA.app/Contents/Resources/
cp -R 源码/交付 .build/QA.app/Contents/Resources/
sed 's/local.skimold.editor/local.skimold.test/' 源码/Info.plist > .build/QA.app/Contents/Info.plist
sed '/var allowClose=false/r 测试/界面.swift.txt
/func applicationDidFinishLaunching/a\
        try! FileManager.default.createDirectory(at:sandbox,withIntermediateDirectories:true)
' 源码/main.swift > .build/main.swift
sed -i '' '/    var library:PackageLibrary {/,/    var store=Store()/c\
    var library:PackageLibrary { PackageLibrary(support:sandbox) }\
    func zipLocation(_ name:String)->URL? {sandbox.appendingPathComponent("导出.zip")}\
    var badFirst=true\
    func importLocation()->URL? {defer {badFirst=false};return sandbox.appendingPathComponent(badFirst ? "伪造.zip":"导出.zip")}\
    func trashPackage(_ url:URL)throws {try FileManager.default.moveItem(at:url,to:sandbox.appendingPathComponent("模拟废纸篓-"+UUID().uuidString))}\
    var store=Store()
' .build/main.swift
if grep -Eq 'applicationSupportDirectory|downloadsDirectory|\.trashItem' .build/main.swift; then exit 1; fi
sed -i '' '/let panel=NSOpenPanel()/,/return panel.runModal()/c\
            if title.hasPrefix("打开"){return try? library.folder("测试工作包")}\
            try? FileManager.default.createDirectory(at:sandbox,withIntermediateDirectories:true)\
            return sandbox
' .build/main.swift
swiftc -module-cache-path .build/cache 源码/Store.swift 源码/Import.swift 源码/Recovery.swift .build/main.swift -o .build/QA.app/Contents/MacOS/Skimold
codesign -s - -f .build/QA.app
if [[ "${1:-}" == "--layout-ui" ]]; then exec .build/QA.app/Contents/MacOS/Skimold --layout-ui; fi
.build/QA.app/Contents/MacOS/Skimold --tables-ui
if [[ "${1:-}" == "--tables-only" ]]; then exit 0; fi
session=$(uuidgen)
for stage in write read focus overview missing; do
  SKIMOLD_TEST_SESSION="$session" .build/QA.app/Contents/MacOS/Skimold "--resume-$stage"
done
.build/QA.app/Contents/MacOS/Skimold --exit-window
.build/QA.app/Contents/MacOS/Skimold --exit-quit
.build/QA.app/Contents/MacOS/Skimold --recovery-ui
.build/QA.app/Contents/MacOS/Skimold
