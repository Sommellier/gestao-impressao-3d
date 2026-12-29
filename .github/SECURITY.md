# Segurança

A linha atual é 2.x. Atualize após conferir a origem e a assinatura. Se suspeitar de incidente, preserve uma cópia privada e interrompa o uso do pacote afetado.

Use **Security → Report a vulnerability** quando o mantenedor habilitar o canal privado no GitHub. Na ausência dele, solicite ao proprietário um contato reservado antes de compartilhar detalhes. Não abra uma issue pública com dados de clientes, bancos, chaves ou arquivos comerciais. Informe versão, sistema, impacto e passos mínimos em perfil fictício.

O mantenedor deve confirmar o recebimento, avaliar gravidade e exposição, corrigir, repetir os testes e coordenar a divulgação. Em caso de segredo exposto, bloqueie releases, revogue e substitua o segredo. Para troca da chave de distribuição, entregue a nova chave por canal confiável independente.

## Controles e limites

Novas contas usam Argon2id com salt individual. O login de contas legadas converte o hash scrypt após verificar a senha. A recuperação exige um código pessoal de uso único. O servidor aplica permissões por perfil. A conta de consulta ainda permite visualizar dados e exportar tabelas.

Na distribuição desktop, a janela isolada acessa um serviço de loopback com credencial temporária. O programa limita uploads, reprocessa imagens, valida modelos e exige confirmação do usuário para baixar atualizações. A assinatura Ed25519 autentica o manifesto de hashes, não o instalador nativo do Windows. Para mais detalhes consulte [arquitetura](../docs/desenvolvimento/ARQUITETURA.md), [privacidade](../docs/seguranca/PRIVACIDADE.md) e [testes](../docs/desenvolvimento/TESTES.md).

As verificações de rotina incluem ESLint, TypeScript, Playwright, Gitleaks, npm audit e Dependabot. Alertas críticos ou altos devem ser resolvidos antes da distribuição. Um resultado limpo não exclui riscos na cadeia nativa, no sistema operacional ou em arquivos de terceiros.
