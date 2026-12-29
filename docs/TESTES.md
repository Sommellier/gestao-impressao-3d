# Verificação

Use uma cópia limpa, Linux x64, Node 24.24, npm e ambiente gráfico ou xvfb. Nunca use o perfil de produção. O E2E inicia a API em loopback na porta 39344. Testes com SQLite usam pastas temporárias.

```bash
npm ci
npm audit --audit-level=high
gitleaks detect --redact --log-opts=--all
npm run check
npm run test:integration
```

O comando `check` executa a tipagem, o lint, os testes unitários, a segurança, a compilação web e o Playwright. O comando de integração cria um perfil sintético e verifica o SQLite sem exigir instaladores. Para testar os pacotes, use o mesmo ambiente Linux e um diretório de compilação limpo.

Após a montagem descrita em PUBLICACAO.md, em dist contendo uma só versão, rode na raiz do projeto

```bash
bash desktop/inspect.sh
node scripts/release/check-signature.mjs
db=$(node tests/fixtures/fixture.ts)
node tests/integration/verify.ts "$db"
dpkg-deb -x dist/*.deb .build/validacao
node tests/e2e/smoke.ts .build/validacao/opt/gestao3d/gestao3d
APPIMAGE_EXTRACT_AND_RUN=1 node tests/e2e/smoke.ts dist/*.AppImage
node tests/e2e/import-test.ts "$db" .build/validacao/opt/gestao3d/gestao3d
```

O fixture cria uma base anterior vazia com administrador descartável. O teste de atualização usa uma chave temporária, dados sintéticos e transporte local. Verifique separadamente a instalação Windows, a atualização real entre releases, a perda de conectividade, espaço insuficiente, recuperação de instalação interrompida, preservação dos dados e funcionamento do Bambu Studio em equipamento autorizado. Consulte RELATORIO.md para distinguir execução de planejamento.
