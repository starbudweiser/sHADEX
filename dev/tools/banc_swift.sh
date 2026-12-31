#!/bin/zsh
# Contrôle le code SwiftUI d'un effet : compile pour macOS 15 et iOS 18 (Swift 6), puis le joue hors de l'écran.
#   dev/tools/banc_swift.sh <id> ["scénario"]     voir dev/tools/banc-swift/Banc.swift pour le scénario
# Planche : dev/work/essais/swift/<id>/planche.png (ligne 1 sombre, ligne 2 clair).
set -euo pipefail
cd "$(dirname "$0")/../.."
id="$1"; jeu="${2:-vue@0 0.5,0.5@50 vue@400 clic:0.5,0.5@500 vue@700 vue@1000 vue@1600}"
src="effets/$id/swiftui.swift"; metal="effets/$id/swiftui.metal"
D="$PWD/dev/work/essais/swift/$id"; A="$D/Banc.app/Contents"; mkdir -p "$A/MacOS" "$A/Resources"
MAC=$(xcrun --show-sdk-path); IOS=$(xcrun --sdk iphonesimulator --show-sdk-path)
swiftc -typecheck -parse-as-library -swift-version 6 -target arm64-apple-ios18.0-simulator -sdk "$IOS" "$src" &
ios=$!
if [ -f "$metal" ]; then xcrun metal -target air64-apple-macos15.0 -o "$A/Resources/default.metallib" "$metal"; fi
swiftc -Onone -parse-as-library -swift-version 6 -target arm64-apple-macos15.0 -sdk "$MAC" -o "$A/MacOS/Banc" "$src" dev/tools/banc-swift/Banc.swift
wait $ios && echo "$id : compile (macOS 15, iOS 18)"
grep -q "struct Essai: View" "$src" || { echo "$id : struct Essai manquante"; exit 1; }
printf '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>Banc</string><key>CFBundleIdentifier</key><string>fr.stephan.shadex.banc</string><key>LSUIElement</key><true/></dict></plist>' > "$A/Info.plist"
for t in sombre clair; do "$A/MacOS/Banc" "$D" $t "$jeu" & done; wait
n=$(ls "$D"/sombre-*.png | wc -l | tr -d ' ')
ffmpeg -v error -y -framerate 1 -i "$D/sombre-%d.png" -framerate 1 -i "$D/clair-%d.png" -filter_complex "[0]scale=400:-1,tile=${n}x1:padding=6[a];[1]scale=400:-1,tile=${n}x1:padding=6[b];[a][b]vstack" -frames:v 1 "$D/planche.png"
echo "  $D/planche.png"
