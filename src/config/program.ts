import pkg from "../../package.json" with { type: "json" };
export const program = {
  name: "Sistema de Gestão de Impressão 3D",
  version: pkg.version,
  date: "31/12/2026",
  id: "gestao-impressao-3d",
  changes: [
    "2.3.0 • Atualização pelo aplicativo, backup verificado, reinício e recuperação automática.",
    "2.2.0 • Filamentos por tipo, produção multicolorida, custo automático, simulador de margem e tabelas paginadas.",
    "2.1.1 • Consulta sem versão publicada, verificação de pacotes e guias de instalação.",
    "2.1.0 • Consulta de versões e download com assinatura verificada.",
    "2.0.0 • Instalação local, assistente, recuperação e backups protegidos.",
    "1.1.0 • Personalização da empresa.",
    "1.0.0 • Produtos, estoque, coleções, produção e relatórios.",
  ],
};
export const roleNames = {
  Admin: "Administrador",
  Operação: "Operador",
  Consulta: "Consulta",
};
export const options = { contact: "", cnpj: "", currency: "BRL", unit: "g" };
export const currencies = [
  "BRL",
  "USD",
  "EUR",
  "GBP",
  "ARS",
  "PYG",
  "AOA",
  "MZN",
];
