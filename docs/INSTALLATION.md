# Sistema de Gestão de Impressão 3D · 2.1.1
29/12/2026 • Distribuição local para computadores Intel e AMD de 64 bits.

## O que baixar
Escolha somente um arquivo para o seu sistema. Todos incluem o aplicativo, Electron, Node e SQLite. Não é necessário instalar ferramentas de desenvolvimento ou abrir uma conta na internet. A consulta ao GitHub é opcional. Não há sincronização de registros. Não distribua bancos de dados ou pastas de backups junto com o instalador.

| Plataforma | Arquivo |
|---|---|
| Zorin OS 18.2, pacote Debian | Gestao3D-2.1.1-Linux-amd64.deb |
| Linux, execução portátil | Gestao3D-2.1.1-Linux-x86_64.AppImage |
| Alvo Windows 10/11 x64, instalação por usuário | Gestao3D-2.1.1-Windows-x64.exe |

Antes de instalar, confira o SHA-256 publicado na mesma entrega. Confira a assinatura do manifesto conforme a seção Conferência do download. Os executáveis não têm assinatura nativa do sistema operacional. Use somente cópias de procedência conhecida. A verificação de hash detecta alterações, mas depende de uma lista de hashes confiável.

## Windows
1. Confira o arquivo no PowerShell com `Get-FileHash .\Gestao3D-2.1.1-Windows-x64.exe -Algorithm SHA256`.
2. Feche versões em execução. Abra o EXE e siga o instalador. Se o Windows bloquear a instalação, verifique a origem com o responsável pelo programa e as regras de segurança da máquina.
3. O instalador grava os binários em `%LOCALAPPDATA%\Programs\Gestao3D` e cria atalhos na área de trabalho e no menu Iniciar. Para remover o programa, use Aplicativos instalados. O desinstalador foi projetado para deixar os dados do usuário intactos.
4. A integração de impressão procura Bambu Studio em `%ProgramFiles%\Bambu Studio\bambu-studio.exe`. Se necessário, baixe o modelo pelo produto e abra-o manualmente.

O alvo é Windows x64. A verificação automática de instalação não substitui o teste manual da interface em cada versão do Windows. Consulte o resultado do workflow Instaladores antes de usar.

## Linux x64
O DEB é a primeira opção para instalação permanente. Abra o pacote pelo instalador de software da distribuição. Alternativamente, na pasta de downloads use:

```bash
sudo apt install ./Gestao3D-2.1.1-Linux-amd64.deb
```

Procure o nome do aplicativo no menu. As dependências do ambiente gráfico normalmente já existem no desktop. Uma máquina sem essas bibliotecas pode precisar dos repositórios do sistema para a instalação. Para remover os binários, use o gerenciador de software ou `sudo apt remove gestao-impressao-3d`.

Para usar a versão portátil, permita a execução do AppImage nas propriedades do arquivo, depois abra-o. Se o ambiente impedir a montagem FUSE, use o modo de extração:

```bash
chmod +x Gestao3D-2.1.1-Linux-x86_64.AppImage
APPIMAGE_EXTRACT_AND_RUN=1 ./Gestao3D-2.1.1-Linux-x86_64.AppImage
```

O Bambu Studio é opcional e separado. A integração no Linux usa o Flatpak com.bambulab.BambuStudio. Revise o fatiamento e confirme a impressão manualmente.

