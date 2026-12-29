# Verificação

Use uma cópia limpa, Linux x64, Node 24.24, npm e ambiente gráfico ou xvfb. Nunca use o perfil de produção. O E2E inicia a API em loopback na porta 39344. Testes com SQLite usam pastas temporárias.

```bash
npm ci
npm audit --audit-level=high
npx tsc
npx eslint .
gitleaks detect --redact --log-opts=--all
npm run build
npm test
node security.test.ts
npm run e2e
```

Após a montagem descrita em PUBLICACAO.md, em dist contendo uma só versão, rode na raiz do projeto

```bash
bash desktop/inspect.sh
node desktop/check-signature.mjs
db=$(node desktop/fixture.ts)
node desktop/verify.ts "$db"
dpkg-deb -x dist/*.deb .build/validacao
node desktop/smoke.ts .build/validacao/opt/gestao3d/gestao3d
APPIMAGE_EXTRACT_AND_RUN=1 node desktop/smoke.ts dist/*.AppImage
node desktop/import-test.ts "$db" .build/validacao/opt/gestao3d/gestao3d
```

O fixture cria uma base anterior vazia com administrador descartável. O teste de atualização usa uma chave temporária, dados sintéticos e transporte local. Verifique separadamente a instalação Windows, a atualização real entre releases, a perda de conectividade, espaço insuficiente, recuperação de instalação interrompida, preservação dos dados e funcionamento do Bambu Studio em equipamento autorizado. Consulte RELATORIO.md para distinguir execução de planejamento.
