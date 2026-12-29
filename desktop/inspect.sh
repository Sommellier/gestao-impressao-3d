#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
root=$(mktemp -d "$PWD/.build/inspect.XXXXXX")
(cd dist && sha256sum -c SHA256SUMS)
mkdir -p "$root"/{nsis,linux,appimage}
7z t dist/Gestao3D-"$version"-*.exe | tail -7
7z x -y -o"$root/nsis" dist/Gestao3D-"$version"-*.exe > "$root/nsis.log"
test -s "$root/nsis/Gestao3D.exe"
test -s "$root/nsis/resources/app/node.exe"
diff -qr .build/win32/resources/app "$root/nsis/resources/app"
cmp .build/win32/Gestao3D.exe "$root/nsis/Gestao3D.exe"
appimage=$(realpath dist/Gestao3D-"$version"-*.AppImage)
(cd "$root/appimage" && "$appimage" --appimage-extract >/dev/null)
diff -qr .build/linux/resources/app "$root/appimage/squashfs-root/resources/app"
dpkg-deb -x dist/Gestao3D-"$version"-*.deb "$root/linux"
diff -qr .build/linux/resources/app "$root/linux/opt/gestao3d/resources/app"
desktop-file-validate "$root/linux/usr/share/applications/gestao3d.desktop"
node tests/security/packages.ts
echo "Payload dos três pacotes verificado"
