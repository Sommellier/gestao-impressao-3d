export const title = (x: any) =>
  x?.SKU
    ? x.Nome + " · " + x.SKU
    : x?.Código
      ? x.Código + " · " + x.Material + " " + x.Cor
      : x?.Nome || x?.Modelo || "#" + x?.id;
const labels: any = {
  SKU: "SKU",
  PrevistoMaterial: "Material previsto",
  CustoMaterial: "Material real",
  id: "Nº",
  Variação: "Produto base",
  Taxas: "Taxas adicionais (R$)",
  Frete: "Frete pago pela loja",
  OutrosCustos: "Outros custos da ordem",
  Estimativa: "Horas previstas",
  Consumo: "Consumo útil (g)",
  Percentual: "Percentual (%)",
  A_partir_de: "Desconto a partir de (un.)",
  Hexadecimal: "Código da cor",
  Preços: "Preços por canal",
  Marca: "Marca do filamento",
  Original: "Peso original",
  Quantidade: "Quantidade",
  pos: "Pós-processamento (h)",
  kg: "Preço por kg",
  minima: "Margem mínima (%)",
  premium: "Margem premium (%)",
  falha: "Falha (%)",
  maquina: "Impressora (R$)",
  markup: "Markup (%)",
  taxa: "Canal (%)",
  imposto: "Imposto (%)",
  desconto: "Desconto (%)",
  horaTrabalho: "Mão de obra (R$/h)",
  reserva: "Manutenção",
  unidades: "Equilíbrio (un.)",
  totalComTaxas: "Custo com taxas",
  Venda: "Preço de venda",
};
export const label = (k: string) =>
  labels[k] ||
  k[0].toUpperCase() +
    k
      .slice(1)
      .replace(/([A-Z])/g, " $1")
      .replaceAll("_", " ");
