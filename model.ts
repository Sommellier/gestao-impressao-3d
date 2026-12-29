export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const contact = { Nome: "!", Contato: "", Observações: "" };
export const schemas: any = {
  Coleções: {
    Nome: "!",
    Descrição: "",
    Capa: "image",
    Estado: ["Ativa", "Inativa", "Arquivada"],
  },
  Produtos: {
    Nome: "!",
    SKU: "!",
    Categoria: "!",
    Preço: "$",
    Custo: "$",
    Estado: ["Ativo", "Inativo", "Sob encomenda", "Arquivado"],
    Mínimo: "#",
    Variação: "@Produtos",
    Cor: "",
    Material: "",
    Marca: "",
    Peso: "g",
    Perda: "g",
    Horas: "n",
    Dimensões: "",
    Embalagem: "$",
    Acessórios: "$",
    Licença: "@Licenças",
    Modelo: "url",
    Subcategoria: "",
    Descrição: "",
    Fotos: "image",
    Preços: "prices",
  },
  Filamentos: {
    Código: "!",
    Marca: "!",
    Cor: "!",
    Material: "!",
    Original: "g",
    Restante: "g",
    Situação: ["Fechado", "Aberto"],
    Valor: "$",
    Mínimo: "g",
    Fornecedor: "@Fornecedores",
    Aquisição: "date",
    Hexadecimal: "",
  },
  Estoque: {
    Item: "item",
    Motivo: [
      "Entrada",
      "Reserva",
      "Liberação",
      "Devolução",
      "Perda",
      "Defeito",
      "Desperdício",
      "Falha",
      "Descarte",
      "Ajuste positivo",
      "Ajuste negativo",
    ],
    Quantidade: "g",
    Observações: "",
  },
  Produção: {
    Produto: "!Produtos",
    Impressora: "!Impressoras",
    Quantidade: "#",
    Estimativa: "n",
    Materiais: "materials",
    Estado: [
      "Aguardando",
      "Em produção",
      "Pausada",
      "Concluída",
      "Parcialmente concluída",
      "Falhou",
      "Cancelada",
    ],
    Início: "date",
    Conclusão: "date",
    Horas: "n",
    Aprovadas: "#",
    Defeituosas: "#",
    OutrosCustos: "$",
  },
  Vendas: {
    Cliente: "!Clientes",
    Canal: "!Canais",
    Data: "date",
    Itens: "lines",
    Desconto: "$",
    Frete: "$",
    Taxas: "$",
    Cupom: "",
    Promoção: "",
    A_partir_de: "#",
    Percentual: "n",
    Pagamento: "!",
    Financeiro: ["Pendente", "Pago"],
    Entrega: ["Pendente", "Enviado", "Entregue"],
    Prazo: "date",
    Estado: ["Venda", "Reserva", "Cancelada", "Devolvida"],
  },
  Financeiro: {
    Descrição: "!",
    Tipo: ["Despesa", "Investimento", "Recebimento"],
    Valor: "$",
    Data: "date",
    Situação: ["Pendente", "Pago"],
    Grupo: "",
    Referência: "@Impressoras",
  },
  Licenças: {
    Nome: "!",
    Criador: "",
    Plataforma: "",
    Original: "url",
    Tipo: "!",
    Autorização: ["Não", "Sim"],
    Valor: "$",
    Aquisição: "date",
    Vencimento: "date",
    Restrições: "",
    Comprovantes: "image",
  },
  Impressoras: {
    Modelo: "!",
    Valor: "$",
    Aquisição: "date",
    HorasIniciais: "n",
    Watts: "n",
    VidaAnos: "n",
    Revisão: "date",
  },
  Manutenções: {
    Impressora: "!Impressoras",
    Tipo: ["Preventiva", "Corretiva", "Troca"],
    Data: "date",
    Descrição: "!",
    Valor: "$",
  },
  Clientes: contact,
  Fornecedores: contact,
  Canais: { Nome: "!", Percentual: "n" },
  Alertas: {
    Tipo: [
      "Estoque",
      "Filamento",
      "Licença",
      "Prazo",
      "Falha",
      "Margem",
      "Sem vendas",
      "Manutenção",
      "Pendência",
    ],
    Ativo: ["Sim", "Não"],
    Limite: "n",
  },
  Usuários: {
    Nome: "!",
    Login: "!",
    Perfil: ["Consulta", "Operação", "Admin"],
    Senha: "password",
    Confirmação: "password",
  },
};
export const details: any = {
  materials: {
    Carretel: "!Filamentos",
    Previsto: "g",
    Consumo: "g",
    Desperdício: "g",
  },
  lines: { Produto: "!Produtos", Quantidade: "#", Unitário: "$", Kit: "" },
  prices: { Canal: "!Canais", Preço: "$" },
};
export const channels = [
  "Venda direta",
  "WhatsApp",
  "Shopee",
  "Mercado Livre",
  "Loja própria",
  "Outros",
];
export const finished = [
  "Concluída",
  "Parcialmente concluída",
  "Falhou",
  "Cancelada",
];
export const sum = (rows: any[], key: any) =>
  rows.reduce(
    (a, x) => a + (typeof key === "function" ? key(x) : x[key] || 0),
    0,
  );
export const cents = (n: number) => Math.round(n * 100);
export const available = (x: any) =>
  +(x.Restante ?? x.Total - x.Reservado).toFixed(3);
export function ensure(ok: any, msg = "Dados inválidos") {
  if (!ok) throw Error(msg);
}
export function simulate(d: any, x: any) {
  let by: any = {};
  for (let m of x.Materiais || [])
    by[m.Carretel] = (by[m.Carretel] || 0) + Math.round(m.Previsto * 1000);
  return Object.keys(by)
    .map((id) => {
      let r = d.Filamentos.find((a: any) => a.id == id);
      return (
        r &&
        r.Código +
          " • " +
          by[id] / 1000 +
          " g previstos • saldo projetado " +
          (Math.round(r.Restante * 1000) - by[id]) / 1000 +
          " g"
      );
    })
    .join(" / ");
}
