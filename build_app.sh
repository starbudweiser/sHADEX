#!/bin/zsh
# Construit sHADEX.app (appli + commande shadex embarquée), la signe et l'installe dans
# ~/Applications/Applications Personnelles. DEV=1 : « sHADEX Dev » (identifiant .dev, données séparées, jamais installée).
# Le paquet est mis à jour en place : après le retrait d'un fichier source, partir d'un paquet neuf.
set -euo pipefail
cd "$(dirname "$0")"
NAME="sHADEX"; BID="fr.stephan.shadex"
[ -n "${DEV:-}" ] && { NAME="sHADEX Dev"; BID="fr.stephan.shadex.dev"; NO_INSTALL=1; }
APP="$NAME.app"; DEST="${INSTALL_DIR:-$HOME/Applications/Applications Personnelles}"
R="$APP/Contents/Resources"; W="dev/work/build"
mkdir -p "$APP/Contents/MacOS" "$R/bin" "$R/web/interface/fonts" "$W"
swiftc -O -wmo -swift-version 5 -parse-as-library -target arm64-apple-macos15 -o "$APP/Contents/MacOS/sHADEX" mac/Sources/*.swift
swiftc -O -swift-version 5 -target arm64-apple-macos15 -o "$R/bin/shadex" mac/cli/main.swift
strip -x "$APP/Contents/MacOS/sHADEX" "$R/bin/shadex"
ditto effets "$R/web/effets"; ditto labo "$R/web/labo"
cp interface/*.(js|html|css) "$R/web/interface/"
cp /Volumes/SKYRIM/TOOLS/DESIGN/Socle/tokens.css "$R/web/interface/" 2>/dev/null || cp maquettes/tokens.css "$R/web/interface/"
cp assets/AtkinsonHyperlegibleNext.ttf "$R/web/interface/fonts/"
if [ ! -f assets/AppIcon.icns ]; then
  swiftc assets/make_icon.swift -o "$W/make_icon" && "$W/make_icon" assets/icon-1024.png
  I="$W/AppIcon.iconset"; mkdir -p "$I"
  for s in 16 32 128 256 512; do sips -z $s $s assets/icon-1024.png --out "$I/icon_${s}x${s}.png" >/dev/null; sips -z $((s*2)) $((s*2)) assets/icon-1024.png --out "$I/icon_${s}x${s}@2x.png" >/dev/null; done
  iconutil -c icns "$I" -o assets/AppIcon.icns
fi
cp assets/AppIcon.icns "$R/"
# Le catalogue garde le fond coloré quand macOS affiche les icônes en sombre (l'icns seul passe au noir).
[ -f assets/compile/Assets.car ] || ./assets/make_car.sh
cp assets/compile/Assets.car "$R/"
cp Resources/Info.plist "$APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier $BID" -c "Set :CFBundleDisplayName $NAME" -c "Set :CFBundleName $NAME" "$APP/Contents/Info.plist"
SIGN="/Volumes/OWC 6To/TAF/DEV/_TOOLS/sign_app.sh"
if [ -x "$SIGN" ]; then "$SIGN" "$APP"; else codesign --force --deep -s - "$APP"; fi
if [ -z "${NO_INSTALL:-}" ]; then
  mkdir -p "$DEST"; ditto "$APP" "$DEST/$APP"; echo "Installée : $DEST/$APP"
fi
echo "OK : $APP"
