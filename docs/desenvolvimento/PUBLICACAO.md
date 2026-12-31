# Publicação de versões

Uma execução verde de **Instaladores** confirma que o pacote passou pelos ensaios previstos. O arquivo temporário chamado `pacotes` é usado pelo runner Windows e pelo fluxo de entrega. Só o workflow manual [Publicação aprovada](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/release.yml) publica uma versão estável.

## Antes de iniciar

- [ ] Use uma versão superior a 2.1.1 para publicar a [Licença Sommellier](../../LICENSE). Confira a licença nos instaladores, o aviso da distribuição anterior e os avisos das dependências. Preserve as tags e os pacotes já publicados.
- [ ] Prepare a versão semântica em uma branch. Use `npm version patch --no-git-tag-version` para correções, minor para recursos compatíveis ou major para incompatibilidades.
- [ ] Escreva a entrada da versão em [CHANGELOG.md](../../CHANGELOG.md) e atualize as notas em src/config/program.ts. Não crie a tag antecipadamente.
- [ ] Execute [os testes](TESTES.md), incluindo migração, instalação limpa e restauração. Revise a privacidade das telas, pacotes e logs. Corrija alertas altos e críticos.
- [ ] Confira os [avisos de terceiros](../seguranca/TERCEIROS.md), as fontes correspondentes dos componentes LGPL e as instruções de reconstrução. Não aprove a distribuição se houver pendências.
- [ ] Envie um pull request. A main exige Testes e seguranca e Pacotes Linux do GitHub Actions, branch atualizada e conversas resolvidas. O teste de cobertura impõe 70% no escopo documentado. A main não admite exclusão ou push forçado. As tags v* permitem criação, mas não alteração nem exclusão.
- [ ] Confira a aprovação obrigatória de Sommellier no ambiente distribuicao, limitado à main e sem bypass administrativo. A chave RELEASE_KEY só deve existir nesse ambiente. Confira a correspondência com release.pub e comunique a impressão digital por canal independente.

## Montagem local

Em Linux x64, instale Node 24.24, npm, Python 3, apt, curl, unzip, dpkg-deb, squashfs-tools, desktop-file-utils e 7z. Use um clone limpo.

```bash
export RELEASE_REPOSITORY=Sommellier/gestao-impressao-3d
export TOOLS="$(mktemp -d)"
npm ci
npm run build
npm run desktop:prepare
npm run desktop
npm run desktop:inspect
```

Não ignore divergências dos hashes de Electron ou AppImage. Somente o responsável pela chave executa a assinatura local com `node scripts/release/sign.mjs /caminho/privado/release.pem`. Confira a mesma montagem com `npm run release:verify`. O manifesto de uma montagem não deve autenticar outra.

## Autorizar e conferir

Antes do PR, prepare Fontes-nativas.tar com fontes e patches das versões distribuídas, origens.tsv, licenças, instruções e hashes internos. Registre o hash com `sha256sum Fontes-nativas.tar > scripts/release/fontes.sha256`. Após integrar, crie um rascunho com apenas esse arquivo usando `gh release create "$TAG" Fontes-nativas.tar --draft --target "$(git rev-parse origin/main)" --title "$TAG" --notes "Preparação"`. Defina TAG com o prefixo v. Não publique pela interface. A automação valida o hash, anexa os binários e verifica o conjunto antes de tornar o rascunho público.

1. Sommellier ou outra pessoa com permissão de escrita inicia **Actions → Publicação aprovada → Run workflow** na main. Digite v seguido da versão de package.json e confirme a conferência das licenças somente após concluir a revisão.
2. Os workflows de testes e pacotes são executados novamente. O Windows verifica o hash, instala, abre e desinstala. O revisor confere o commit, os resultados e o conteúdo antes de aprovar o ambiente. Sommellier pode aprovar a própria execução após conferir os resultados.
3. O job aprovado valida a versão, hashes e assinatura. Ele usa apenas a entrada daquela versão no histórico, envia os anexos e confere o rascunho preparado. Em seguida publica a versão estável na mesma execução.
4. Confira a [página estável](https://github.com/Sommellier/gestao-impressao-3d/releases/latest). O fluxo testa os links públicos e a API sem autenticação após publicar. Verifique também a consulta, o download, o backup, a instalação e o reinício em uma versão anterior com dados descartáveis.
5. Se o ensaio posterior falhar, investigue imediatamente. A falha não remove automaticamente a publicação. Suspenda a distribuição afetada, preserve evidências e prepare uma correção com versão superior. Não reaproveite uma tag protegida.

O README usa o endereço permanente da versão estável. O comando `npm run docs:check` confere links, imagens, histórico e instruções sem fixar um número de versão no guia de download.

[Voltar ao índice dos manuais](../README.md)

## Compatibilidade do atualizador integrado

A partir da série 2.3, mantenha o identificador do aplicativo, a chave pública e o valor de `RELEASE_REPOSITORY` igual a `Sommellier/gestao-impressao-3d`. Atualize versão, data, primeira entrada de novidades e changelog. O fluxo existente assina `release.json`, com os tamanhos e SHA-256 dos três artefatos, e publica também `release.sig`. A consulta usa a última release estável pública. Tags isoladas, rascunhos e pré-lançamentos não instalam.

Preserve os caminhos de arquivos conferidos por `src/services/installer.ts` e a compatibilidade do diário de ativação com o lançador original. A instalação em teste deve migrar apenas o banco de trabalho e chegar ao login antes da confirmação. Uma rotação de chave ou mudança no lançador exige um plano de transição. Valide também a passagem entre duas releases reais em perfis descartáveis antes da distribuição geral.
