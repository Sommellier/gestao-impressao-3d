# Atualização
1. Crie uma cópia protegida, confira a chave e faça uma restauração de teste em outra conta do sistema operacional.
2. Feche o aplicativo, instale o pacote mais novo ou substitua o AppImage. Use o mesmo usuário do sistema. As versões DEB e AppImage desse usuário acessam a mesma base para facilitar atualizações. Computadores e usuários de sistema diferentes têm perfis separados.
3. A versão nova abre o banco no diretório de dados. Antes de atualizar um esquema existente, o sistema cria uma cópia SQLite privada ao lado do banco e valida sua integridade. Os scripts SQL são aplicados em ordem. Um aplicativo mais antigo recusa um esquema mais recente.
4. Confira a versão, o login e os totais. Se precisar voltar, preserve a versão nova em outra pasta e recupere o banco compatível com a versão anterior. Não substitua um banco em uso.

Os arquivos de instalação não armazenam o catálogo. Não apague o diretório de dados para desinstalar ou atualizar.

### Consulta opcional
No login ou em **Configurações → Sobre o programa**, expanda **Atualizações e novidades**. A preferência de consulta ao abrir o login é local ao perfil do computador e começa desligada. Na compilação oficial, a consulta usa a release estável mais recente de um repositório público. Se o repositório ainda não estiver configurado, continue usando o sistema local.

Para uma versão nova, entre como administrador, consulte as novidades em Sobre e confirme **Atualizar aplicativo**. O programa baixa e valida o instalador, cria uma cópia de segurança e informa a pasta. Feche o aplicativo, abra o arquivo conforme as instruções da plataforma e reinicie manualmente. Em Linux portátil, dê permissão de execução à nova AppImage e mantenha a antiga até conferir os dados. O mecanismo não executa scripts recebidos. Em caso de falha de verificação interrompa a instalação. Se uma atualização falhar depois da troca, volte aos binários anteriores e restaure uma cópia compatível conforme o [guia de backup](BACKUP.md).

### Sem versão disponível

Se o GitHub ainda não tiver uma versão estável pública, continue usando a instalação atual. Uma falha de conexão também não impede o uso local. Não instale anexos de execuções de teste. Para atualizar manualmente, siga o [guia de instalação](INSTALACAO.md) depois de criar o backup. A versão para navegador usada no desenvolvimento não tem o atualizador desktop.

[Voltar ao índice dos manuais](../README.md)
