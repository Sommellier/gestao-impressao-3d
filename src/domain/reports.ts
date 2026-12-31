import { currentMargin } from "./product-pricing.ts";
import { gram, total, cost as materialCost } from "./filaments.ts";
import { supplies } from "../modules/colecoes/simulation.ts";
import { available, sum, today, cents } from "./model.ts";
let currency = "BRL";
export function useCurrency(code: string) {
  currency = code;
}
export const currencySymbol = () => (currency === "BRL" ? "R$" : currency);
export const money = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency });
export function reports(d: any, f: any = {}) {
  let date = (s: string) =>
    !!s && (!f.De || s >= f.De) && (!f.Até || s <= f.Até);
  let match = (x: any) =>
    (!f.Categoria || !x.Categoria || x.Categoria === f.Categoria) &&
    (x.Composição?.length ? x.Composição : [x]).some((l) =>
      ["Material", "Marca", "Cor"].every((k) => !f[k] || l[k] === f[k]),
    );
  let products = d.Produtos.filter(
    (a: any) => match(a) && (!f.Produto || a.id == f.Produto),
  );
  let sales = d.Vendas.filter(
    (x: any) =>
      x.Estado === "Venda" && date(x.Data) && (!f.Canal || x.Canal == f.Canal),
  );
  let lines = sales.flatMap((v: any) =>
    v.Itens.filter(
      (m: any) => match(m) && (!f.Produto || m.Produto == f.Produto),
    ).map((m: any) => ({
      ...m,
      Data: v.Data,
      Mês: v.Data.slice(0, 7),
      Ano: v.Data.slice(0, 4),
      Canal: v.Canal,
      Cliente: v.Cliente,
      incompleteCost:
        !Number.isFinite(m.Custo) ||
        (m.Custo <= 0 && !m.CustoConfirmado) ||
        !Number.isFinite(m.Receita),
      Bruto: (cents(m.Unitário) * m.Quantidade) / 100,
      Custo: (cents(m.Custo) * m.Quantidade) / 100,
      Lucro: m.Receita - (cents(m.Custo) * m.Quantidade) / 100,
    })),
  );
  function group(key: string, rows = lines) {
    return Object.entries(
      Object.groupBy(rows, (x: any) => x[key] || "Sem vínculo"),
    ).map(([k, l]: any) => ({
      [key]: k,
      Quantidade: sum(l, "Quantidade"),
      Bruto: sum(l, "Bruto"),
      Receita: sum(l, "Receita"),
      Custo: sum(l, "Custo"),
      Lucro: sum(l, "Lucro"),
    }));
  }
  let ranking = products.map((a: any) => {
    let l = lines.filter((m: any) => m.Produto === a.id),
      n = sum(l, "Quantidade");
    let moves = d.Estoque.filter((m: any) => m.Item === a.id);
    let start =
        a.Total -
        sum(
          moves.filter((m: any) => !f.De || m.Data >= f.De),
          "Quantidade",
        ),
      end =
        a.Total -
        sum(
          moves.filter((m: any) => f.Até && m.Data > f.Até),
          "Quantidade",
        );
    return {
      Produto: a.id,
      Quantidade: n,
      Bruto: sum(l, "Bruto"),
      Lucro: sum(l, "Lucro"),
      Saldo: a.Total,
      Giro: start + end > 0 ? +((2 * n) / (start + end)).toFixed(2) : "—",
    };
  });
  let expenses = d.Financeiro.filter((m: any) => date(m.Data)),
    ops = d.Produção.filter(
      (m: any) =>
        date(m.Conclusão || m.Início) && (!f.Produto || m.Produto == f.Produto),
    );
  let maintenance = d.Manutenções.filter((m: any) => date(m.Data));
  let failed = ops.filter(
    (x: any) =>
      x.Estado === "Falhou" ||
      (x.Estado === "Cancelada" && x.CustoMaterial > 0),
  );
  let cost = sum(lines, "Custo"),
    bruto = sum(lines, "Bruto"),
    net = sum(lines, "Receita"),
    inv = sum(
      expenses.filter((a: any) => a.Tipo === "Investimento"),
      "Valor",
    ),
    over =
      sum(
        expenses.filter((a: any) => a.Tipo === "Despesa"),
        "Valor",
      ) +
      sum(maintenance, "Valor") +
      sum(failed, "Custo");
  let profit = net - cost - over;
  let amounts = (s: string) =>
    sum(
      sales.filter((a: any) => a.Financeiro === s),
      "Cobrança",
    ) +
    sum(
      expenses.filter((a: any) => a.Situação === s && a.Tipo === "Recebimento"),
      "Valor",
    );
  let pay = (s: string) =>
    sum(
      expenses.filter((a: any) => a.Situação === s && a.Tipo !== "Recebimento"),
      "Valor",
    );
  let metrics: any = {
    "Faturamento bruto": bruto,
    "Receita líquida": net,
    "Custo vendido": cost,
    "Lucro bruto": net - cost,
    "Despesas e falhas": over,
    "Lucro líquido": profit,
    Investimentos: inv,
    "A pagar": pay("Pendente"),
    "A receber": amounts("Pendente"),
    Recebido: amounts("Pago"),
    "Fluxo de caixa":
      amounts("Pago") -
      pay("Pago") -
      sum(maintenance, "Valor") -
      sum(
        sales.filter((v: any) => v.Financeiro === "Pago"),
        (v: any) => v.Cobrança - v.Receita,
      ),
    "Ponto de equilíbrio": net > cost ? (over * bruto) / (net - cost) : "—",
    ROI: inv ? ((profit * 100) / inv).toFixed(1) + "%" : "—",
  };
  const usageRows = ops
    .flatMap((o) =>
      o.Materiais.map((m) => {
        const reel = d.Filamentos.find((a) => a.id === m.Carretel);
        const r = reel?.HistóricoOriginal ?? reel;
        return {
          Produto: o.Produto,
          Carretel: m.Código ?? r?.Código,
          Material: m.Material ?? r?.Material,
          Marca: m.Marca ?? r?.Marca,
          Cor: m.Cor ?? r?.Cor,
          Consumo: total(m),
          Desperdício: m.Desperdício,
          Custo: m.Custo ?? (r ? cents(materialCost(r, total(m))) / 100 : 0),
        };
      }),
    )
    .filter((m) => m.Consumo > 0 && match(m));
  function consumption(key: string) {
    return Object.values(Object.groupBy(usageRows, (m: any) => m[key]))
      .map((rows: any) => ({
        [key]: rows[0][key],
        Consumo: gram(sum(rows, "Consumo")),
        Desperdício: gram(sum(rows, "Desperdício")),
        Custo: cents(sum(rows, "Custo")) / 100,
      }))
      .sort((a, b) => b.Consumo - a.Consumo);
  }
  let spools = d.Filamentos.filter(match);
  let stock = Object.values(
    Object.groupBy(spools, (m: any) =>
      JSON.stringify([m.Marca, m.Material, m.Cor]),
    ),
  ).map((list: any) => {
    let { Marca, Material, Cor } = list[0],
      live = list.filter((m: any) => m.Restante > 0),
      closed = live.filter((m: any) => m.Situação === "Fechado").length,
      g = sum(list, "Restante");
    let usage = ops.flatMap((o: any) =>
      o.Materiais.filter((m: any) =>
        list.some((s: any) => s.id === m.Carretel),
      ),
    );
    return {
      Marca,
      Material,
      Cor,
      Fechados: closed,
      Abertos: live.length - closed,
      Gramas: +g.toFixed(3),
      Disponível: gram(sum(list, available)),
      Reservado: gram(sum(list, "Reservado")),
      Kg: +(g / 1000).toFixed(6),
      Mínimo: Math.max(...list.map((s: any) => s.Mínimo)),
      Consumo: sum(usage, "Consumo"),
      Desperdício: sum(usage, "Desperdício"),
    };
  });
  let printers = d.Impressoras.map((a: any) => {
    let l = ops.filter(
      (o: any) =>
        o.Impressora === a.id && o.Conclusão && o.Estado !== "Cancelada",
    );
    return {
      Impressora: a.id,
      Ordens: l.length,
      Horas: sum(l, "Horas"),
      Aprovadas: sum(l, "Aprovadas"),
      Defeituosas: sum(l, "Defeituosas"),
      Sucesso: l.length
        ? (
            (100 * l.filter((o: any) => o.Estado === "Concluída").length) /
            l.length
          ).toFixed(1) + "%"
        : "—",
    };
  });
  return {
    metrics,
    lines,
    tables: {
      Produtos: ranking,
      "Sem vendas": ranking.filter((a: any) => !a.Quantidade),
      "Em prejuízo": ranking.filter((a: any) => a.Lucro < 0),
      "Estoque parado": ranking.filter((a: any) => a.Saldo && !a.Quantidade),
      Categoria: group("Categoria"),
      Canal: group("Canal"),
      Diário: group("Data"),
      Mensal: group("Mês"),
      Anual: group("Ano"),
      Clientes: group("Cliente"),
      Licenças: group("Licença"),
      Filamentos: stock,
      "Consumo por material": consumption("Material"),
      "Consumo por cor": consumption("Cor"),
      "Consumo por marca": consumption("Marca"),
      "Consumo por produto": consumption("Produto"),
      "Carretéis mais usados": consumption("Carretel"),
      "Saldo baixo": spools
        .filter((r) => available(r) <= r.Mínimo)
        .map((r) => ({
          Código: r.Código,
          Material: r.Material,
          Cor: r.Cor,
          Disponível: available(r),
          Mínimo: r.Mínimo,
        })),
      "Resumo de impressão": [
        {
          Consumo: gram(sum(usageRows, "Consumo")),
          Desperdício: gram(sum(usageRows, "Desperdício")),
          Custo: cents(sum(usageRows, "Custo")) / 100,
          "Custo de falhas": cents(sum(failed, "Custo")) / 100,
        },
      ],
      Impressoras: printers,
      Falhas: failed,
      Compras: spools.filter((x: any) => date(x.Aquisição)),
    },
  };
}
export function alerts(d: any, r: any) {
  let a: string[] = [],
    now = today();
  function add(t: string, s: string, n = 0, defaultLimit = 0) {
    let rule = d.Alertas.find((m: any) => m.Tipo === t);
    if (rule?.Ativo !== "Não" && n <= (rule?.Limite ?? defaultLimit))
      a.push(t + " · " + s);
  }
  let days = (s: string) => (Date.parse(s) - Date.parse(now)) / 86400000;
  for (let p of d.Produtos.filter(
    (p: any) => p.Estado === "Ativo" || p.Estado === "Sob encomenda",
  )) {
    let l = d.Licenças.find((x: any) => x.id === p.Licença);
    if (l?.Autorização !== "Sim" || (l.Vencimento && l.Vencimento < now))
      add("Licença", p.Nome + " sem autorização válida");
    if (p.Estado === "Ativo" && available(p) <= p.Mínimo)
      add("Estoque", p.Nome + " • " + available(p) + " un.");
    if (p.Preço) add("Margem", p.Nome, currentMargin(d, p));
    if (p.RevisarPreço)
      add("Pendência", p.Nome + " • Revise o custo e o preço de venda");
    if (!r.lines.some((x: any) => x.Produto === p.id))
      add("Sem vendas", p.Nome);
  }
  for (const o of d.Produção)
    if (o.ConflitoReserva)
      a.push("Ordem #" + o.id + " · Confira as reservas anteriores à migração");
  for (const reel of d.Filamentos) {
    const free = available(reel);
    if (free <= reel.Mínimo)
      add(
        "Filamento",
        reel.Código +
          " · " +
          (!reel.Restante ? "esgotado" : free + " g livres"),
      );
  }
  function shortage(parts: any[], name: string) {
    if (
      parts.length &&
      parts.every((p) => p.Composição?.length && !p.Revisar) &&
      !supplies(parts, d.Filamentos, 1).capacity
    )
      add("Falta de material", name);
  }
  for (const p of d.Produtos)
    if (p.Estado === "Ativo" || p.Estado === "Sob encomenda")
      shortage([p], p.Nome);
  for (const c of d.Coleções || [])
    if (c.Estado === "Ativa")
      shortage(
        d.Produtos.filter((p) => c.Produtos.includes(p.id)),
        "Coleção " + c.Nome,
      );
  for (const o of d.Produção.filter((o) => o.Conclusão)) {
    const loss = gram(sum(o.Materiais, "Desperdício"));
    const diff = gram(sum(o.Materiais, (m) => Math.abs(total(m) - m.Previsto)));
    for (const [t, value, base] of [
      ["Perda excessiva", loss, 10],
      ["Divergência", diff, 5],
    ] as const) {
      const rule = d.Alertas.find((m) => m.Tipo === t);
      if (rule?.Ativo !== "Não" && value > (rule?.Limite ?? base))
        a.push(t + " · Ordem #" + o.id + " · " + value + " g");
    }
  }
  for (let x of d.Licenças)
    if (x.Vencimento)
      add("Licença", x.Nome + " • vencimento", days(x.Vencimento), 30);
  for (let x of d.Impressoras)
    if (x.Revisão) add("Manutenção", x.Modelo, days(x.Revisão), 7);
  for (let x of d.Vendas.filter((v: any) =>
    ["Venda", "Reserva"].includes(v.Estado),
  )) {
    if (x.Prazo && x.Entrega !== "Entregue")
      add("Prazo", "Pedido #" + x.id, days(x.Prazo), -1);
    if (x.Financeiro === "Pendente") add("Pendência", "Pedido #" + x.id);
  }
  for (let x of d.Financeiro)
    if (x.Situação === "Pendente") add("Pendência", x.Descrição);
  for (let x of d.Produção)
    if (x.Estado === "Falhou") add("Falha", "Ordem #" + x.id);
  return a;
}

