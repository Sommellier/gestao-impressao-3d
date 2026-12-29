# Sistema de Gestão de Impressão 3D

**Este aplicativo foi desenvolvido para funcionar localmente. Os dados de produtos, filamentos, estoques, clientes, vendas, informações financeiras, licenças, fotografias e arquivos 3D são armazenados no computador do usuário.**

Não é necessário contratar hospedagem, criar uma conta em serviços externos ou utilizar armazenamento em nuvem.

O GitHub é utilizado para distribuição e atualização do software, não para armazenar os dados comerciais dos usuários.

A conexão com a internet é necessária apenas para download, verificação e instalação de atualizações e integrações externas opcionais.

## Da impressão à venda

Organize o catálogo, as coleções, os modelos STL e 3MF, as licenças e os materiais. Calcule custos, simule preços, registre ordens de produção e acompanhe estoque, vendas e rentabilidade. O Bambu Studio é opcional e a impressão exige confirmação humana.

![Painel em perfil de teste](docs/painel.png)

## Instalação e primeiro acesso

Requisitos da distribuição x64 incluem Windows 10/11 ou Linux com ambiente gráfico compatível com Ubuntu 24.04 e Zorin OS 18, bibliotecas GTK 3 e espaço para instalador, aplicativo, dados e cópias de segurança. A validação local foi em Zorin. Consulte [os testes](docs/TESTES.md) antes de instalar.

1. Após a publicação autorizada, abra **Releases** neste repositório e selecione a última versão estável. Baixe o EXE para Windows, DEB para Ubuntu/Zorin ou AppImage para Linux portátil. Não é necessário instalar Node ou Git.
2. Confirme a procedência da chave pública por um canal independente. Valide release.json com release.sig e compare o SHA-256 do arquivo com o valor no manifesto assinado. Exemplo com OpenSSL 3 e utilitários do Linux na pasta dos arquivos baixados.

```sh
openssl pkeyutl -verify -pubin -inkey release.pub -rawin -in release.json -sigfile release.sig
sha256sum Gestao3D-*.deb
```

3. Abra o instalador. Na primeira execução, crie o administrador local ou importe uma cópia anterior. Guarde o código de recuperação. Em **Usuários**, cadastre operadores e pessoas com permissão de consulta. Personalize a empresa em **Configurações → Aparência e identidade visual**.
4. Em **Backup e restauração**, crie uma cópia e guarde a chave separadamente. Em **Sobre o programa**, consulte versões, confira as novidades e confirme o download. A instalação e a reabertura são manuais.

[Instalação e atualização](docs/INSTALACAO.md) · [Backup e migração](docs/BACKUP.md) · [Privacidade](docs/PRIVACIDADE.md)

![Primeiro acesso sem dados pessoais](docs/inicio.png)

## Estrutura do projeto

| Diretório | Responsabilidade |
|---|---|
| [src](src/) | Interface React e servidor local |
| [src/modules](src/modules/) | Acesso, produtos, coleções, precificação e configurações |
| [src/components](src/components/) | Componentes compartilhados entre telas |
| [src/domain](src/domain/) | Modelo de dados, operações e relatórios |
| [src/services](src/services/) | Autenticação, persistência, imagens, arquivos e atualizações |
| [src/config](src/config/) e [src/utils](src/utils/) | Configuração, nomes dos instaladores e utilitários |
| [database/migrations](database/migrations/) | Migrações SQL versionadas |
| [public](public/) | HTML, estilos e ícone do programa |
| [desktop](desktop/) | Janela Electron, integração nativa e empacotamento |
| [tests](tests/) | Cenários unitários, de integração, de segurança e de ponta a ponta |
| [scripts](scripts/) | Backup, comparação de planilha e assinatura |
| [docs](docs/) | Manuais, evidências e [mapa da reorganização](docs/ESTRUTURA.md) |

As montagens intermediárias ficam em `.build/` e os instaladores locais em `dist/`. O perfil do usuário fica fora do repositório. Consulte [Backup](docs/BACKUP.md) para localizar os dados.

## Desenvolvimento

React, TypeScript e esbuild compõem a interface. O Electron hospeda a janela isolada. Um processo Node com SQLite fornece a API em loopback. Use Linux x64 com Node 24.24 e npm. Execute os comandos na raiz. A configuração de exemplo documenta variáveis de ambiente. Use uma base descartável para desenvolvimento.

```sh
git clone https://github.com/Sommellier/gestao-impressao-3d.git
cd gestao-impressao-3d
npm ci
npm run build
DB="$(mktemp -d)/teste.db" PORT=3081 npm start
```

Abra http://127.0.0.1:3081 para desenvolvimento. Em outro terminal, na raiz do projeto, rode `npm run check` e `npm run test:integration` com bancos descartáveis. O clone de um repositório privado exige permissão no GitHub. Consulte [Testes](docs/TESTES.md), [Publicação](docs/PUBLICACAO.md) e [Contribuição](CONTRIBUTING.md).

## Segurança e limites

O banco local exige proteção da conta e do disco. O backup automático depende da abertura do programa. O instalador ainda não tem assinatura nativa do Windows. A consulta requer um repositório oficial configurado. Relate problemas em privado conforme [Segurança](SECURITY.md). Veja o [relatório](docs/RELATORIO.md) e o [histórico de versões](CHANGELOG.md).

## Licença

O proprietário ainda não autorizou uma licença pública de uso ou redistribuição. Solicite autorização antes de distribuir. Componentes de terceiros mantêm suas próprias licenças.
