export const defaults = {
  peso: 0,
  kg: 0,
  horas: 0,
  pos: 0,
  pintura: "Sem pintura",
  falha: 0,
  tarifa: 0,
  watts: 0,
  simples: 0,
  complexa: 0,
  maquina: 0,
  anos: 1,
  manutencao: 0,
  consumiveis: 0,
  markup: 0,
  venda: 0,
  perda: 0,
  horaTrabalho: 0,
  embalagem: 0,
  acessorios: 0,
  licenca: 0,
  imposto: 0,
  taxa: 0,
  desconto: 0,
  minima: "",
  premium: "",
};
export const formulas = {
  material: "(peso+perda)*kg/1000",
  energia: "horas*watts/1000*tarifa",
  falhas: "(material+energia+tinta)*falha/100",
  diretos: "material+energia+tinta+falhas",
  depreciacao: "maquina/(anos*12*160)*horas",
  reserva: "depreciacao*manutencao/100",
  desgaste: "consumiveis/160*horas",
  indiretos: "depreciacao+reserva+desgaste",
  trabalho: "pos*horaTrabalho",
  custo: "diretos+indiretos+trabalho+embalagem+acessorios+licenca",
  equilibrio: "custo/fator",
  recomendado: "equilibrio*(1+markup/100)",
  lucro: "venda*fator-custo",
};
function check(ok: any) {
  if (!ok)
    throw Error(
      "Confira números, percentuais, referências e divisores das fórmulas.",
    );
}
export function saleFactors(taxa: number, imposto: number, desconto: number) {
  const net = 1 - (+taxa + +imposto) / 100,
    discount = 1 - desconto / 100;
  check(net > 0 && discount > 0);
  return { net, discount };
}
export function marginPrice(
  cost: number,
  net: number,
  discount: number,
  margin: number,
) {
  check(margin >= 0 && margin < 100 * net);
  return cost / (discount * (net - margin / 100));
}
export function calculate(p: any, f: any = formulas) {
  let v: any = Object.create(null);
  for (let k of Object.keys(defaults))
    if (k != "pintura") {
      check(Number.isFinite(+p[k]) && +p[k] >= 0 && +p[k] <= 1e8);
      v[k] = +p[k];
    }
  v.tinta =
    p.pintura === "Sem pintura"
      ? 0
      : p.pintura === "Pintura simples"
        ? v.simples
        : v.complexa;
  const { net, discount: d } = saleFactors(v.taxa, v.imposto, v.desconto);
  check(v.anos > 0);
  v.fator = net * d;
  let out: any = { tinta: v.tinta };
  for (let key of Object.keys(formulas)) {
    let s = f[key];
    check(typeof s === "string" && s.length <= 200);
    let a = s.match(/[a-zA-Z]+|\d+(?:\.\d+)?|\S/g) || [],
      i = 0;
    function atom(): number {
      let t = a[i++];
      if (t === "(") {
        let r = sum();
        check(a[i++] === ")");
        return r;
      }
      check(t in v || Number.isFinite(Number(t)));
      return v[t] ?? Number(t);
    }
    function product() {
      let n = atom();
      while (["*", "/"].includes(a[i]))
        n = a[i++] === "*" ? n * atom() : n / atom();
      return n;
    }
    function sum() {
      let n = product();
      while (["+", "-"].includes(a[i]))
        n = a[i++] === "+" ? n + product() : n - product();
      return n;
    }
    let n = sum();
    check(
      i === a.length &&
        Number.isFinite(n) &&
        Math.abs(n) < 1e12 &&
        (key === "lucro" || n >= 0),
    );
    out[key] = v[key] = n;
  }
  for (let k of ["minima", "premium"])
    if (p[k] !== "") {
      out[k] = marginPrice(v.custo, net, d, v[k]);
    }
  return {
    ...out,
    totalComTaxas: v.custo + v.venda * d * (1 - net),
    porHora: v.horas ? v.custo / v.horas : 0,
    porGrama: v.peso ? v.material / v.peso : 0,
    unidades: v.lucro > 0 ? v.maquina / v.lucro : null,
    "Margem %": v.venda ? (v.lucro / (v.venda * d)) * 100 : null,
    "Retorno %": v.custo ? (v.lucro / v.custo) * 100 : 0,
  };
}
