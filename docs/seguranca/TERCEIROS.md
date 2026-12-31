# Código e recursos de terceiros

A [Licença Sommellier](../../LICENSE) permite o uso empresarial gratuito e proíbe vender o aplicativo ou cobrar pelo acesso, mesmo após modificações. Os direitos concedidos na versão 2.1.1 permanecem conforme o [aviso original](../licenses/AVISO-2.1.1.txt). As bibliotecas abaixo conservam suas próprias licenças. A licença do aplicativo não concede direitos sobre marcas, fotografias, modelos de impressão, arquivos importados ou outros bens de terceiros. As telas da documentação usam cadastros fictícios. Bambu Studio não acompanha o programa.

| Componente | Avisos e termos |
|---|---|
| React, React DOM, ExcelJS e Saxes | MIT, com avisos dos autores nos pacotes |
| JSZip | Usado sob a opção MIT da licença dupla |
| Ícones Lucide e Feather | ISC e MIT conforme [lista de atribuições](../licenses/lucide.txt) |
| Electron, Chromium e Node | Licenças dos runtimes e de suas dependências incluídas na distribuição |
| Sharp | Apache-2.0, com termos na pasta do módulo |
| libvips e bibliotecas associadas | LGPL e outras licenças, conforme [inventário](../licenses/libvips.md). Textos [LGPLv3](../licenses/LGPL-3) e [GPLv3](../licenses/GPL-3) |

As bibliotecas nativas são distribuídas separadamente do código do aplicativo. É permitido substituir as bibliotecas LGPL por versões modificadas compatíveis e realizar engenharia reversa para depurar essas modificações. Os arquivos ficam em resources/app/node_modules/@img. As versões compiladas constam em versions.json. Consulte o [código do libvips 8.18.8](https://github.com/libvips/libvips/tree/v8.18.8) e a [receita sharp-libvips](https://github.com/lovell/sharp-libvips). As fontes e instruções estão descritas abaixo.

O arquivo LICENSES.txt no pacote reúne avisos das dependências empacotadas. Os textos individuais nos módulos nativos e no diretório do runtime permanecem aplicáveis. A lista não altera as licenças originais.

## Fontes e reconstrução das distribuições 2.1.1 e 2.2.0

Na [página de versões](https://github.com/Sommellier/gestao-impressao-3d/releases), baixe **Fontes-nativas.tar** ao lado dos instaladores. Descompacte com `tar xf Fontes-nativas.tar` numa pasta vazia. Confira `sha256sum -c SHA256SUMS` dentro dela. O índice `origens.tsv` identifica cada arquivo, endereço original e hash. Os avisos e licenças dos autores continuam dentro das árvores de fontes. Os termos da aplicação não restringem os direitos concedidos pelas licenças dessas bibliotecas.

### Sharp 0.35.6

O arquivo inclui as fontes de libvips 8.18.8, GLib 2.91.0, FriBidi 1.0.18, libexif 0.6.26, libheif 1.23.7, librsvg 2.63.4, Pango 1.58.2 e proxy-libintl 0.5 sob LGPL, além de Cairo 1.18.6 (MPL 1.1), dependências e patches. As receitas são do sharp-libvips 1.3.5 e do build-win64-mxe 8.18.8. As etapas abaixo requerem Linux x64, Bash, Docker com suporte a BuildKit, Git e rede para ferramentas e dependências de compilação.

1. Extraia `sharp-libvips.tar.gz` e `build-win64-mxe.tar.gz` em diretórios separados usando `tar -xzf ARQUIVO -C DIRETORIO --strip-components=1`. Confira versions.properties e os scripts build/posix.sh e build/win.sh. Para recompilar uma alteração, substitua o download da fonte correspondente pela sua cópia no volume do contêiner e preserve os patches aplicáveis.
2. No diretório sharp-libvips execute `bash build.sh linux-x64`. Extraia sharp-libvips-linux-x64.tar.gz e substitua lib/libvips-cpp.so.8.18.8 em resources/app/node_modules/@img/sharp-libvips-linux-x64. Para AppImage, trabalhe na árvore extraída com `--appimage-extract` e abra AppRun.
3. Na árvore MXE, execute `bash build.sh -t x86_64-w64-mingw32.static vips-web`. Para usar o resultado local em vez do ZIP oficial, ajuste a etapa de download de build/win.sh para copiar vips-dev-x64-web-8.18.8-static.zip de /packaging. No diretório sharp-libvips rode `bash build.sh win32-x64`. Substitua libvips-42.dll em resources/app/node_modules/@img/sharp-win32-x64/lib, mantendo a interface da DLL C++ do Sharp. O código de libvips-cpp fica em cplusplus nas fontes de libvips. O módulo Node está no pacote npm [sharp 0.35.6](https://registry.npmjs.org/sharp/-/sharp-0.35.6.tgz).

### Electron e FFmpeg

O Electron 45.8.2 inclui a biblioteca dinâmica FFmpeg do Chromium 156.0.8078.159, revisão 9db86ce5b5b454dfc96c435f9f0723012980c37f. Consulte [LGPL 2.1](../licenses/LGPL-2.1), os avisos de Chromium no aplicativo e LICENSE.md nas fontes de FFmpeg. A engenharia reversa para depurar modificações e a substituição por uma biblioteca compatível são permitidas.

Extraia ffmpeg.tar.gz sem remover o primeiro nível e electron.tar.gz removendo um nível. Use o guia de compilação de Electron em docs/development/build-instructions-gn.md na árvore do Electron. Com depot_tools, sincronize a tag v45.8.2 pelo gclient conforme o guia e use o target x64 da plataforma. A sincronização aplica patches/ffmpeg conforme a lista .patches à árvore src/third_party/ffmpeg. Para usar as fontes anexas, substitua a árvore antes dos patches ou aplique suas mudanças depois da sincronização, sem reaplicar patches. Em src gere a configuração com `gn gen out/Release --args='import("//electron/build/args/release.gn")'` e compile com `autoninja -C out/Release electron`. Substitua libffmpeg.so ou ffmpeg.dll junto ao executável numa cópia de teste com o aplicativo fechado. Confira a inicialização e o carregamento de imagens antes de usar seus dados.
