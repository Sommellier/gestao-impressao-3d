# Sistema de Gestão de Impressão 3D

[![Instaladores](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml)
[![Testes](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/tests.yml)
[![Licença MIT](https://img.shields.io/github/license/Sommellier/gestao-impressao-3d)](LICENSE)

## Sobre o projeto

Quanto custa fabricar uma peça? Há filamento suficiente para atender um pedido de dez kits? Quanto sobrou da venda depois das taxas e do frete?

Este aplicativo reúne as informações necessárias para responder a essas perguntas em uma pequena oficina de impressão 3D. Quem fabrica sob encomenda pode estimar um preço, registrar a produção e acompanhar a venda no mesmo catálogo. Quem trabalha com peças prontas pode consultar o saldo disponível e organizar os produtos em coleções.

A proposta é permitir que pessoas e pequenas empresas cuidem da própria operação sem mensalidade de software ou custo de hospedagem. O código é gratuito e pode ser adaptado à rotina de cada oficina.

![Painel de uma oficina fictícia](docs/screenshots/painel.png)

## Privacidade e armazenamento local

**Os dados ficam no computador.** Produtos, vendas, filamentos, clientes, informações financeiras e anexos são gravados em um banco SQLite. O aplicativo funciona sem conexão permanente e dispensa conta externa, servidor contratado e armazenamento em nuvem.

O perfil pertence ao usuário do sistema operacional. Computadores diferentes têm bases independentes. O DEB e o AppImage abertos pela mesma conta no Linux compartilham a base, inclusive após uma atualização. Não há sincronização automática.

O GitHub hospeda o código, a documentação e as versões distribuídas. A internet é necessária para baixar arquivos, consultar atualizações e usar integrações externas opcionais. O banco em uso não é criptografado pelo aplicativo. Veja [privacidade](docs/PRIVACY.md) e [backup](docs/BACKUP.md).

## Funcionalidades

| Área | O que você pode fazer |
| --- | --- |
| Painel e alertas | Consultar vendas, produção, pedidos recentes e materiais que precisam de reposição. |
| Produtos e coleções | Cadastrar SKU, fotos, variações e modelos STL ou 3MF. Agrupar produtos sem duplicar o estoque e simular o custo de uma coleção. |
| Filamentos e estoque | Identificar carretéis por material e cor. Acompanhar peso restante, entradas, saídas e reservas. |
| Produção | Registrar ordens, consumo de material e peças produzidas. |
| Vendas e canais | Lançar itens, taxas, frete, situação do pagamento e entrega. |
| Precificação | Simular custos de material, energia, mão de obra e máquina. Revisar fórmulas e publicar versões das regras. |
| Financeiro e relatórios | Acompanhar receita, despesas e resultados. Consultar relatórios e exportar tabelas. |
| Clientes, fornecedores e licenças | Manter cadastros e associar autorizações comerciais aos produtos. O registro não concede direitos sobre modelos. |
| Impressoras e manutenções | Cadastrar equipamentos, registrar intervenções e acompanhar alertas. |
| Administração | Gerenciar contas locais, permissões e aparência. Criar e restaurar backups e consultar atualizações. |

O cadastro de produtos inclui uma opção de abrir o arquivo em uma instalação local do Bambu Studio. O teste automatizado verifica a construção dos argumentos. O envio para uma impressora física não foi homologado. Revise o fatiamento e confirme a impressão no próprio Bambu Studio.

## Capturas de tela

As telas foram capturadas no aplicativo com um perfil temporário e dados de demonstração. Clique nas imagens para ampliá-las.

| Acesso | Catálogo |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Produtos](docs/screenshots/produtos.png) |
| ![Coleções](docs/screenshots/colecoes.png) | ![Filamentos](docs/screenshots/filamentos.png) |
| ![Precificação](docs/screenshots/precificacao.png) | ![Financeiro](docs/screenshots/financeiro.png) |

![Personalização da empresa](docs/screenshots/personalizacao.png)

## Como baixar

1. Abra [Releases](https://github.com/Sommellier/gestao-impressao-3d/releases). Se a lista estiver vazia, a primeira distribuição ainda está em preparação.
2. Escolha a versão marcada como **Latest**. Evite versões de prévia se usar o programa para trabalhar.
3. Expanda **Assets** e escolha um único instalador na tabela abaixo. Os arquivos chamados **Source code** são destinados a desenvolvedores.
4. Confira o arquivo conforme o [guia de instalação](docs/INSTALLATION.md), abra o instalador e siga as instruções. Não é necessário instalar Git ou Node.js.

| Plataforma | Arquivo em Assets | Como abrir |
| --- | --- | --- |
| Linux x64 com pacotes Debian | Linux-amd64.deb | Abra pelo instalador de software. A instalação do sistema pode pedir a senha de administrador. |
| Linux x64 portátil | Linux-x86_64.AppImage | Permita a execução nas propriedades do arquivo e dê dois cliques. |
| Windows x64 | Windows-x64.exe | Abra o arquivo e siga o assistente de instalação por usuário. |

### Windows

O alvo do instalador é Windows 10 ou 11 em processadores Intel ou AMD de 64 bits. Consulte a etapa Windows de [Instaladores](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml) para saber o que foi testado. A verificação no runner não certifica cada versão do Windows. Para atualizar, feche o programa e execute o novo EXE. Para remover, abra **Configurações → Aplicativos → Aplicativos instalados**.

### Linux

O ambiente de uso local é Zorin OS 18.2 x64. A CI usa Ubuntu 24.04 x64, com tela virtual e pacote extraído. O AppImage também pode rodar por extração quando o FUSE estiver indisponível. Consulte os [comandos e requisitos de instalação](docs/INSTALLATION.md).

## Primeiro acesso

Se já tiver uma cópia de outra instalação, escolha **Migrar instalação ou restaurar backup** antes de criar uma conta. Para começar uma empresa nova, siga estas etapas.

1. Informe seu nome, usuário e senha. A primeira conta será administradora. Guarde o código de recuperação em local privado.
2. Preencha o nome da empresa e escolha o logotipo. Em **Configurações → Aparência e identidade visual**, ajuste as cores, confira a prévia e salve.
3. Cadastre a primeira máquina em **Impressoras**. Confira o consumo elétrico, o valor e a vida útil.
4. Em **Filamentos**, registre material, peso e custo do carretel. Em **Produtos**, informe SKU, peso por peça e tempo de impressão.
5. Em **Precificação**, informe os custos reais da oficina. Confira uma peça conhecida antes de publicar a regra. Os valores iniciais de uma instalação nova não são uma tabela de preços recomendados.

## Atualizações

No login ou em **Configurações → Sobre o programa**, abra **Atualizações e novidades**. A consulta automática é opcional. Se houver uma versão estável mais recente, confira as mudanças e, como administrador, confirme o download. O programa verifica o pacote e cria uma cópia antes de orientar a instalação manual.

Para atualizar por conta própria, faça um backup, feche o aplicativo e instale a nova versão com a mesma conta do computador. No AppImage, substitua o executável. Ao reabrir, confira o catálogo e os saldos. Os dados ficam fora da pasta dos binários. Se algo falhar, preserve o perfil e siga o [procedimento de recuperação](docs/BACKUP.md).

## Backup e restauração

Abra **Configurações → Backup e restauração** e escolha **Criar backup**. Guarde o arquivo protegido fora do computador e a chave separadamente. Antes de formatar ou trocar de máquina, teste a restauração em outro perfil. Só a senha de login não recupera uma cópia criptografada.

No Linux, o perfil padrão fica em `~/.local/share/gestao-impressao-3d`. No Windows, fica em `%LOCALAPPDATA%\gestao-impressao-3d`. Veja [como transferir os dados](docs/BACKUP.md).

## Tecnologias

O Electron abre a janela. A interface usa React, TypeScript e ícones Lucide. A API local usa Node.js e SQLite. Sharp processa imagens, ExcelJS trabalha com planilhas e JSZip e Saxes ajudam a ler arquivos compactados e XML. O esbuild gera os bundles. Consulte a [arquitetura](docs/ARCHITECTURE.md).

## Desenvolvimento local

Em Linux x64, use Git, Node.js 24.24.0 e npm. Execute na raiz do clone. A variável DB abaixo aponta para uma base temporária, isolada do perfil pessoal.

```bash
git clone https://github.com/Sommellier/gestao-impressao-3d.git
cd gestao-impressao-3d
npm ci
npm run build
DB="$(mktemp -d)/teste.db" PORT=3081 npm start
```

Abra http://127.0.0.1:3081 e finalize com Ctrl+C. O servidor de desenvolvimento não oferece as caixas de diálogo nativas. O arquivo .env.example documenta as variáveis, que devem ser definidas no ambiente. Consulte [como gerar os instaladores](docs/RELEASING.md).

## Segurança

A autenticação é local. Novas senhas são protegidas por Argon2id com salt individual. O servidor confere as permissões de administrador, operação e consulta. Imagens são reprocessadas. Modelos passam por limites de tamanho e validação de formato. As atualizações usam HTTPS, assinatura Ed25519 do manifesto e conferência SHA-256 dos pacotes.

Use uma conta protegida no computador e mantenha cópias externas. Para relatar uma falha de segurança, siga [SECURITY.md](SECURITY.md).

## Testes e qualidade

```bash
npm run format:check
npm run check
npm run test:integration
npm run coverage
```

Os comandos incluem ESLint, TypeScript, testes de regras comerciais e controles de segurança, compilação, Playwright e verificação de migrações e backups. A CI também executa Gitleaks, npm audit e testes dos pacotes. Veja [escopo, evidências e limitações](docs/TESTING.md).

## Contribuições

Use [Issues](https://github.com/Sommellier/gestao-impressao-3d/issues) para reportar um defeito ou sugerir uma melhoria. Para propor código, testes ou documentação, siga o [guia de contribuição](CONTRIBUTING.md) e o [código de conduta](CODE_OF_CONDUCT.md).

## Licença

O código próprio é gratuito sob a [licença MIT](LICENSE), inclusive para uso comercial, modificação e redistribuição, preservados os avisos exigidos. Consulte os [termos de terceiros](THIRD_PARTY.md).
