# Sistema de Gestão de Impressão 3D

[![Instaladores](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml)
[![Testes](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/tests.yml)
[Licença de uso gratuito](LICENSE)

[Baixar o aplicativo](https://github.com/Sommellier/gestao-impressao-3d/releases/latest) · [Instalação](docs/usuario/INSTALACAO.md) · [Todos os manuais](docs/README.md)

**Uso gratuito, inclusive em empresas.** A [licença atual](#licença) proíbe vender o software ou cobrar pelo acesso, mesmo após modificações. Cada download segue a licença que acompanha a respectiva versão.

## Sobre o projeto

Quanto custa fabricar uma peça? Há filamento suficiente para atender um pedido de dez kits? Quanto sobrou da venda depois das taxas e do frete?

Este aplicativo reúne as informações necessárias para responder a essas perguntas em uma pequena oficina de impressão 3D. Quem fabrica sob encomenda pode estimar um preço, registrar a produção e acompanhar a venda no mesmo catálogo. Quem trabalha com peças prontas pode consultar o saldo disponível e organizar os produtos em coleções.

A proposta é permitir que pessoas e pequenas empresas cuidem da própria operação sem mensalidade de software ou custo de hospedagem. O código é gratuito e pode ser adaptado à rotina de cada oficina.

![Painel de uma oficina fictícia](docs/screenshots/painel.png)

## Privacidade e armazenamento local

**Os dados ficam no computador.** Produtos, vendas, filamentos, clientes, informações financeiras e anexos são gravados em um banco SQLite. O aplicativo funciona sem conexão permanente e dispensa conta externa, servidor contratado e armazenamento em nuvem.

O perfil pertence ao usuário do sistema operacional. Computadores diferentes têm bases independentes. O DEB e o AppImage abertos pela mesma conta no Linux compartilham a base, inclusive após uma atualização. Não há sincronização automática.

O GitHub hospeda o código, a documentação e as versões distribuídas. A internet é necessária para baixar arquivos, consultar atualizações e usar integrações externas opcionais. O banco em uso não é criptografado pelo aplicativo. Veja [privacidade](docs/seguranca/PRIVACIDADE.md) e [backup](docs/usuario/BACKUP.md).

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

[Consultar a versão estável mais recente](https://github.com/Sommellier/gestao-impressao-3d/releases/latest)

A versão 2.1.1 foi publicada antes da mudança de licença. Consulte os [termos que acompanham essa versão](https://github.com/Sommellier/gestao-impressao-3d/blob/v2.1.1/LICENSE).

Na versão marcada como **Latest**, abra **Assets** e escolha um arquivo para seu computador de 64 bits.

| Se você usa | Escolha | Como instalar |
| --- | --- | --- |
| Windows em processador Intel ou AMD | **.exe** | Abra o assistente e siga as etapas. |
| Zorin OS ou Ubuntu | **.deb** | Abra com o instalador de software. O sistema pode pedir a senha de administrador. |
| Linux compatível, se preferir um aplicativo portátil | **.AppImage** | Permita a execução nas propriedades do arquivo e abra com dois cliques. |

Não é preciso instalar Git, Node.js ou ferramentas de desenvolvimento. Confira os [sistemas testados e cuidados de instalação](docs/usuario/INSTALACAO.md). Os dados permanecem no seu computador.

## Primeiro acesso

Crie a conta de administrador, guarde o código de recuperação e informe o nome da empresa. Se já usa o sistema em outro computador, escolha a migração antes de criar uma conta. O [guia de primeiro acesso](docs/usuario/PRIMEIRO_ACESSO.md) explica como configurar a oficina.

## Atualizações e backup

Na versão 2.3.0 em desenvolvimento, acesse **Configurações → Sobre o programa** como administrador. Confira as novidades e clique em **Atualizar agora**. O aplicativo valida o pacote, verifica o backup e reinicia. Instalações anteriores precisam receber uma primeira versão com o atualizador integrado.

[Como atualizar](docs/usuario/ATUALIZACAO.md) · [Backup e restauração](docs/usuario/BACKUP.md) · [Todos os manuais](docs/README.md)

## Tecnologias

O Electron abre a janela. A interface usa React, TypeScript e ícones Lucide. A API local usa Node.js e SQLite. Sharp processa imagens, ExcelJS trabalha com planilhas e JSZip e Saxes ajudam a ler arquivos compactados e XML. O esbuild gera os bundles. Consulte a [arquitetura](docs/desenvolvimento/ARQUITETURA.md).

## Desenvolvimento local

Em Linux x64, use Git, Node.js 24.24.0 e npm. Execute na raiz do clone. A variável DB abaixo aponta para uma base temporária, isolada do perfil pessoal.

```bash
git clone https://github.com/Sommellier/gestao-impressao-3d.git
cd gestao-impressao-3d
npm ci
npm run build
DB="$(mktemp -d)/teste.db" PORT=3081 npm start
```

Abra http://127.0.0.1:3081 e finalize com Ctrl+C. O servidor de desenvolvimento não oferece as caixas de diálogo nativas. O arquivo .env.example documenta as variáveis, que devem ser definidas no ambiente. Consulte [como gerar os instaladores](docs/desenvolvimento/PUBLICACAO.md).

## Segurança

A autenticação é local. Novas senhas são protegidas por Argon2id com salt individual. O servidor confere as permissões de administrador, operação e consulta. Imagens são reprocessadas. Modelos passam por limites de tamanho e validação de formato. As atualizações usam HTTPS, assinatura Ed25519 do manifesto e conferência SHA-256 dos pacotes.

Use uma conta protegida no computador e mantenha cópias externas. Para relatar uma falha de segurança, siga [SECURITY.md](.github/SECURITY.md).

## Testes e qualidade

```bash
npm run format:check
npm run check
npm run test:integration
npm run coverage
```

Os comandos incluem ESLint, TypeScript, testes de regras comerciais e controles de segurança, compilação, Playwright e verificação de migrações e backups. A CI também executa Gitleaks, npm audit e testes dos pacotes. Veja [escopo, evidências e limitações](docs/desenvolvimento/TESTES.md).

## Contribuições

Use [Issues](https://github.com/Sommellier/gestao-impressao-3d/issues) para reportar um defeito ou sugerir uma melhoria. Para propor código, testes ou documentação, siga o [guia de contribuição](.github/CONTRIBUTING.md) e o [código de conduta](.github/CODE_OF_CONDUCT.md).

## Licença

**Você pode usar o sistema gratuitamente na sua empresa e cobrar pelas peças que vender.** Também pode estudar, modificar e compartilhar o programa de graça, mantendo os créditos e as condições da [Licença Sommellier](LICENSE).

**É proibido vender o aplicativo ou cobrar pelo acesso**, inclusive por assinatura, hospedagem como serviço, pacote pago ou versão modificada com outro nome. Treinamento e suporte opcionais podem ser cobrados se o acesso ao sistema continuar gratuito.

O código está disponível para consulta e adaptação sob essas restrições. Os termos valem para o material publicado sob a nova licença. A [versão 2.1.1](https://github.com/Sommellier/gestao-impressao-3d/blob/v2.1.1/LICENSE) mantém as permissões concedidas na publicação original. Consulte também os [termos de terceiros](docs/seguranca/TERCEIROS.md).

Salve Maria<br>
E que viva Cristo Rei!