## Primeiro uso e acesso
- Para importar uma empresa existente, **não crie outra conta**. No primeiro passo, abra **Migrar instalação ou restaurar backup** e siga [Backup e migração](BACKUP.md).
- Para começar do zero, informe o nome completo e um usuário de 3 a 50 caracteres sem espaços nem acentos. A senha deve ter de 12 a 128 caracteres. Confirme-a.
- Preencha a empresa ou mantenha os campos opcionais para depois. Escolha a aparência e as configurações de operação. Os valores de custo de uma instalação nova começam zerados. A vida útil inicial de um ano é uma referência técnica do simulador e deve ser revisada antes de publicar preços.
- Clique em **Criar conta local**. Guarde o código de recuperação antes de continuar. O primeiro usuário será administrador.
- No menu **Usuários**, o administrador pode cadastrar outras pessoas com nome, login, perfil, senha e confirmação. Cada usuário deve gerar seu código em **Configurações → Meu acesso**. O perfil Operador registra operações e o perfil Consulta pode consultar e exportar informações de negócio. Restrinja o computador a pessoas autorizadas.
- A recuperação usa o nome de usuário e o código pessoal. Depois da troca de senha, guarde o novo código. Não há senha universal. Sem senha e sem código, a recuperação depende de uma cópia anterior para a qual se conheça o acesso.
- **Empresa e operação** permite informar CNPJ e contato, alterar a moeda de apresentação e a unidade exibida em listagens. A troca de moeda não converte valores. Os cadastros de peso continuam em gramas. Ajuste a impressora e os demais parâmetros nos módulos Impressoras e Precificação.
- A identidade do programa é fixa nesta versão. A marca do seu negócio fica no ambiente administrativo em **Aparência e identidade visual**. Versão e alterações ficam em **Sobre o programa**.

## Atualização
1. Crie uma cópia protegida, confira a chave e faça uma restauração de teste em outra conta do sistema operacional.
2. Feche o aplicativo, instale o pacote mais novo ou substitua o AppImage. Use o mesmo usuário do sistema. As versões DEB e AppImage desse usuário acessam a mesma base para facilitar atualizações. Computadores e usuários de sistema diferentes têm perfis separados.
3. A versão nova abre o banco no diretório de dados. Antes de atualizar um esquema existente, o sistema cria uma cópia SQLite privada ao lado do banco e valida sua integridade. Os scripts SQL são aplicados em ordem. Um aplicativo mais antigo recusa um esquema mais recente.
4. Confira a versão, o login e os totais. Se precisar voltar, preserve a versão nova em outra pasta e recupere o banco compatível com a versão anterior. Não substitua um banco em uso.

Os arquivos de instalação não armazenam o catálogo. Não apague o diretório de dados para desinstalar ou atualizar.

### Consulta opcional
No login ou em **Configurações → Sobre o programa**, expanda **Atualizações e novidades**. A preferência de consulta ao abrir o login é local ao perfil do computador e começa desligada. Na compilação oficial, a consulta usa a release estável mais recente de um repositório público. Se o repositório ainda não estiver configurado, continue usando o sistema local.

Para uma versão nova, entre como administrador, consulte as novidades em Sobre e confirme **Atualizar aplicativo**. O programa baixa e valida o instalador, cria uma cópia de segurança e informa a pasta. Feche o aplicativo, abra o arquivo conforme as instruções da plataforma e reinicie manualmente. Em Linux portátil, dê permissão de execução à nova AppImage e mantenha a antiga até conferir os dados. O mecanismo não executa scripts recebidos. Em caso de falha de verificação interrompa a instalação. Se uma atualização falhar depois da troca, volte aos binários anteriores e restaure uma cópia compatível conforme BACKUP.md.

## Conferência do download

A assinatura cobre release.json e os três arquivos identificados no manifesto por SHA-256. Obtenha release.pub de fonte confiável e compare sua impressão digital com a divulgada pelo mantenedor por outro canal. Baixe também release.json e release.sig. Com OpenSSL 3, na pasta dos downloads, execute

```bash
openssl pkeyutl -verify -pubin -inkey release.pub -rawin -in release.json -sigfile release.sig
sha256sum Gestao3D-*.deb
```

Troque a extensão no último comando para conferir o AppImage. No Windows use o Get-FileHash descrito acima. Compare o hash com o do seu arquivo dentro do manifesto assinado. Se a assinatura ou o hash não conferir, não instale. Os executáveis não têm assinatura Authenticode.
