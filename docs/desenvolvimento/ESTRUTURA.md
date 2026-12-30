# Reorganização do projeto 2.1.0

## Antes e depois

O ponto de partida foi o commit privado `31877ad`. Havia 66 arquivos rastreados, incluindo 28 arquivos TypeScript, TSX e SQL na raiz. O diretório desktop também continha testes, uma fábrica de dados de teste e scripts de assinatura. A documentação de operação dividia a raiz com os executáveis de desenvolvimento. O inventário está no fim deste documento.

As políticas ficam em `.github/`. Os guias estão organizados por assunto no [índice](../README.md). Consulte o [mapa de responsabilidades](ARQUITETURA.md). A organização segue as fronteiras atuais do programa. Os cadastros de vendas, estoque, produção, filamentos e licenças continuam usando o modelo e as operações compartilhadas. Não foram criadas pastas vazias ou cópias de regras para representar itens do menu.

## Responsabilidades separadas

- O antigo Desktop.tsx foi dividido em acesso, preferências, atualização e campos compartilhados. A integração nativa permanece em desktop.
- A interface principal usa componentes de resumo, utilitários de arquivos e rótulos extraídos. A API delega a leitura e a gravação de preferências a um serviço.
- A configuração da localização do banco é compartilhada pelo servidor e pelo utilitário de backup. Para um banco específico, defina DB explicitamente. O utilitário não cria mais a pasta data na raiz.
- A seleção do instalador, a assinatura e a conferência compartilham os mesmos sufixos de plataforma. A preparação usa uma única versão do Electron para download e auditoria. As verificações de pacote foram separadas da integração com SQLite.
- As três migrações foram movidas sem alterações de conteúdo. O empacotamento copia os SQLs na mesma estrutura usada na execução local. O esquema e os critérios financeiros foram preservados.
- As dependências de teste e desenvolvimento Playwright, Chromium de teste, esbuild e Prettier passaram a devDependencies. A tipagem passou a rejeitar variáveis locais sem uso. Foram eliminados imports sem referência, inclusive ícones e funções de apoio.

## Preservação e privacidade

O inventário por SHA-256 não encontrou arquivos idênticos entre os 66 arquivos originais. Nenhuma funcionalidade ou arquivo sem análise de referências foi descartado. O verificador de assinatura mudou de pasta e passou a usar a lista comum de artefatos. A mudança de conteúdo pode fazer o Git apresentá-lo como exclusão e inclusão. As cópias de execução, inspeção e instalação ficam fora do versionamento.

As montagens temporárias ficam em `.build/`, o JavaScript compilado em `public/desktop.js` e os pacotes em `dist/`. Somente os arquivos explícitos da montagem entram no instalador. Não use a raiz do projeto como destino de backups ou exportações. As imagens de documentação são de perfis de teste. Revise novos arquivos antes do commit, inclusive em docs. A chave de assinatura, o histórico de trabalho anterior à distribuição e os perfis de usuários ficam fora do repositório.

## Validação e limites

Consulte [Testes](TESTES.md). As mudanças de caminhos e referências foram aplicadas em conjunto para manter a compilação coerente. Os testes de atualização usam transporte de teste e o assistente de importação usa um perfil descartável. A execução de uma release oficial entre versões e a instalação nativa no Windows continuam exigindo validação separada.

A janela principal e o controlador HTTP ainda concentram navegação e despacho de operações. Uma divisão posterior deve respeitar os formulários compartilhados, as permissões e a revisão transacional do estado. Não houve mudança no formato de dados ou no número de versão da candidata.

## Inventário de arquivos

