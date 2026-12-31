import { catalog, lineCost } from "./catalog.ts";
import { ensure, cents, sum } from "./model.ts";
import {
  calculate,
  defaults,
  formulas,
  saleFactors,
  marginPrice,
} from "../modules/precificacao/price.ts";

const cash = (v: number) =>
  (Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-8)) / 100;
const up = (v: number) => Math.ceil(v * 100 - 1e-8) / 100;
export const percent = (n: number | null) =>
  n == null
    ? "—"
    : n.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }) + "%";
function defaultMargin(d) {
  const base = d.Regras?.[0]?.p ?? defaults;
  if (base.minima !== "" && base.minima != null) return +base.minima;
  return +base.taxa + +base.imposto < 60 ? 40 : 0;
}
export function policy(d, p) {
  return (
    p.Precificação ?? {
      modo: p.id ? "Manual" : "Automático",
      manual: !!p.id,
      seguir: false,
      margem: defaultMargin(d),
      canal: "",
      impressora: "",
      unidades: "",
    }
  );
}
function number(v, label) {
  ensure(
    (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) &&
      Number.isFinite(+v) &&
      +v >= 0 &&
      +v <= 1e8,
    "Informe " + label + " ou zero.",
  );
  return +v;
}
function reference(rows, id) {
  if (!id) return;
  const item = rows?.find((r) => r.id === +id);
  ensure(item, "Cadastro de referência inexistente.");
  return item;
}
export function settings(d, p) {
  const s = policy(d, p);
  ensure(
    ["Automático", "Manual"].includes(s.modo),
    "Modo de precificação inválido.",
  );
  const margem = number(s.margem, "a margem desejada");
  ensure(margem < 100, "A margem deve ser inferior a 100%.");
  const unidades =
    p.Licença && s.unidades != null && s.unidades !== ""
      ? number(s.unidades, "a quantidade licenciada")
      : "";
  if (unidades !== "")
    ensure(
      Number.isInteger(unidades) && unidades > 0,
      "Informe a quantidade de peças por licença.",
    );
  return {
    modo: s.modo,
    manual: s.modo === "Manual" && s.manual === true,
    seguir: s.modo === "Automático" && s.seguir === true,
    margem,
    canal: reference(d.Canais, s.canal)?.id ?? "",
    impressora: reference(d.Impressoras, s.impressora)?.id ?? "",
    unidades,
  };
}
export function earnings(
  cost: number,
  price: number,
  taxa: number,
  imposto: number,
  desconto: number,
) {
  const { net, discount } = saleFactors(taxa, imposto, desconto);
  const sale = price * discount;
  const profit = sale * net - cost;
  return {
    profit: cash(profit),
    margin: sale ? (profit * 100) / sale : null,
    fees: cash((sale * taxa) / 100),
    tax: cash((sale * imposto) / 100),
    markup: cost ? (price / cost - 1) * 100 : null,
  };
}
export function pricing(d, p, types = catalog(d.Filamentos ?? [])) {
  const s = settings(d, p);
  const rule = d.Regras?.[0];
  const base = rule?.p ?? defaults;
  const printer = reference(d.Impressoras, s.impressora);
  const channel = reference(d.Canais, s.canal);
  const license = reference(d.Licenças, p.Licença);
  let material = 0,
    waste = 0;
  const lines = p.Composição ?? [];
  ensure(Array.isArray(lines), "Composição inválida.");
  for (const part of lines) {
    const t = types.find((a) => a.Filamento === part.Filamento);
    ensure(t, "Selecione um filamento cadastrado.");
    const weight = number(part.Peso, "o peso da peça");
    ensure(weight > 0, "Informe o peso da peça.");
    const loss = number(part.Perda === "" ? 0 : part.Perda, "a perda");
    material += lineCost(t, { Peso: weight, Perda: loss });
    waste += lineCost(t, { Peso: 0, Perda: loss });
  }
  const peso = sum(lines, (l) => +l.Peso),
    perda = sum(lines, (l) => +l.Perda);
  const params = {
    ...base,
    peso,
    perda,
    kg: peso + perda ? (material * 1000) / (peso + perda) : 0,
    horas: number(p.Horas, "o tempo de impressão"),
    embalagem: number(p.Embalagem, "a embalagem"),
    acessorios: number(p.Acessórios, "os acessórios"),
    licenca: license && s.unidades ? license.Valor / +s.unidades : base.licenca,
    watts: printer?.Watts ?? base.watts,
    maquina: printer?.Valor ?? base.maquina,
    anos: printer?.VidaAnos || base.anos,
    taxa: channel?.Percentual ?? base.taxa,
    venda: 0,
    minima: "",
    premium: "",
  };
  for (const k of Object.keys(defaults))
    if (!["pintura", "minima", "premium"].includes(k)) number(params[k], k);
  const { taxa, imposto, desconto } = params;
  const { net, discount } = saleFactors(taxa, imposto, desconto);
  ensure(
    net > s.margem / 100 && discount > 0,
    "Margem inviável com as taxas e o desconto atuais.",
  );
  ensure(
    !printer?.Valor || printer.VidaAnos > 0,
    "Configure a vida útil da impressora.",
  );
  const out = calculate(params, rule?.f ?? formulas);
  const calculated = cash(out.custo);
  const cost = s.manual ? number(p.Custo, "o custo manual") : calculated;
  const minimum = up(marginPrice(cost, net, discount, 0)),
    suggested = up(marginPrice(cost, net, discount, s.margem));
  const price = s.seguir ? suggested : number(p.Preço, "o preço de venda");
  ensure(cost <= 1e7 && price <= 1e7, "Preço ou custo acima do limite.");
  return {
    s,
    out,
    params,
    calculated,
    cost,
    price,
    minimum,
    suggested,
    waste: cash(waste),
    ...earnings(cost, price, +taxa, +imposto, +desconto),
  };
}
export function resolvePricing(d, p, types?: any[]) {
  try {
    return { quote: pricing(d, p, types), error: "" };
  } catch (e) {
    return { quote: null, error: e.message };
  }
}
export function savePricing(d, p, input, old) {
  const raw = input.Precificação ?? old?.Precificação;
  p.Precificação = settings(d, { ...p, Precificação: raw, id: old?.id });
  const s = p.Precificação;
  for (const k of [
    "Embalagem",
    "Acessórios",
    "Horas",
    ...(s.manual ? ["Custo"] : []),
    ...(!s.seguir ? ["Preço"] : []),
  ])
    number(input[k], k);
  const q = pricing(d, p);
  ensure(
    p.Composição?.length || s.manual,
    "Cadastre a composição ou informe um custo manual.",
  );
  p.Custo = q.cost;
  p.Preço = q.price;
  p.RevisarPreço = false;
}
export function impact(d, filamento?: string) {
  const types = catalog(d.Filamentos ?? []);
  return (d.Produtos ?? [])
    .filter(
      (p) => !filamento || p.Composição?.some((l) => l.Filamento === filamento),
    )
    .map((product) => ({ product, ...resolvePricing(d, product, types) }));
}
export function refresh(
  d,
  filamento?: string,
  decision?: any,
  match = (p: any) => true,
) {
  ensure(
    !decision ||
      ((decision.ids == null ||
        (Array.isArray(decision.ids) &&
          decision.ids.every(Number.isSafeInteger))) &&
        typeof decision.precos === "boolean"),
    "Seleção inválida.",
  );
  for (const { product: p, quote: q } of impact(d, filamento)) {
    if (!match(p)) continue;
    if (!p.Composição?.length) continue;
    if (!q) {
      p.RevisarPreço = true;
      continue;
    }
    const selected = !decision?.ids || decision.ids.includes(p.id);
    if (selected && !q.s.manual) {
      p.Custo = q.cost;
      if (q.s.seguir && decision?.precos !== false) p.Preço = q.price;
    }
    p.RevisarPreço =
      cents(p.Custo) !== cents(q.calculated) ||
      p.Preço < q.suggested ||
      (q.s.seguir && p.Preço !== q.price);
  }
}
export function currentMargin(d, p) {
  const r = d.Regras?.[0]?.p ?? defaults;
  const fee =
    d.Canais?.find((c) => c.id === p.Precificação?.canal)?.Percentual ?? r.taxa;
  if (+fee + +r.imposto >= 100) return null;
  return earnings(+p.Custo, +p.Preço, +fee, +r.imposto, +r.desconto).margin;
}
