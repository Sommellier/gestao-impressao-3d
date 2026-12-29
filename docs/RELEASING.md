# Publicar uma versão

## Preparação pelo mantenedor

1. Use uma branch revisada e `npm version patch --no-git-tag-version` para correções. Use minor para novas funções compatíveis e major para incompatibilidades. Atualize as notas e a data em src/config/program.ts e a seção correspondente em CHANGELOG.md. O número vem de package.json.
2. Teste em perfil limpo e sobre uma cópia sintética anterior. Siga [TESTING.md](TESTING.md). Proteja main, os arquivos de workflow e as tags de versão. Exija revisão de mudanças em código que recebe credenciais.
3. Em Settings → Environments, crie **distribuicao** com acesso apenas à main, revisor obrigatório independente e bloqueio de autoaprovação. Se a conta não oferecer esses controles, mantenha desativada a publicação. Guarde a chave Ed25519 somente no segredo RELEASE_KEY desse ambiente e em armazenamento offline protegido. Nunca imprima o PEM. O aplicativo usa release.pub. Divulgue a impressão digital da chave por um canal independente.
4. Reveja as permissões do repositório e habilite a comunicação privada de vulnerabilidades. Verifique a autorização do titular, as licenças de terceiros e as fontes correspondentes antes de tornar o código ou os binários públicos.

## Montagem local sem publicar

Use Linux x64 com Node 24.24, npm, Python 3, apt, curl, unzip, dpkg-deb, squashfs-tools, desktop-file-utils e 7z. Em um clone limpo, rode na raiz do projeto.

```bash
export RELEASE_REPOSITORY=Sommellier/gestao-impressao-3d
export TOOLS="$(mktemp -d)"
npm ci
npm run build
npm run desktop:prepare
npm run desktop
npm run desktop:inspect
```

A preparação baixa as ferramentas e valida os hashes fixados para Electron e AppImage. Se os arquivos de origem mudarem, interrompa e revise. Não ignore falhas de integridade. Examine as licenças das versões que entram no pacote. Para conferir uma assinatura local, o responsável pela chave pode executar `node scripts/release/sign.mjs /caminho/privado/release.pem` e `npm run release:verify`. Não compartilhe a chave privada.

## Aprovação e publicação

Push e pull request não criam releases. O Dependabot é verificado no pull request. Em **Actions → Publicação aprovada → Run workflow**, selecione main e informe a tag exata, por exemplo `v2.1.1`. Os workflows de testes e instaladores rodam novamente sem a chave. Confira os resultados, o commit e o histórico antes de aprovar o ambiente. Falhas de auditoria alta ou crítica, testes, versão ou assinatura impedem o envio normal.

A etapa aprovada valida o número e a entrada no histórico, assina o manifesto e confere os hashes dos três arquivos. O GitHub CLI cria um rascunho com anexos e o publica como estável na mesma execução. Não inicie o workflow para testar o processo de publicação. A consulta anônima do aplicativo requer uma release pública.

## Checklist

- [ ] O titular aprovou visibilidade e distribuição.
- [ ] Perfil novo vazio, migração, recuperação, backup e inicialização testados.
- [ ] Auditorias de dependências, histórico, imagens, logs e anexos revisadas.
- [ ] Windows, DEB e AppImage conferidos e limitações registradas.
- [ ] Licenças, avisos, fontes correspondentes e build das bibliotecas nativas revisados.
- [ ] Ambiente protegido, chave correspondente e aprovador configurados.
- [ ] Histórico e notas da versão revisados na main.
- [ ] Após publicação, baixar os anexos, validar assinatura e testar a consulta a partir da versão anterior.

Se um pacote falhar, suspenda aprovações, retire a versão afetada e comunique o problema. Publique uma correção com número superior. Para recuperação local, mantenha os binários e o banco compatíveis até conferir os dados.