export function collectionSummary(ids: number[], catalog: any[], lines: any[]) {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const products = [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
  const sold = new Map<number, number>();
  const members = new Set(ids);
  const profits = new Map<number, number>();
  let net = 0,
    incomplete = false;
  let gross = 0,
    profit = 0;
  for (const line of lines) {
    if (!members.has(line.Produto)) continue;
    sold.set(line.Produto, (sold.get(line.Produto) ?? 0) + line.Quantidade);
    gross += cents(line.Bruto);
    if (
      line.incompleteCost ||
      !Number.isFinite(line.Custo) ||
      !Number.isFinite(line.Receita)
    ) {
      incomplete = true;
      continue;
    }
    const gain = cents(line.Receita) - cents(line.Custo);
    net += cents(line.Receita);
    profits.set(line.Produto, (profits.get(line.Produto) ?? 0) + gain);
    profit += gain;
  }
  const ranking = products
    .filter((p) => sold.has(p.id))
    .sort((a, b) => sold.get(b.id)! - sold.get(a.id)!);
  return {
    products,
    ranking,
    sold,
    gross: gross / 100,
    profit: incomplete ? null : profit / 100,
    realizedMargin: !incomplete && net > 0 ? (profit * 100) / net : null,
    quantity: sum([...sold.values()], (n) => n),
    never: products.filter((p) => !sold.has(p.id)),
    best: incomplete
      ? null
      : [...ranking].sort((a, b) => profits.get(b.id)! - profits.get(a.id)!)[0],
    profits,
    incomplete,
    inStock: products.filter((p) => available(p) > 0).length,
    units: sum(products, available),
    value: sum(products, (p) => available(p) * cents(p.Preço)) / 100,
  };
}
