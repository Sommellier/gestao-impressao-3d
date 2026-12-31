# Registro histórico da avaliação defensiva · candidata 2.1.0

Revisão local em Linux x64 com referências ao [OWASP Top 10](https://owasp.org/Top10/), [ASVS](https://owasp.org/www-project-application-security-verification-standard/) e [segurança no Electron](https://www.electronjs.org/docs/latest/tutorial/security). Escopo limitado ao código do aplicativo, configuração de distribuição e perfis de teste. A análise não certifica conformidade nem ausência de vulnerabilidades.

## Resultados e evidências
| Severidade | Observação e impacto | Tratamento e reteste |
|---|---|---|
| Crítico | Nenhum alerta crítico informado nas auditorias npm executadas | Manter bloqueio de publicação |
| Alto | npm audit inicial indicou dois alertas altos na cadeia de exceljs e unzipper. O componente tinha aviso de escrita fora do destino na extração. Não foi demonstrada exploração no programa | Override de unzipper 0.12.5, auditoria limpa e regressão de planilha e exportação |
| Alto | Auditoria separada da árvore do Electron 40 indicou dois alertas altos, incluindo ferramentas de instalação. Dependências externas ao lock principal podiam ficar fora do controle de release | Electron 45.8.2, Node 24.24.0, conferência dos arquivos baixados e nova auditoria sem alertas |
| Alto | O histórico privado continha referências pessoais e parâmetros da planilha. Publicá-lo exporia informações do proprietário | Histórico inicial separado, dados sintéticos e exclusão de ativos pessoais. Gitleaks local não encontrou segredos reconhecidos nos três commits originais nem nos arquivos selecionados |
| Médio | Aviso de limites de buffer em uuid no grafo de dependências | Override 11.1.1 e auditoria sem alertas |
| Médio | Migrações anteriormente confirmadas por arquivo podiam deixar uma atualização incompleta | Uma transação, teste de erro na etapa final e conferência de reversão |
| Baixo | npm ci avisa sobre dependências descontinuadas, incluindo ESLint 9 e pacotes transitivos | Planejar revisão de compatibilidade e substituição |
| Informativo | SQLite e exportações abertas dependem das permissões do sistema | Manter conta individual, proteção de disco e cópias cifradas |

## Verificações executadas
- Instalação limpa de dependências, compilação, tipagem TypeScript e análise estática ESLint. Auditoria npm do projeto, Electron e auxiliares de build. Gitleaks com saída redigida. A detecção por padrões tem limites.
- Doze testes de negócio e quatro grupos adicionais de verificações defensivas. Login válido e inválido, conta ausente, senha curta, versões incompatíveis, falha de migração e transporte de teste. Assinatura sintética válida e inválida, conteúdo truncado, conteúdo alterado, falha de backup, indisponibilidade e downgrade. A validação de assinatura dos instaladores reais é separada.
- Playwright e chamadas locais à API com perfis temporários. Cadastro, recuperação, logout, sessão ausente, restrições de consulta, criação de administrador bloqueada após configuração, imagens, STL e 3MF, coleções, estoque, vendas, temas e restauração. Integração SQLite com base sintética anterior, duas instalações isoladas, códigos de uso único e rejeição de backup alterado.
- Extração do DEB, teste do arquivo NSIS com 7z e comparação de conteúdo dos três pacotes. Execução do DEB extraído e AppImage em modo de extração no Zorin OS. Login, backup e persistência. A primeira tentativa de importação com o novo runtime excedeu 12 segundos. O reteste com limite maior passou nas cinco tabelas.
- Revisão dos controles de isolamento de contexto, sandbox, CSP, integração Node desligada no renderizador, loopback, navegação e mensagens do processo filho. Reforço de validação da origem interna e dos tipos de mensagem. O Bambu Studio é acionado por argumentos separados e requer revisão humana.

## Riscos residuais e limites
A avaliação dinâmica foi funcional, sem varredura ofensiva. Não houve validação exaustiva de injeções, arquivos hostis, abuso de permissões, limitação de tentativas ou tráfego de rede. Semgrep, CodeQL, Trivy e ZAP não foram executados. Dependabot depende da ativação no GitHub. A auditoria npm não cobre toda a cadeia nativa. Não foram homologados Windows real, instalação interrompida, disco cheio, impressão física ou atualização pública entre releases. Teste esses cenários antes da aprovação estável. A partir da versão 2.3.0, o aplicativo extrai pacotes autenticados no perfil local e executa a nova versão em fase de validação. A assinatura Ed25519 cobre o manifesto e, por SHA-256, os pacotes. Não há Authenticode. É necessário proteger a chave privada e conferir a chave pública por canal independente.

[Voltar ao índice dos manuais](../README.md)