| Caminho anterior | Caminho após a reorganização |
|---|---|
| `.env.example` | `.env.example` |
| `.github/dependabot.yml` | `.github/dependabot.yml` |
| `.github/workflows/ci.yml` | `.github/workflows/ci.yml` |
| `.gitignore` | `.gitignore` |
| `001.sql` | `database/migrations/001.sql` |
| `002.sql` | `database/migrations/002.sql` |
| `003.sql` | `database/migrations/003.sql` |
| `Appearance.tsx` | `src/modules/configuracoes/Appearance.tsx` |
| `BACKUP.md` | [docs/usuario/BACKUP.md](../usuario/BACKUP.md) |
| `CHANGELOG.md` | `CHANGELOG.md` |
| `CONTRIBUTING.md` | [.github/CONTRIBUTING.md](../../.github/CONTRIBUTING.md) |
| `CollectionMetrics.tsx` | `src/modules/colecoes/CollectionMetrics.tsx` |
| `Desktop.tsx` | `src/modules/auth/Access.tsx` |
| `INSTALACAO.md` | [docs/usuario/INSTALACAO.md](../usuario/INSTALACAO.md) |
| `PRIVACIDADE.md` | [docs/seguranca/PRIVACIDADE.md](../seguranca/PRIVACIDADE.md) |
| `PUBLICACAO.md` | [docs/desenvolvimento/PUBLICACAO.md](PUBLICACAO.md) |
| `PrintField.tsx` | `src/modules/produtos/PrintField.tsx` |
| `README.md` | `README.md` |
| `RELATORIO.md` | [docs/seguranca/RELATORIO_SEGURANCA.md](../seguranca/RELATORIO_SEGURANCA.md) |
| `SECURITY.md` | [.github/SECURITY.md](../../.github/SECURITY.md) |
| `TESTES.md` | [docs/desenvolvimento/TESTES.md](TESTES.md) |
| `app.tsx` | `src/app.tsx` |
| `appearance-store.ts` | `src/services/appearance-store.ts` |
| `backup.ts` | `scripts/backup.ts` |
| `collections.tsx` | `src/modules/colecoes/collections.tsx` |
| `compare.ts` | `scripts/compare.ts` |
| `desktop/bridge.cjs` | `desktop/bridge.cjs` |
| `desktop/check-signature.mjs` | `scripts/release/check-signature.mjs` |
| `desktop/fixture.ts` | `tests/fixtures/fixture.ts` |
| `desktop/import-test.ts` | `tests/e2e/import-test.ts` |
| `desktop/inspect.sh` | `desktop/inspect.sh` |
| `desktop/main.cjs` | `desktop/main.cjs` |
| `desktop/package.sh` | `desktop/package.sh` |
| `desktop/prepare.sh` | `desktop/prepare.sh` |
| `desktop/sign.mjs` | `scripts/release/sign.mjs` |
| `desktop/smoke.ts` | `tests/e2e/smoke.ts` |
| `desktop/stage.mjs` | `desktop/stage.mjs` |
| `desktop/verify.ts` | `tests/integration/verify.ts` |
| `desktop/windows.nsi` | `desktop/windows.nsi` |
| `docs/inicio.png` | `docs/inicio.png` |
| `docs/login.png` | `docs/login.png` |
| `docs/painel.png` | `docs/painel.png` |
| `e2e.ts` | `tests/e2e/e2e.ts` |
| `eslint.config.js` | `eslint.config.js` |
| `local-auth.ts` | `src/services/local-auth.ts` |
| `local-storage.ts` | `src/services/local-storage.ts` |
| `model.ts` | `src/domain/model.ts` |
| `operations.ts` | `src/domain/operations.ts` |
| `package-lock.json` | `package-lock.json` |
| `package.json` | `package.json` |
| `price-fixture.ts` | `tests/fixtures/price-fixture.ts` |
| `price.ts` | `src/modules/precificacao/price.ts` |
| `print-files.ts` | `src/services/print-files.ts` |
| `program.ts` | `src/config/program.ts` |
| `public/index.html` | `public/index.html` |
| `public/program.svg` | `public/program.svg` |
| `public/style.css` | `public/style.css` |
| `release.pub` | `release.pub` |
| `reports.ts` | `src/domain/reports.ts` |
| `security.test.ts` | `tests/security/security.test.ts` |
| `server.ts` | `src/server.ts` |
| `simulation.ts` | `src/modules/colecoes/simulation.ts` |
| `test.ts` | `tests/unit/test.ts` |
| `theme.ts` | `src/modules/configuracoes/theme.ts` |
| `tsconfig.json` | `tsconfig.json` |
| `updates.ts` | `src/services/updates.ts` |
| Novo | [docs/desenvolvimento/ESTRUTURA.md](ESTRUTURA.md) |
| Novo | `src/components/AccountFields.tsx` |
| Novo | `src/components/Summary.tsx` |
| Novo | `src/config/artifacts.ts` |
| Novo | `src/config/storage.ts` |
| Novo | `src/modules/configuracoes/LocalSettings.tsx` |
| Novo | `src/modules/configuracoes/Updates.tsx` |
| Novo | `src/services/preferences.ts` |
| Novo | `src/utils/files.ts` |
| Novo | `src/utils/labels.ts` |
| Novo | `tests/security/packages.ts` |

[Voltar ao índice dos manuais](../README.md)
