#!/bin/bash
# Kopiert den App-Code in den Ordner dart-pi. Server, Skripte und Anleitung dort bleiben unverändert.
#   bash pi-paket.sh /pfad/zu/dart-pi
set -euo pipefail
Q="$(cd "$(dirname "$0")" && pwd)"; Z="${1:?Ordner dart-pi angeben}"; [ -f "$Z/server/server.js" ] || { echo "Das ist kein dart-pi-Ordner: $Z"; exit 1; }
rm -rf "$Z/app/js" "$Z/app/lib" "$Z/app/video"
cp "$Q"/{index.html,app.css,fonts.css,manifest.webmanifest,sw.js,icon-192.png,icon-512.png} "$Z/app/"
cp -r "$Q"/{js,lib,fonts,voice,video} "$Z/app/"
node "$Q/test/version.js"
