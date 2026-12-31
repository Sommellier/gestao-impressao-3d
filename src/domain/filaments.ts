import { catalog, description, summarize, lineCost } from "./catalog.ts";
import { available, ensure, finished, sum, cents } from "./model.ts";
export const types = [
  "PLA",
  "PLA+",
  "PLA Silk",
  "PLA Matte",
  "PLA High Speed",
  "PETG",
  "PETG High Speed",
  "ABS",
  "ASA",
  "TPU",
  "Nylon (PA)",
  "PC",
  "PVA",
  "HIPS",
];
export const effects = [
  "Sólido",
  "Mármore",
  "Translúcido",
  "Degradê",
  "Multicolorido",
];
export const gram = (v: number) => Math.round(v * 1000) / 1000;
export const norm = (s: string) => s?.trim().toLowerCase() || "";
export const ambiguous = (s: string) => !s || /[/;,|]|\s+(ou|e)\s+/i.test(s);
export const total = (m: any) => gram(+m.Consumo + +m.Desperdício);
export const pending = (m: any) => Math.max(0, gram(m.Previsto - total(m)));
export const cost = (m: any, g: number) => (g * m.Valor) / m.Original;
export function legacy(p: any) {
  const { Material, Marca, Cor, Peso, Perda } = p;
  return {
    Material,
    Marca: Marca || "",
    Cor: Cor || "",
    Peso: Peso || 0,
    Perda: Perda || 0,
  };
}
export function migrateFilaments(d: any) {
  for (const p of d.Produtos || []) {
    if (p.Composição) continue;
    if (ambiguous(p.Material) || !p.Peso || ambiguous(p.Cor)) p.Revisar = true;
    else p.Composição = [legacy(p)];
  }
  for (const r of d.Filamentos || []) r.Reservado = 0;
  for (const o of d.Produção || [])
    if (!finished.includes(o.Estado))
      for (const m of o.Materiais || []) {
        const r = d.Filamentos.find((r) => r.id === m.Carretel);
        if (r) {
          r.Reservado = gram(r.Reservado + pending(m));
          if (r.Reservado > r.Restante) o.ConflitoReserva = true;
        }
      }
}
export function compatible(reel: any, line: any) {
  return !reel.Inativo && !!line.Filamento && reel.Filamento === line.Filamento;
}
export function options(reels: any[], line: any) {
  return reels
    .filter((r) => compatible(r, line))
    .sort((a, b) => available(b) - available(a));
}
export function estimate(reels: any[], parts: any[]) {
  const types = catalog(reels);
  let price = 0;
  for (const p of parts) {
    const r = types.find((t) => t.Filamento === p.Filamento);
    if (!r) return null;
    price += lineCost(r, p);
  }
  return price;
}
export function composition(
  x: any,
  rows: any,
  clean: any,
  reels: any[],
  old: any,
) {
  if (rows == null) {
    ensure(
      !x.Material && !x.Peso && !x.Perda && !old?.Composição?.length,
      "Selecione um filamento cadastrado",
    );
    rows = [];
  }
  ensure(Array.isArray(rows), "Composição inválida");
  x.Composição = rows.map((row) => {
    const r = reels.find((r) => row.Filamento && r.Filamento === row.Filamento);
    ensure(r, "Selecione um filamento cadastrado");
    ensure(
      !r.Inativo || old?.Composição?.some((l) => l.Filamento === r.Filamento),
      "Filamento inativo",
    );
    const weights = clean({ Peso: "g", Perda: "g" }, row);
    ensure(weights.Peso > 0, "Informe o peso da peça");
    return { ...description(r), ...weights };
  });
  x.Revisar = !rows.length;
  summarize(x);
  for (const k of ["Peso", "Perda"]) {
    x[k] = gram(sum(x.Composição, k));
    ensure(x[k] <= 1e7, "Peso acima do limite");
  }
}
// Validar todos os saldos antes de movimentar. A transação SQLite protege também a entrada das peças.
export function plan(d: any, x: any, old: any) {
  const end = finished.includes(x.Estado);
  const ids = new Set();
  const prior = new Map<number, any>(
    (old?.Materiais || []).map((m) => [m.Carretel, m]),
  );
  const changes = [];
  let real = 0,
    expected = 0,
    allocated = 0;
  for (const m of x.Materiais) {
    ensure(!ids.has(m.Carretel), "Agrupe por carretel");
    ids.add(m.Carretel);
    const r = d.Filamentos.find((a) => a.id === m.Carretel),
      prev = prior.get(r.id);
    ensure(!r.Inativo || prev, "Filamento inativo");
    const used = prev ? total(prev) : 0;
    if (prev && end) {
      m.Previsto = prev.Previsto;
      m.PerdaPrevista = prev.PerdaPrevista || 0;
    }
    ensure(m.PerdaPrevista <= m.Previsto, "Perda maior que o total previsto");
    ensure(
      m.Consumo >= (prev?.Consumo || 0) &&
        m.Desperdício >= (prev?.Desperdício || 0),
      "Consumo já registrado",
    );
    const debit = gram(total(m) - used);
    if (!end)
      ensure(
        !debit && m.Previsto > 0 && m.Previsto >= used,
        "Informe a previsão. Confirme o consumo real no encerramento.",
      );
    const reserve = end ? 0 : pending(m);
    const free = gram(available(r) + (prev ? pending(prev) : 0));
    ensure(
      debit + reserve === 0 || gram(debit + reserve) <= free,
      "Material insuficiente em " +
        r.Código +
        " • faltam " +
        gram(debit + reserve - free) +
        " g",
    );
    changes.push({ r, debit, reserve });
    real += cost(r, total(m));
    expected += cost(r, m.Previsto);
    Object.assign(m, {
      Filamento: r.Filamento,
      Material: r.Material,
      Marca: r.Marca,
      Cor: r.Cor,
      Custo: (cents(real) - allocated) / 100,
      Código: r.Código,
    });
    allocated = cents(real);
  }
  for (const [id, m] of prior)
    ensure(ids.has(id) || !total(m), "Consumo anterior não pode ser removido");
  x.CustoMaterial = cents(real) / 100;
  x.PrevistoMaterial = cents(expected) / 100;
  x.Custo = cents(real + x.OutrosCustos) / 100;
  return { prior, changes };
}
