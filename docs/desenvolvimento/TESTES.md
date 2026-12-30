# Testes e qualidade

Use Linux x64 com Node 24.24.0, npm, bibliotecas do Chromium e uma sessão gráfica ou Xvfb. Execute na raiz de um clone limpo. A suíte web usa 127.0.0.1 na porta 39344. Use somente dados sintéticos.

```bash
npm ci
npm audit --audit-level=high
gitleaks detect --redact --log-opts=--all
npm run format:check
npm run check
npm run test:integration
npm run coverage
```

Gitleaks é instalado separadamente. O comando check roda TypeScript, ESLint, testes de negócio e segurança, build da interface e Playwright. A integração testa migração repetida, isolamento de perfis, recuperação de senha, backup, restauração e rejeição de cópias inválidas. A cobertura usa o executor nativo do Node com piso de 70% das linhas de arquivos .ts em src carregados pelos testes unitários e de segurança. Não mede toda a interface TSX ou o Electron.

Os testes de segurança verificam controles locais com entradas sintéticas, validação de origem, versões, formato, integridade, assinatura e falha de backup. O transporte de atualização é controlado no teste. Isso não comprova uma atualização real por GitHub Releases. Consulte [avaliação anterior](../seguranca/RELATORIO_SEGURANCA.md) para contexto histórico.

## Pacotes

Após a [montagem](PUBLICACAO.md), execute em pasta dist com uma única versão. Para testar sem monitor, prefixe os comandos que abrem janelas com xvfb-run -a.

```bash
npm run desktop:inspect
db=$(node tests/fixtures/fixture.ts)
dpkg-deb -x dist/*.deb .build/validacao
node tests/e2e/smoke.ts .build/validacao/opt/gestao3d/gestao3d
APPIMAGE_EXTRACT_AND_RUN=1 node tests/e2e/smoke.ts dist/*.AppImage
node tests/e2e/import-test.ts "$db" .build/validacao/opt/gestao3d/gestao3d
```

O teste de abertura cria um perfil vazio e verifica a persistência ao reiniciar. O teste de importação seleciona uma base sintética e compara cinco tabelas. A etapa Windows testa instalação por usuário, criação de janela e banco, fechamento e desinstalação. Confira o resultado da execução específica antes de declarar compatibilidade.

Para renovar as telas da documentação, rode npm run build e npm run screenshots. Revise as oito capturas em docs/screenshots. Não use fotos ou arquivos comerciais. Os ensaios de impressão física, atualização entre versões públicas, disco cheio e interrupção do instalador exigem validação separada.

[Voltar ao índice dos manuais](../README.md)
