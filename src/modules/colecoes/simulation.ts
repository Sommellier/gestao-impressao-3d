import { available, cents, sum } from "../../domain/model.ts";

type Part = {
  Nome: string;
  SKU: string;
  Peso: number;
  Perda: number;
  Horas: number;
  Custo: number;
  Preço: number;
  Material: string;
  Cor: string;
  Marca?: string;
};
type Reel = {
  Filamento?: string;
  Inativo?: boolean;
  Material: string;
  Cor: string;
  Marca: string;
  Restante: number;
};
type Need = { material: string; color: string; brand: string; unit: number };
const norm = (v?: string) => v?.trim().toLocaleLowerCase("pt-BR") ?? "";
const mg = (n: number) => Math.round(n * 1000);
const positive = (n: number) => Number.isFinite(n) && n > 0;
export function ratio(n: number | null, d: number | null) {
  return n != null && d != null && d > 0 ? (n * 100) / d : null;
}
export function supplies(parts: Part[], reels: Reel[], count: number) {
  const groups = new Map<string, Map<string, Need>>();
  for (const p of parts.flatMap((a: any) => a.Composição ?? [a])) {
    const key = p.Filamento ?? JSON.stringify([norm(p.Material), norm(p.Cor)]);
    if (!groups.has(key)) groups.set(key, new Map());
    const group = groups.get(key)!;
    const brand = p.Filamento ? "" : norm(p.Marca);
    const need = group.get(brand) ?? {
      material: p.Material,
      color: p.Cor,
      brand: p.Marca?.trim() || "",
      unit: 0,
    };
    need.unit += mg(p.Peso) + mg(p.Perda);
    group.set(brand, need);
  }
  const rows = [];
  let capacity = Infinity;
  for (const [key, group] of groups) {
    const matches = reels.filter(
      (r) =>
        !r.Inativo &&
        (r.Filamento ?? JSON.stringify([norm(r.Material), norm(r.Cor)])) ===
          key,
    );
    const pool = matches.map((r) => ({ r, left: mg(available(r)) }));
    const total = sum(pool, (x) => x.left);
    capacity = Math.min(
      capacity,
      Math.floor(total / sum([...group.values()], "unit")),
    );
    // Specific brands have first claim. Unrestricted parts can only use the balance.
    for (const [brand, need] of [...group].sort(
      ([a], [b]) => Number(!!b) - Number(!!a),
    )) {
      const options = pool.filter((x) => !brand || norm(x.r.Marca) === brand);
      const stock = sum(options, (x) => x.left),
        required = need.unit * count;
      if (brand) capacity = Math.min(capacity, Math.floor(stock / need.unit));
      const missing = Math.max(0, required - stock);
      rows.push({
        ...need,
        required: required / 1000,
        stock: stock / 1000,
        missing: missing / 1000,
      });
      if (brand) {
        let remaining = required;
        for (const item of options) {
          const used = Math.min(remaining, item.left);
          remaining -= used;
          item.left -= used;
        }
      }
    }
  }
  return { rows, capacity: Number.isFinite(capacity) ? capacity : 0 };
}
export function simulateCollection(
  parts: Part[],
  reels: Reel[],
  count: number,
  offer: number | null,
  fee: number,
) {
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > 100000 ||
    !parts.length
  )
    return null;
  const issues: string[] = [];
  const configured = (p, k) =>
    positive(p[k]) || (p.Precificação && k !== "Peso" && p[k] === 0);
  for (const p of parts) {
    const missing = ["Peso", "Horas", "Custo", "Preço"].filter(
      (k) => !configured(p, k),
    );
    if (!Number.isFinite(p.Perda) || p.Perda < 0) missing.push("desperdício");
    if ((p as any).Revisar || !norm(p.Material)) missing.push("material");
    if (!norm(p.Cor)) missing.push("cor");
    if (missing.length)
      issues.push((p.SKU || p.Nome) + " • " + missing.join(", "));
  }
  const total = (k: "Peso" | "Horas" | "Custo" | "Preço", scale: number) =>
    parts.every((p) => configured(p, k))
      ? sum(parts, (p) => Math.round(p[k] * scale)) * count
      : null;
  const weight = total("Peso", 1000),
    waste = parts.every((p) => Number.isFinite(p.Perda) && p.Perda >= 0)
      ? sum(parts, (p) => mg(p.Perda)) * count
      : null;
  const consumed = weight != null && waste != null ? weight + waste : null;
  const duration = total("Horas", 1000),
    cost = total("Custo", 100),
    sales = total("Preço", 100);
  const materials =
    consumed &&
    parts.every(
      (p: any) =>
        !p.Revisar &&
        (p.Composição ?? [p]).every((l) => norm(l.Material) && norm(l.Cor)),
    )
      ? supplies(parts, reels, count)
      : null;
  const profit = cost != null && sales != null ? sales - cost : null;
  const original = sales == null ? null : sales / count;
  const kit =
    offer == null
      ? original
      : offer >= 0 &&
          Number.isSafeInteger(cents(offer) * count) &&
          cents(offer) / 100 === offer
        ? cents(offer)
        : null;
  const discount = kit != null && original != null ? original - kit : null;
  // Os canais aceitam até três casas decimais em pontos percentuais.
  const rate = BigInt(Math.round(fee * 1000));
  const base = 100000n;
  const feeCents =
    kit == null ? null : Number((BigInt(kit) * rate + base / 2n) / base);
  const after =
    kit != null && cost != null ? kit - feeCents! - cost / count : null;
  const net = base - rate;
  const equilibrium =
    net > 0n && cost != null
      ? Number((BigInt(cost / count) * base + net - 1n) / net)
      : null;
  return {
    issues,
    pieces: parts.length * count,
    weight,
    waste,
    consumed,
    materials,
    duration,
    cost,
    sales,
    profit,
    margin: ratio(profit, sales),
    perHour:
      profit != null && duration
        ? Math.round((profit * 1000) / duration)
        : null,
    wastePercent: ratio(waste, consumed),
    original,
    kit,
    discount,
    discountPercent: ratio(discount, original),
    feeCents,
    after,
    afterMargin: ratio(after, kit),
    equilibrium,
  };
}
