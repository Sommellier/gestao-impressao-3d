# Arquitetura

O processo principal em `desktop/main.cjs` cria uma janela Electron com isolamento de contexto, sandbox e integração Node desativada no renderizador. Inicia um processo Node dedicado por `desktop/bridge.cjs`. O processo seleciona uma porta livre em 127.0.0.1. A janela adiciona uma credencial temporária aos pedidos locais. O modo de desenvolvimento pelo navegador não tem essa camada.

## Fluxo de uma alteração

1. A interface React em `src/app.tsx` monta os formulários com os esquemas de `src/domain/model.ts`.
2. `src/server.ts` confere sessão, origem e permissão. Cada operação de gravação identifica a revisão lida e a requisição.
3. `src/domain/operations.ts` aplica as regras do catálogo, do estoque, da produção e das vendas. Os cálculos de preço e de coleções ficam em `src/modules`.
4. SQLite persiste o estado, os identificadores de requisição, as contas, os modelos de impressão, a aparência, as preferências e o histórico de cópias. O controle de revisão evita sobrescrever uma atualização concorrente.

## Limites de confiança

As migrações em `database/migrations` são executadas em ordem numa transação. A versão do banco é independente da versão semântica do aplicativo. As rotinas de backup e recuperação ficam em `src/services/local-storage.ts`. O diretório de dados está descrito no [manual](../usuario/BACKUP.md).

O processo desktop escolhe arquivos e pastas nos diálogos do sistema. A consulta opcional ao GitHub é realizada pelo serviço de atualização. O instalador prepara o pacote autenticado no perfil e o Electron coordena a troca de versão. A impressão depende de um programa externo separado.

## Distribuição

O esbuild gera os bundles. `desktop/stage.mjs` inclui os arquivos de execução por uma lista explícita. `.build/` recebe a montagem e `dist/` os instaladores. Os perfis, ferramentas de desenvolvimento, capturas e bancos de teste não são copiados para o aplicativo. Confira o [histórico da reorganização](ESTRUTURA.md).

[Voltar ao índice dos manuais](../README.md)

## Relatório técnico da atualização integrada · 2.3.0 em desenvolvimento

### Fluxo e responsabilidades

- `src/modules/configuracoes/Updates.tsx` atende login, painel e Sobre o programa. Mostra as notas assinadas, preferências, estado, datas, histórico e progresso calculado pelos bytes recebidos. O diálogo bloqueia a interação durante a instalação. A consulta automática fica no painel administrativo e perde a autorização para iniciar a instalação quando esse painel é desmontado.
- `src/server.ts` e `src/services/update-center.ts` verificam a sessão administrativa, coordenam a exclusão mútua, suspendem gravações concorrentes e registram eventos. A preferência booleana antiga é lida sem ativar a instalação automática. O diário local conserva 50 eventos e não contém senhas nem chaves de assinatura.
- `src/services/updates.ts` compara versões estáveis numéricas, limita origens e tamanho e valida o manifesto Ed25519 e o SHA-256. A confirmação repete a consulta e confere a versão solicitada. O arquivo é conferido novamente em disco. O pacote é mantido em memória durante a transferência, com limite de 400 MiB.
- `src/services/local-storage.ts` verifica o SQLite e confere a cópia cifrada por decifragem e comparação antes da instalação. O processo de migração utiliza uma segunda cópia validada, mantendo o original reservado. A atualização não exige mudança de esquema nesta versão.
- `src/services/installer.ts` extrai o DEB com dpkg-deb, o AppImage pelo próprio runtime e o instalador Windows com a opção privada de `desktop/windows.nsi`. Verifica identidade, versão, chave, repositório e componentes essenciais. A pasta de dados precisa permitir execução de binários. O instalador inicial permanece como lançador do perfil.
- `desktop/bridge.cjs` e `desktop/main.cjs` encerram o serviço antes da troca. `desktop/activation.cjs` e `desktop/launcher.cjs` registram a operação em gestao.db.updates, reservam o banco original e iniciam o executável em Atualizacoes. A confirmação exige o processo esperado, a versão, o identificador da tentativa, a abertura do banco validado e o formulário de login carregado. O supervisor aguarda até três minutos. Uma falha antes da confirmação recupera o original. Uma interrupção pendente é tratada na abertura seguinte. A recuperação automática não cobre defeitos detectados depois da confirmação.
- `desktop/stage.mjs` inclui os novos componentes na distribuição. A publicação continua usando o [fluxo de distribuição assinado](PUBLICACAO.md). O processo não altera o pacote do sistema operacional. Versões privadas anteriores podem permanecer no perfil e consumir espaço.

### Validação local

| Ensaio | Resultado |
| --- | --- |
| TypeScript, ESLint, Prettier, compilação da interface | Aprovados |
| Negócio e segurança | 26 testes unitários e 7 de segurança aprovados. Cobertura de linhas de 77,99% no comando de cobertura do projeto |
| Integração do atualizador | 3 testes aprovados. Espaço insuficiente simulado, interrupção com reabertura, permissões, concorrência, preferência antiga e versão atual |
| Falhas de distribuição | Transporte interrompido durante o download, conteúdo truncado ou alterado, assinatura inválida e falha do backup rejeitados |
| Electron e Playwright em Linux x64 | DEB e AppImage aprovados. Instalação automática com SQL inválido restaurou a versão anterior. Atualizar agora aplicou a migração de teste do esquema 5 para 6, preservou o conteúdo de state e abriu a versão nova novamente pelo lançador inicial |
| Regressão | Integração SQLite, recuperação, anexos, autenticação, produtos, coleções, filamentos, estoque, precificação, permissões, formulários e responsividade aprovados |
| Documentação | 142 links internos e 9 imagens verificados |

O primeiro ensaio AppImage expôs uma janela de progresso que impedia o reinício durante a recuperação. O supervisor passou a destruir essa janela antes de sair. Os dois formatos passaram após a correção.

Para reproduzir em Linux x64 com Node 24.24, dependências instaladas, ambiente gráfico e pacotes montados, execute na raiz do projeto:

```sh
npm run check
npm run test:integration
npm run coverage
node tests/e2e/updater.ts .build/linux
node tests/e2e/updater.ts .build/linux dist/*.AppImage
```

Use um único AppImage correspondente à montagem. Os testes criam perfis temporários e pacotes completos com chave descartável. A resposta do GitHub é substituída por dados locais apenas no bundle de teste. A versão 9.0.0 é exclusiva do ensaio. O teste iniciou o Electron a partir de uma cópia do runtime Linux e exercitou os dois formatos como destino.

### Limites da validação

Não houve publicação, alteração do aplicativo pessoal nem teste entre duas releases públicas. A primeira instalação do mecanismo precisa ser feita por uma distribuição compatível. O fluxo Windows ganhou uma verificação de extração privada no CI, ainda sem execução local. Falta de espaço e interrupção foram reproduzidas de forma controlada, sem esgotar o disco ou desligar o computador. O teste de integridade dos dados usa um perfil de teste, sem acesso ao cadastro pessoal.
