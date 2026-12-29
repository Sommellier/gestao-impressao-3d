# Instalar o aplicativo

Abra a [versão estável mais recente](https://github.com/Sommellier/gestao-impressao-3d/releases/latest). Se aparecer uma lista vazia, ainda não há um instalador oficial disponível. Aguarde a primeira publicação. Os pacotes usados pela automação para testar a instalação são temporários.

Quando houver uma versão, expanda **Assets** e baixe apenas um instalador para seu computador. Os nomes incluem o número da versão. A distribuição é para processadores Intel e AMD de 64 bits. Não há pacote nativo para ARM. O aplicativo inclui seu próprio ambiente de execução. Não é necessário instalar Git, Node.js ou ferramentas de desenvolvimento.

| Arquivo | Quando escolher |
| --- | --- |
| **.exe** | Para instalar no Windows com atalhos na área de trabalho e no menu Iniciar. |
| **.deb** | Para instalar em Linux compatível com Debian e gerenciar o programa pelo sistema. |
| **.AppImage** | Para abrir um arquivo executável no Linux sem instalar o pacote no sistema. |
| **Fontes-nativas.tar** | Fontes, patches, licenças e instruções para reconstruir as bibliotecas. Não é necessário para instalar. |
| **Source code** em ZIP ou tar.gz | Para quem quer ler ou compilar o projeto. Não abre o aplicativo. |
| **SHA256SUMS** | Lista de hashes para conferir os downloads daquela versão. |
| **release.json**, **release.sig** e **release.pub** | Manifesto com versão, tamanhos e hashes, assinatura digital e chave pública. Não são instaladores. |

## Requisitos e testes

É necessário um ambiente gráfico, permissão para gravar na pasta pessoal e espaço livre para o programa, dados e backups. O espaço usado depende principalmente das fotos e dos arquivos 3D. Não foi medido um mínimo de memória.

- **Windows**. O alvo é Windows 10 ou 11 x64. O ensaio automatizado anterior usou Windows Server 2025. Isso não equivale à homologação de cada versão de desktop.
- **Linux**. Foram testados o DEB extraído e o AppImage em modo de extração no Zorin OS 18.2 e em Ubuntu 24.04 com tela virtual. O DEB declara glibc 2.34 ou posterior e bibliotecas gráficas como GTK 3. A instalação das dependências pode precisar de internet.

Confira os resultados de cada versão em [Instaladores](https://github.com/Sommellier/gestao-impressao-3d/actions/workflows/ci.yml).

## Windows

Abra o EXE e siga o assistente. Ele instala o programa para a conta atual em `%LOCALAPPDATA%\Programs\Gestao3D`. O Windows pode informar que o editor é desconhecido porque o EXE não tem assinatura Authenticode. Confira a origem e a assinatura do manifesto. Se o sistema bloquear a execução ou se houver dúvida, interrompa e consulte o administrador. Não desligue o SmartScreen nem o antivírus.

Para desinstalar, procure o programa em **Configurações → Aplicativos**. Faça um backup antes de remover.

## Linux com DEB

Dê dois cliques no DEB e abra com o instalador de software. Confira o pacote e confirme a instalação. O sistema poderá pedir a senha de administrador. Se preferir o terminal, abra uma pasta que contenha somente o DEB da versão escolhida e execute

```bash
sudo apt install ./Gestao3D-*-Linux-amd64.deb
```

Abra pelo menu de aplicativos. Se o gerenciador indicar que uma dependência não está disponível, interrompa a instalação. Não force a instalação de pacotes incompatíveis. Para remover, use o gerenciador de software.

## Linux com AppImage

Mova o AppImage para uma pasta onde pretende mantê-lo. Em **Propriedades → Permissões**, permita a execução depois de verificar o arquivo. Abra com dois cliques, sem usar sudo. Se a montagem FUSE falhar, use o modo de extração em uma pasta com uma única versão.

```bash
APPIMAGE_EXTRACT_AND_RUN=1 ./Gestao3D-*-Linux-x86_64.AppImage
```

O AppImage é portátil, mas os dados continuam na pasta pessoal. Não desabilite o sandbox para abrir o aplicativo.

## Conferir um download

No Windows, no PowerShell, use `Get-FileHash .\Gestao3D-*-Windows-x64.exe -Algorithm SHA256`. No Linux, use `sha256sum Gestao3D-*-Linux-*`. Compare com o valor do arquivo correspondente em SHA256SUMS. Um hash sozinho não confirma a identidade do editor.

Para verificar a assinatura, obtenha a chave pública de uma fonte confiável e confira a impressão digital com o mantenedor por um canal independente. Na pasta com os arquivos da versão, use OpenSSL 3.

```bash
openssl pkeyutl -verify -pubin -inkey release.pub -rawin -in release.json -sigfile release.sig
```

Compare o hash do instalador com o valor em release.json depois de validar a assinatura. Se não coincidir, não execute o arquivo.

[Primeiro acesso](PRIMEIRO_ACESSO.md) · [Atualizar uma instalação existente](ATUALIZACAO.md) · [Índice](../README.md)
