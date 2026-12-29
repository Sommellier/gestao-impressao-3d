#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TOOLS="${TOOLS:-/tmp/g3-build}"
title=$(node -e "import('./src/config/program.ts').then(m=>console.log(m.program.name))")
version=$(node -e "import('./src/config/program.ts').then(m=>console.log(m.program.version))")
mkdir -p dist .build
umask 022
out="$PWD/dist/Gestao3D-$version"
if [[ ${1:-all} != linux ]];then
 node desktop/stage.mjs win32
 python3 - <<'PY'
from pathlib import Path
base=Path('.build/win32')
with open('.build/remove.nsh','w') as out:
 for p in sorted(base.rglob('*'),key=lambda p:-len(p.parts)):
  line=str(p.relative_to(base)).replace('/','\\').replace('$','$$')
  print(('RMDir' if p.is_dir() else 'Delete')+' "$INSTDIR\\'+line+'"',file=out)
PY
 NSISDIR="$TOOLS/ns/usr/share/nsis" "$TOOLS/ns/usr/bin/makensis" -V2 "-DTITLE=$title" "-DVERSION=$version" "-DSOURCE=$PWD/.build/win32" "-DREMOVE=$PWD/.build/remove.nsh" "-DOUTPUT=$out-Windows-x64.exe" desktop/windows.nsi
fi
if [[ ${1:-all} != win32 ]];then
 node desktop/stage.mjs linux
 app="$PWD/.build/linux"
 cat > "$app/gestao3d.desktop" <<ENTRY
[Desktop Entry]
Name=$title
Exec=gestao3d
Icon=gestao3d
Type=Application
Terminal=false
Categories=Office;
StartupWMClass=gestao3d
ENTRY
 cp "$app/resources/app/icon.png" "$app/gestao3d.png"
 ln -sf gestao3d.png "$app/.DirIcon"
 cat > "$app/AppRun" <<'RUN'
#!/bin/sh
HERE="$(dirname "$(readlink -f "$0")")"
exec "$HERE/gestao3d" "$@"
RUN
 chmod 755 "$app/AppRun"
 mksquashfs "$app" .build/app.squashfs -noappend -root-owned -no-progress -quiet -comp zstd -processors 3
 cat "$TOOLS/runtime" .build/app.squashfs > "$out-Linux-x86_64.AppImage"
 chmod 755 "$out-Linux-x86_64.AppImage"
 deb=$(mktemp -d "$PWD/.build/pkg.XXXXXX")
 mkdir -p "$deb"/{DEBIAN,opt,usr/bin,usr/share/applications,usr/share/icons/hicolor/512x512/apps}
 cp -a "$app" "$deb/opt/gestao3d"
 ln -s /opt/gestao3d/gestao3d "$deb/usr/bin/gestao3d"
 cp "$app/gestao3d.desktop" "$deb/usr/share/applications/"
 cp "$app/gestao3d.png" "$deb/usr/share/icons/hicolor/512x512/apps/"
 chmod 4755 "$deb/opt/gestao3d/chrome-sandbox"
 chmod 755 "$deb"
 cat > "$deb/DEBIAN/control" <<META
Package: gestao-impressao-3d
Version: $version
Architecture: amd64
Maintainer: Gestão 3D <local@localhost>
Section: office
Priority: optional
Installed-Size: $(du -sk "$deb/opt"|cut -f1)
Depends: libgtk-3-0 | libgtk-3-0t64, libnss3, libasound2 | libasound2t64, libxss1, libgbm1, libnotify4, libxtst6, libatspi2.0-0 | libatspi2.0-0t64, libc6 (>= 2.34)
Description: $title
 Controle local de impressão 3D, estoque e vendas.
META
 dpkg-deb --root-owner-group --threads-max=3 -Zzstd -z6 -b "$deb" "$out-Linux-amd64.deb"
fi
(cd dist;sha256sum Gestao3D-"$version"-* > SHA256SUMS)
