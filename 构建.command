#!/bin/zsh
set -eu
cd "${0:A:h}"
mkdir -p .build/Skimold.iconset
app="Skimold.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources"
cp 源码/Info.plist "$app/"
cp 源码/{index.html,ui.js,session.js,autosave.js,workspace.js,reading.js,model.js,writing.js,style.css} "$app/Resources/"
swiftc -module-cache-path .build/cache 源码/icon.swift -o .build/icon
.build/icon
swiftc -target "$(uname -m)-apple-macosx13.0" -module-cache-path .build/cache -O 源码/{Store,Import,Recovery,main}.swift -o "$app/MacOS/Skimold"
codesign --force --sign - Skimold.app
codesign --verify --strict Skimold.app
