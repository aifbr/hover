#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(pwd -P)
app="$root/release/Atelie.app"
codesign --verify --strict --deep "$app"
stage=$(mktemp -d /tmp/reflex-dmg.XXXXXXXX)
volume="$stage/check"
trap 'if mount | grep -Fq "$volume"; then hdiutil detach "$volume" -quiet; fi; rm -rf -- "$stage"' EXIT
mkdir -p "$stage/source" "$volume"
ditto --norsrc "$app" "$stage/source/Atelie.app"
ln -s /Applications "$stage/source/Applications"
disk="$stage/Atelie-macOS.dmg"
hdiutil create -quiet -volname Atelie -srcfolder "$stage/source" -fs HFS+ -format UDZO "$disk"
hdiutil verify -quiet "$disk"
hdiutil attach -quiet -readonly -nobrowse -noautoopen -mountpoint "$volume" "$disk"
codesign --verify --strict --deep "$volume/Atelie.app"
diff -rq "$app" "$volume/Atelie.app"
test "$(readlink "$volume/Applications")" = /Applications
hdiutil detach -quiet "$volume"
cd "$root/release"
if test -f Atelie-macOS.dmg; then
    archive=$(mktemp -d "$root/release/previous.XXXXXXXX")
    mv Atelie-macOS.dmg "$archive/"
fi
mv "$disk" .
shopt -s nullglob
shasum -a 256 Atelie.app/Contents/MacOS/reflexdesk ./*.zip ./*.dmg ./*.exe ./*.msi > SHA256SUMS
shasum -a 256 -c SHA256SUMS
