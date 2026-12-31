#!/bin/zsh
# Build the public application with the same resource set as the editor and exporter.
set -eu
cd "${0:A:h}"
mkdir -p .build/cache
work=$(mktemp -d "$PWD/.build/build.XXXXXXXX")
app="$work/Skimold.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/交付"
cp -X 源码/Info.plist "$app/Contents/"
cp -X 源码/{index.html,*.js,*.css} 品牌/Skimold.icns "$app/Contents/Resources/"
cp -X 源码/交付/{delivery.js,reader.cjs,reader.py} "$app/Contents/Resources/交付/"
swiftc -target "$(uname -m)-apple-macosx13.0" -module-cache-path .build/cache -O 源码/{Store,Import,Recovery,main}.swift -o "$app/Contents/MacOS/Skimold"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
if [[ -e Skimold.app ]]; then mv Skimold.app "$work/previous.app"; fi
mv "$app" Skimold.app
echo "$PWD/Skimold.app"
