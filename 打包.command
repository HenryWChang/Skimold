#!/bin/zsh
# Keep generated files and the installer separate from the source tree.
set -eu
cd "${0:A:h}"
version=$(plutil -extract CFBundleShortVersionString raw 源码/Info.plist)
mkdir -p .build dist
work=$(mktemp -d "$PWD/.build/package.XXXXXXXX")
target="$PWD/dist/Skimold-$version-macOS-Universal.dmg"
zsh 构建.command
case $(uname -m) in
  arm64) other=x86_64 ;;
  x86_64) other=arm64 ;;
  *) echo "需要在 Mac 上构建" >&2; exit 1 ;;
esac
swiftc -target "$other-apple-macosx13.0" -module-cache-path .build/cache -O 源码/{Store,Import,Recovery,main}.swift -o "$work/other"
mkdir "$work/image"
cp -RX Skimold.app "$work/image/"
cd "$work"
bin=image/Skimold.app/Contents/MacOS/Skimold
lipo -create "$bin" other -output universal
mv universal "$bin"
for cpu in arm64 x86_64; do
  lipo -archs "$bin" | grep -qw "$cpu"
  otool -arch "$cpu" -l "$bin" | grep -Eq 'minos +13\.0$'
done
codesign --force --sign - image/Skimold.app
codesign --verify --strict --all-architectures image/Skimold.app
ln -s /Applications image/Applications
hdiutil create -volname "Skimold $version" -fs HFS+ -srcfolder image -format UDZO release.dmg
hdiutil verify release.dmg
mv release.dmg "$target"
echo "$target"
