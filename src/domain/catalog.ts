import { available, ensure, sum } from "./model.ts";
const normalize = (s: string) => s?.trim().toLowerCase() || "";
const identity = ["Material", "Marca", "Cor", "Efeito"];
export const equivalent = (a, b) =>
  identity.every(
    (k) =>
      normalize(a[k] || (k === "Efeito" ? "Sólido" : "")) ===
      normalize(b[k] || (k === "Efeito" ? "Sólido" : "")),
  );
export function description(r) {
  return {
    Filamento: r.Filamento,
    Material: r.Material,
    Marca: r.Marca,
    Cor: r.Cor,
  };
}
// A equivalência é resolvida na entrada do carretel. Produtos só referenciam o UUID.
export function registerReel(d, x, old, input) {
  const match = d.Filamentos.find((r) => r.id !== x.id && equivalent(r, x));
  if (old) {
    ensure(
      !match || match.Filamento === old.Filamento,
      "Já existe outro filamento com estas características.",
    );
    x.Filamento = old.Filamento;
    x.Inativo =
      input.Inativo === undefined ? !!old.Inativo : input.Inativo === true;
    const group = d.Filamentos.filter((r) => r.Filamento === x.Filamento);
    ensure(
      equivalent(old, x) || !group.some((r) => r.Reservado),
      "Filamento reservado",
    );
    for (const r of group) {
      // Dados usados apenas por ordens antigas que ainda não gravavam custos por linha.
      r.HistóricoOriginal ??= {
        ...description(r),
        Código: r.Código,
        Valor: r.Valor,
        Original: r.Original,
      };
      for (const k of [...identity, "Hexadecimal", "Secundária", "Inativo"])
        r[k] = x[k];
    }
    for (const p of d.Produtos) {
      if (!p.Composição?.some((l) => l.Filamento === x.Filamento)) continue;
      for (const l of p.Composição)
        if (l.Filamento === x.Filamento) Object.assign(l, description(x));
      summarize(p);
    }
  } else {
    ensure(
      !match?.Inativo,
      "Reative o filamento antes de cadastrar outro carretel.",
    );
    x.Filamento = match?.Filamento ?? crypto.randomUUID();
    x.Inativo = false;
  }
}
export function summarize(p) {
  for (const k of ["Material", "Marca", "Cor"])
    p[k] = [...new Set(p.Composição.map((l) => l[k]).filter(Boolean))].join(
      " / ",
    );
}
export function migrateCatalog(d) {
  const reels = d.Filamentos || [];
  for (const r of reels) {
    if (!r.Filamento)
      r.Filamento =
        reels.find((a) => a.Filamento && equivalent(a, r))?.Filamento ??
        crypto.randomUUID();
  }
  for (const p of d.Produtos || []) {
    for (const l of p.Composição || []) {
      if (l.Filamento) continue;
      const matches = reels.filter(
        (r) =>
          l.Material &&
          ["Material", "Marca", "Cor"].every(
            (k) => !l[k] || normalize(l[k]) === normalize(r[k]),
          ),
      );
      if (new Set(matches.map((r) => r.Filamento)).size === 1)
        Object.assign(l, description(matches[0]));
      else p.Revisar = true;
    }
  }
}
export const lineCost = (
  type: { kg: number },
  part: { Peso: number; Perda: number },
) => (type.kg * (+part.Peso + +part.Perda)) / 1000;
export function catalog(reels: any[]) {
  const groups = new Map<string, any[]>();
  for (const r of reels) {
    if (!r.Filamento) continue;
    if (!groups.has(r.Filamento)) groups.set(r.Filamento, []);
    groups.get(r.Filamento).push(r);
  }
  return Array.from(groups, ([Filamento, group]) => {
    const free = (r) => Math.max(0, available(r));
    const saldo = sum(group, free);
    const weight = (r) => (saldo ? free(r) : r.Original);
    const kg =
      (1000 * sum(group, (r) => (weight(r) * r.Valor) / r.Original)) /
      sum(group, weight);
    return {
      ...description(group[0]),
      Filamento,
      Inativo: group[0].Inativo,
      Efeito: group[0].Efeito,
      Hexadecimal: group[0].Hexadecimal,
      Secundária: group[0].Secundária,
      saldo: Math.round(saldo * 1000) / 1000,
      kg,
    };
  });
}
