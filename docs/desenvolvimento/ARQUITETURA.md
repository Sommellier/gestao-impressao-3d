# Arquitetura

O processo principal em `desktop/main.cjs` cria uma janela Electron com isolamento de contexto, sandbox e integração Node desativada no renderizador. Inicia um processo Node dedicado por `desktop/bridge.cjs`. O processo seleciona uma porta livre em 127.0.0.1. A janela adiciona uma credencial temporária aos pedidos locais. O modo de desenvolvimento pelo navegador não tem essa camada.

## Fluxo de uma alteração

1. A interface React em `src/app.tsx` monta os formulários com os esquemas de `src/domain/model.ts`.
2. `src/server.ts` confere sessão, origem e permissão. Cada operação de gravação identifica a revisão lida e a requisição.
3. `src/domain/operations.ts` aplica as regras do catálogo, do estoque, da produção e das vendas. Os cálculos de preço e de coleções ficam em `src/modules`.
4. SQLite persiste o estado, os identificadores de requisição, as contas, os modelos de impressão, a aparência, as preferências e o histórico de cópias. O controle de revisão evita sobrescrever uma atualização concorrente.

## Limites de confiança

As migrações em `database/migrations` são executadas em ordem numa transação. A versão do banco é independente da versão semântica do aplicativo. As rotinas de backup e recuperação ficam em `src/services/local-storage.ts`. O diretório de dados está descrito no [manual](../usuario/BACKUP.md).

O processo desktop escolhe arquivos e pastas nos diálogos do sistema. A consulta opcional ao GitHub é realizada pelo serviço de atualização. O pacote verificado não é executado pela API. A impressão depende de um programa externo separado.

## Distribuição

O esbuild gera os bundles. `desktop/stage.mjs` inclui os arquivos de execução por uma lista explícita. `.build/` recebe a montagem e `dist/` os instaladores. Os perfis, ferramentas de desenvolvimento, capturas e bancos de teste não são copiados para o aplicativo. Confira o [histórico da reorganização](ESTRUTURA.md).

[Voltar ao índice dos manuais](../README.md)
