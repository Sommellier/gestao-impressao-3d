# Código e recursos de terceiros

A licença MIT do projeto cobre as contribuições originais licenciadas por Sommellier. Não concede direitos sobre marcas, fotografias, modelos de impressão, arquivos importados ou outros bens de terceiros. As telas da documentação usam cadastros fictícios. Bambu Studio não acompanha o programa.

| Componente | Avisos e termos |
|---|---|
| React, React DOM, ExcelJS e Saxes | MIT, com avisos dos autores nos pacotes |
| JSZip | Usado sob a opção MIT da licença dupla |
| Ícones Lucide e Feather | ISC e MIT conforme [lista de atribuições](docs/licenses/lucide.txt) |
| Electron, Chromium e Node | Licenças dos runtimes e de suas dependências incluídas na distribuição |
| Sharp | Apache-2.0, com termos na pasta do módulo |
| libvips e bibliotecas associadas | LGPL e outras licenças, conforme [inventário](docs/licenses/libvips.md). Textos [LGPLv3](docs/licenses/LGPL-3) e [GPLv3](docs/licenses/GPL-3) |

As bibliotecas nativas são distribuídas separadamente do código do aplicativo. É permitido substituir as bibliotecas LGPL por versões modificadas compatíveis e realizar engenharia reversa para depurar essas modificações. Os arquivos ficam em resources/app/node_modules/@img. As versões compiladas constam em versions.json. Consulte o [código do libvips 8.18.8](https://github.com/libvips/libvips/tree/v8.18.8) e a [receita sharp-libvips](https://github.com/lovell/sharp-libvips). Antes da distribuição, disponibilize as fontes correspondentes e as instruções de reconstrução dos componentes que as exigirem.

O arquivo LICENSES.txt no pacote reúne avisos das dependências empacotadas. Os textos individuais nos módulos nativos e no diretório do runtime permanecem aplicáveis. A lista não altera as licenças originais.
