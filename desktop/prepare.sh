#!/bin/bash
# Ferramentas de compilação em Linux x86-64. Não é executado pelos instaladores.
set -euo pipefail
export TOOLS="${TOOLS:-/tmp/g3-build}"
mkdir -p "$TOOLS"
cd "$TOOLS"
electron=45.8.2
for os in linux win32; do
 url="https://github.com/electron/electron/releases/download/v${electron}/electron-v${electron}-$os-x64.zip"
 curl -fsSL "$url" -o "$os.zip"
done
curl -fsSL https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64 -o runtime
sha256sum -c <<'HASH'
fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3  linux.zip
995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3  win32.zip
617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46  runtime
HASH
for os in linux win32; do unzip -oq "$os.zip" -d "$os";done
apt-get download nsis nsis-common
for f in nsis*.deb;do dpkg-deb -x "$f" ns;done
npm install --prefix win-sharp --os=win32 --cpu=x64 --ignore-scripts --no-audit --no-fund sharp@0.35.6
npm install --prefix tools --ignore-scripts --no-audit --no-fund resedit@3.1.1 png-to-ico@3.0.2
npm install --prefix runtime-node --ignore-scripts --no-audit --no-fund --force node-win-x64@24.24.0 node-linux-x64@24.24.0
mkdir -p audit
npm install --prefix audit --package-lock-only --ignore-scripts electron@"$electron"
for dir in audit win-sharp runtime-node tools; do npm audit --prefix "$dir" --audit-level=high; done
