# Backup, restauração e migração

## Onde ficam os dados
- Linux: `$XDG_DATA_HOME/gestao-impressao-3d` ou, por padrão, `~/.local/share/gestao-impressao-3d`.
- Windows: `%LOCALAPPDATA%\gestao-impressao-3d`.
- Banco: `gestao.db`. A base contém contas, dados operacionais, regras, configurações de empresa, fotos, comprovantes, STL e 3MF. O histórico de backup, a pasta, o agendamento e a chave de criptografia são locais. Não substitua a chave da máquina ao importar.
- Arquivos gerados para abertura no Bambu Studio podem ficar na pasta de cache do usuário.

## Cópias protegidas
1. Entre como administrador e abra **Configurações → Backup e restauração**. A tela mostra os caminhos ativos.
2. Informe a senha atual e clique em **Mostrar chave de backup**. Guarde a chave de 64 caracteres em um gerenciador de senhas ou outro local protegido, separado da cópia. Ela é diferente do código pessoal de recuperação. Sem essa chave, outro computador não consegue abrir um arquivo protegido.
3. Escolha uma pasta gravável no aplicativo desktop. O padrão é Backups dentro do diretório de dados. Clique em **Criar backup**. O arquivo .g3backup contém uma cópia SQLite verificada, protegida por AES-256-GCM. Mantenha também uma cópia externa. Confira o histórico de até 100 operações. Cópias antigas não são apagadas automaticamente.
4. Para ativar ou desativar a rotina diária, selecione uma hora local de 0 a 23 e salve. O padrão é 20h. A verificação ocorre após iniciar e a cada minuto enquanto o programa está aberto. Se já existe uma cópia automática com mais de 24 h, a rotina tenta atualizar no próximo uso. A primeira cópia automática depende da hora configurada. Faça uma cópia manual antes de fechar se necessário.
5. **Exportar banco** gera uma cópia SQLite e **Exportar anexos** gera um ZIP dos modelos, fotos, comprovantes e imagens da empresa. Ambos exigem a senha atual. **Essas duas exportações são abertas, sem criptografia**. Guarde-as em armazenamento protegido. O ZIP isolado não restaura o sistema.

A chave local é gerada por instalação e permanece no arquivo gestao.db.key, acessível ao usuário do sistema operacional. O SQLite em uso e as cópias pré-migração não são criptografados pelo aplicativo. Use conta individual, permissões privadas e criptografia do disco. Se o computador e a chave forem perdidos juntos, a senha de login não permite decifrar os backups.

## Restauração
Use somente arquivos próprios e confiáveis. Para restaurar uma instalação já configurada, abra **Backup e restauração → Restaurar backup completo**, informe a senha atual e, se necessário, a chave de origem. Escolha o arquivo .g3backup ou .db. O programa verifica compatibilidade, contas, registros e vínculos dos modelos. Ele cria uma cópia protegida de segurança do estado anterior e substitui o conteúdo dentro de uma transação. Se a cópia de segurança falhar, a substituição não deve prosseguir. A restauração substitui os registros, não faz mesclagem. Entre com as credenciais do arquivo restaurado. Confira as quantidades, fotografias, regras e modelos.

## Migração de uma versão anterior
1. Pare de cadastrar movimentos no sistema antigo. Faça o último backup e confirme que ele contém as operações mais recentes. Não abra o arquivo de banco ativo de outra aplicação como arquivo de migração.
2. Abra a nova versão em um perfil ainda vazio. Na primeira etapa, expanda **Migrar instalação ou restaurar backup**. Para uma cópia .db anterior deixe a chave vazia. Clique em **Escolher arquivo e restaurar**.
3. Selecione a cópia. O assistente deve ir para a tela de login. O primeiro acesso com a senha anterior atualiza a proteção da senha para Argon2id. Gere um novo código pessoal em **Meu acesso**. A migração não inscreve o computador em qualquer serviço externo.
4. Compare produtos, anexos, coleções, saldos e históricos. Gere um backup na nova instalação e guarde a nova chave. Mantenha a origem até validar o resultado. Não continue lançando dados nas duas versões, pois são independentes.

A cópia protegida completa é recomendada para transferência. A importação consome memória proporcional ao banco, especialmente com muitos arquivos grandes. Verifique o espaço livre antes de iniciar.

## Utilitário de manutenção

Execute na raiz do projeto com o aplicativo fechado. O utilitário usa a mesma resolução de perfil do servidor. Para operações técnicas, informe explicitamente a variável DB com o caminho absoluto da origem no backup ou do destino na restauração. O destino precisa ser novo.

```bash
DB=/caminho/privado/origem.db node scripts/backup.ts backup /caminho/privado/copia.db
DB=/caminho/privado/novo.db node scripts/backup.ts restore /caminho/privado/copia.db
```

A cópia SQLite é aberta. Prefira a cópia protegida pela interface para transferência.

[Voltar ao índice dos manuais](../README.md)
