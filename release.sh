#!/bin/zsh
# Publie une version : compile, notarise (Apple), zippe avec son SHA-256 puis crée la release GitHub.
# La version vient de Resources/Info.plist ; les notes de DEV/_TOOLS/changelogs/sHADEX_<version>.txt.
set -euo pipefail
cd "$(dirname "$0")"
T="/Volumes/OWC 6To/TAF/DEV/_TOOLS"
VERSION="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' Resources/Info.plist)"
TAG="v$VERSION"
DIST="$PWD/dist/$VERSION-$(date +%H%M%S)"   # dossier neuf à chaque publication
git diff --quiet && git diff --cached --quiet || { echo "Modifications non commitées : commiter avant la release." >&2; exit 1; }
! git rev-parse "$TAG" >/dev/null 2>&1 || { echo "La version $TAG existe déjà." >&2; exit 1; }

NO_INSTALL=1 ./build_app.sh
mkdir -p "$DIST"
DIST="$DIST" "$T/notarize_app.sh" sHADEX.app
ZIP="$DIST/sHADEX.zip"
(cd "$DIST" && shasum -a 256 sHADEX.zip > sHADEX.zip.sha256)
python3 "$T/release_notes.py" sHADEX "$VERSION" --sha "$ZIP.sha256" -o "$DIST/notes.md"

git push -q origin main
git tag "$TAG" && git push -q origin "$TAG"
gh release create "$TAG" "$ZIP" "$ZIP.sha256" --title "sHADEX $VERSION" --notes-file "$DIST/notes.md"
# catalogue mHUB
gh repo edit starbudweiser/sHADEX --add-topic desktop-mac-toolkit --add-topic mhub-creative
