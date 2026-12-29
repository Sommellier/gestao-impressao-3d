# Distribuição com aprovação

1. Use somente o repositório saneado, com histórico novo. Obtenha autorização do proprietário para o destino, a visibilidade e a primeira release. Não envie o histórico de trabalho privado. Crie o repositório vazio e privado. Habilite o canal de segurança, proteja main e tags v*, exija revisão e verificações e limite escrita aos mantenedores. Adicione o remoto somente depois de confirmar o endereço.
2. Em Settings → Environments crie **distribuicao**, permita apenas main, exija revisor independente e desabilite autoaprovação. Sem essas regras não execute o fluxo manual. Guarde o PEM Ed25519 exclusivamente no segredo RELEASE_KEY desse ambiente, com cópia offline protegida. Verifique a correspondência com release.pub. Proteja alterações de workflows, scripts de build, chave pública e assinatura por revisão obrigatória.
3. Para build local use Linux x64 com Node 24.24, npm, Python 3, apt, curl, unzip, dpkg-deb, squashfs-tools, desktop-file-utils e 7z. Em pasta limpa, execute os comandos abaixo substituindo o identificador pelo repositório aprovado. O processo de preparo baixa ferramentas e confere os hashes do Electron e do runtime AppImage. Se a verificação falhar, interrompa e revise a origem.

```bash
export RELEASE_REPOSITORY=organizacao/projeto
export TOOLS="$(mktemp -d)"
npm ci
npm run build
bash desktop/prepare.sh
bash desktop/package.sh
bash desktop/inspect.sh
node scripts/release/sign.mjs /caminho/privado/release.pem
node scripts/release/check-signature.mjs
```

4. A compilação para distribuição precisa do identificador oficial. Sem ele a consulta fica indisponível. A API utilizada exige releases públicas, sem token de cliente. A chave pública de verificação e o identificador do repositório ficam nos pacotes. Divulgue a impressão digital da chave também por canal independente.
5. Siga TESTES.md, confira CHANGELOG.md, incremente a versão e revise a alteração de dependências. Push e pull request executam verificações sem publicar. Para liberar, execute manualmente **Verificar e distribuir** em main, informando v seguido da versão exata. O fluxo constrói, verifica e testa, incluindo etapa Windows. Aprove o ambiente somente após revisar commit, alterações, testes e riscos. O trabalho final confere o número, assina o manifesto dos três pacotes e publica via GitHub CLI. Confira a tag e todos os anexos. Não sobrescreva uma versão já publicada.
6. Em incidente, interrompa novas aprovações, retire a release afetada, comunique os usuários e prepare versão de correção numericamente superior. A consulta rejeita downgrade. Não dispense a revisão manual de riscos que os scanners automáticos não cobrem.
