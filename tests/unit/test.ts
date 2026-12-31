import "./pricing.ts";
import "./filaments.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../fixtures/price-fixture.ts";
import { calculate, formulas } from "../../src/modules/precificacao/price.ts";
import { apply } from "../../src/domain/operations.ts";
import { available } from "../../src/domain/model.ts";
test("Calculadora B13:35 e E6", () => {
  let x = calculate(defaults);
  assert.deepEqual(
    [
      x.material,
      x.energia,
      x.falhas,
      x.diretos,
      x.indiretos,
      x.custo,
      x.recomendado,
      x.lucro,
    ].map((n) => n.toFixed(2)),
    ["9.00", "0.50", "0.47", "9.97", "2.41", "12.38", "22.29", "27.62"],
  );
  assert.equal(x["Retorno %"].toFixed(1), "223.0");
  assert.equal(Math.round(x.unidades), 91);
  assert.equal(calculate({ ...defaults, tarifa: 0 }).energia, 0);
  for (let material of ["1/0", "custo", "abc", "material"])
    assert.throws(() => calculate(defaults, { ...formulas, material }));
});
test("ordens e estornos", () => {
  let d: any = {
    seq: 10,
    Regras: [{ id: 1 }],
    Auditoria: [],
    Produtos: [{ id: 1, Total: 0, Reservado: 0, Custo: 5, Estado: "Ativo" }],
    Filamentos: [2, 3].map((id) => ({
      id,
      Original: 100,
      Restante: 100,
      Valor: 10,
    })),
    Produção: [],
    Estoque: [],
    Impressoras: [{ id: 4 }],
    Vendas: [],
    Clientes: [{ id: 5 }],
    Canais: [{ id: 6, Percentual: 0 }],
  };
  function save(kind, row, id?) {
    let c = structuredClone(d);
    apply(c, { kind, row, id }, "teste");
    d = c;
  }
  let o = {
    Produto: 1,
    Impressora: 4,
    Quantidade: 2,
    Estado: "Em produção",
    Materiais: [2, 3].map((Carretel) => ({ Carretel, Previsto: 25 })),
  };
  save("Produção", o);
  let id = d.Produção[0].id;
  save("Produção", o, id);
  assert.equal(d.Estoque.length, 0);
  assert.equal(available(d.Filamentos[0]), 75);
  assert.equal(d.Filamentos[0].Restante, 100);
  assert.throws(() =>
    save("Produção", { ...o, Materiais: [{ Carretel: 2, Consumo: 200 }] }),
  );
  Object.assign(o, {
    Materiais: o.Materiais.map((m) => ({ ...m, Consumo: 25 })),
  });
  save(
    "Produção",
    { ...o, Estado: "Parcialmente concluída", Aprovadas: 1, Defeituosas: 1 },
    id,
  );
  assert.throws(() => save("Produção", o, id));
  save("Produção", { ...o, Estado: "Falhou" });
  assert.equal(d.Filamentos[1].Restante, 50);
  for (let Estado of ["Cancelada", "Devolvida"]) {
    save("Vendas", {
      Cliente: 5,
      Canal: 6,
      Data: "2026-01-01",
      Pagamento: "Pix",
      Financeiro: "Pago",
      Entrega: "Entregue",
      Estado: "Venda",
      Itens: [{ Produto: 1, Quantidade: 1, Unitário: 12 }],
    });
    let v = d.Vendas[0];
    assert.equal(v.Lucro, 7);
    assert.equal(available(d.Produtos[0]), 0);
    assert.throws(() => save("Vendas", v));
    save("Vendas", { ...v, Estado }, v.id);
    assert.equal(available(d.Produtos[0]), 1);
    assert.throws(() => save("Vendas", { ...v, Estado }, v.id));
  }
});
import { reports } from "../../src/domain/reports.ts";
test("relatório separa desconto, taxas, custo e quantidade", () => {
  let d: any = {
    seq: 20,
    Estoque: [],
    Auditoria: [],
    Produtos: [1, 2].map((id) => ({
      id,
      Estado: "Ativo",
      Total: 10,
      Reservado: 0,
      Custo: 1.25,
    })),
    Clientes: [{ id: 3 }],
    Canais: [{ id: 4, Percentual: 10 }],
    Regras: [{ id: 5 }],
    Vendas: [],
    Impressoras: [],
    Filamentos: [],
    Produção: [],
    Financeiro: [],
    Manutenções: [],
  };
  let row = {
    Data: "2026-01-01",
    Estado: "Venda",
    Entrega: "Pendente",
    Financeiro: "Pendente",
    Pagamento: "Pix",
    Desconto: 1,
    Cliente: 3,
    Canal: 4,
    Itens: [1, 2].map((Produto) => ({
      Produto,
      Quantidade: Produto,
      Unitário: 10,
    })),
  };
  apply(d, { kind: "Vendas", row }, "a");
  d.Produtos[0].Custo = 99;
  let r = reports(d);
  assert.equal(r.metrics["A receber"], 29);
  assert.equal(r.metrics["Faturamento bruto"], 30);
  assert.equal(r.metrics["Lucro líquido"].toFixed(2), "22.35");
  assert.equal(r.tables.Mensal[0].Quantidade, 3);
  assert.equal(reports(d, { De: "2026-02-01" }).lines.length, 0);
});
import { collectionSummary } from "../../src/domain/reports.ts";
test("coleções compartilhadas preservam estoque e histórico de vendas", () => {
  const d: any = {
    seq: 100,
    Auditoria: [],
    Coleções: [],
    Produtos: [
      { id: 1, Nome: "A", Preço: 25, Custo: 20, Total: 5, Reservado: 2 },
      { id: 2, Nome: "B", Preço: 10, Total: 0, Reservado: 0 },
    ],
    Vendas: [
      {
        Data: "2026-01-01",
        Estado: "Venda",
        Itens: [
          { Produto: 1, Unitário: 15, Quantidade: 2, Custo: 4, Receita: 27 },
          { Produto: 2, Unitário: 10, Quantidade: 1, Custo: 2, Receita: 8 },
        ],
      },
    ],
    Estoque: [],
    Manutenções: [],
    Produção: [],
    Filamentos: [],
    Impressoras: [],
    Financeiro: [],
  };
  const original = structuredClone(d.Vendas);
  const save = (ids: number[], id?: number) =>
    apply(
      d,
      {
        kind: "Coleções",
        id,
        row: { Nome: "Teste", Estado: "Ativa", Capa: [], Produtos: ids },
      },
      "admin",
    );
  save([2, 1]);
  save([1]);
  const [one, two] = d.Coleções;
  const summary = (c: any) =>
    collectionSummary(c.Produtos, d.Produtos, reports(d).lines);
  assert.equal(summary(one).gross, 30);
  assert.equal(summary(one).profit, 19);
  assert.equal(summary(two).profit, 25);
  assert.equal(summary(two).value, 75);
  assert.equal(summary(two).inStock, 1);
  assert.equal(summary(two).ranking[0].id, 1);
  assert.throws(() => save([1, 1]));
  assert.throws(() => save([999]));
  assert.equal(reports(d).metrics["Faturamento bruto"], 40);
  d.Produtos[0].Preço = 30;
  assert.equal(summary(one).value, 90);
  assert.equal(summary(one).profit, 19);
  save([2], two.id);
  assert.equal(summary(two).gross, 10);
  apply(d, { kind: "Coleções", id: one.id, action: "delete" }, "admin");
  assert.equal(d.Coleções.length, 1);
  assert.equal(d.Produtos[0].Total, 5);
  assert.deepEqual(d.Vendas, original);
});

import { validateFile, studioArgs } from "../../src/services/print-files.ts";
test("modelo ASCII, extensão inválida e encaminhamento de caminho literal", async () => {
  const text =
    "solid teste\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 10 0 0\nvertex 0 10 0\nendloop\nendfacet\nendsolid teste\n";
  assert.equal(
    (await validateFile(new File([text], "peça.STL"))).name,
    "peça.STL",
  );
  for (const name of ["modelo.exe", "vazio.3mf", "../fora.stl"])
    await assert.rejects(validateFile(new File([text], name)));
  const path = "/tmp/Minha peça.stl";
  assert.deepEqual(studioArgs(path), [
    "run",
    "--file-forwarding",
    "com.bambulab.BambuStudio",
    "@@",
    path,
    "@@",
  ]);
});

import { simulateCollection } from "../../src/modules/colecoes/simulation.ts";
const part = {
  Nome: "P",
  SKU: "P",
  Custo: 5.25,
  Preço: 15,
  Peso: 100,
  Perda: 10,
  Horas: 1.5,
  Material: "PLA",
  Cor: "Preto",
  Marca: "A",
};
const parts = [
  part,
  {
    ...part,
    SKU: "B",
    Custo: 2.75,
    Preço: 5,
    Peso: 40,
    Perda: 0,
    Horas: 0.25,
    Marca: "",
  },
];
const reels = [
  { ...part, Restante: 230 },
  { ...part, Marca: "B", Restante: 70 },
];
test("lote completo, gramas, custo, tempo, margem e desconto por kit", () => {
  const before = structuredClone([parts, reels]);
  const s = simulateCollection(parts, reels, 2, 16, 10)!;
  assert.deepEqual(
    [s.pieces, s.weight, s.waste, s.consumed, s.duration],
    [4, 280000, 20000, 300000, 3500],
  );
  assert.deepEqual(
    [s.cost, s.sales, s.profit, s.margin, s.perHour],
    [1600, 4000, 2400, 60, 686],
  );
  assert.equal(s.wastePercent, 100 / 15);
  assert.deepEqual(
    [
      s.original,
      s.discount,
      s.discountPercent,
      s.feeCents,
      s.after,
      s.afterMargin,
      s.equilibrium,
    ],
    [2000, 400, 20, 160, 640, 40, 889],
  );
  assert.equal(s.materials.capacity, 2);
  assert.deepEqual(
    s.materials.rows.map((x) => x.stock),
    [230, 80],
  );
  assert.deepEqual([parts, reels], before);
});
test("restrição de marca, insuficiência e prejuízo", () => {
  const s = simulateCollection([...parts].reverse(), reels, 3, 7, 0)!;
  assert.deepEqual(
    s.materials.rows.map((x) => x.missing),
    [100, 50],
  );
  assert.equal(s.after, -100);
  assert.equal(
    simulateCollection(parts, [{ ...reels[1], Restante: 10000 }], 1, null, 0)
      .materials.capacity,
    0,
  );
  assert.equal(simulateCollection(parts, [], 1, null, 0).consumed, 150000);
});
test("coleção vazia, cadastros incompletos, divisores nulos", () => {
  assert.equal(simulateCollection([], [], 1, null, 0), null);
  assert.equal(simulateCollection(parts, [], 0, null, 0), null);
  const s = simulateCollection(
    [{ ...part, Custo: 0, Preço: 0, Horas: 0, Cor: "" }],
    [],
    1,
    0,
    100,
  )!;
  assert.equal(s.issues.length, 1);
  for (const key of [
    "cost",
    "sales",
    "profit",
    "margin",
    "perHour",
    "materials",
    "equilibrium",
    "afterMargin",
  ])
    assert.equal(s[key], null);
});
test("indicadores realizados preservam custos e distinguem itens nunca vendidos", () => {
  const r = collectionSummary(
    [1, 2, 3],
    [1, 2, 3].map((id) => ({ ...part, id, Total: 0, Reservado: 0 })),
    [
      { Produto: 1, Quantidade: 4, Bruto: 10, Custo: 7, Receita: 8 },
      { Produto: 2, Quantidade: 1, Bruto: 20, Custo: 4, Receita: 12 },
    ],
  );
  assert.deepEqual(
    [
      r.quantity,
      r.gross,
      r.profit,
      r.realizedMargin,
      r.ranking[0].id,
      r.ranking.at(-1).id,
      r.best.id,
      r.never[0].id,
    ],
    [5, 30, 9, 45, 1, 2, 2, 3],
  );
});

import {
  initial,
  presets,
  warnings,
  contrast,
  foreground,
} from "../../src/modules/configuracoes/theme.ts";
import {
  appearanceStore,
  convertImage,
} from "../../src/services/appearance-store.ts";
import sharp from "sharp";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
test("contraste dos temas, HEX inválido e texto dos botões", () => {
  for (const c of Object.values(presets)) {
    assert.deepEqual(warnings(c), []);
    for (const v of [c.button, c.selected])
      assert(contrast(v, foreground(v)) >= 4.5);
  }
  assert(warnings({ ...initial.colors, primary: "bad" }).length);
  assert(
    warnings({ ...initial.colors, menuText: initial.colors.sidebar }).length,
  );
});
test("persistência após reabrir SQLite e concorrência de aparência", async () => {
  const path = mkdtempSync("/tmp/g3-brand-") + "/teste.db";
  const db = new DatabaseSync(path),
    service = appearanceStore(db);
  const sample = service.read();
  sample.theme.name = "Empresa de teste";
  await service.save(sample, "admin");
  await assert.rejects(service.save(sample, "admin"));
  await assert.rejects(
    service.save(
      {
        revision: 1,
        theme: {
          ...sample.theme,
          colors: { ...initial.colors, ink: initial.colors.card },
        },
      },
      "admin",
    ),
  );
  db.close();
  const reopened = new DatabaseSync(path);
  assert.equal(appearanceStore(reopened).read().theme.name, sample.theme.name);
  reopened.close();
});
test("conversão e segurança de imagens públicas", async () => {
  for (const format of ["png", "jpeg", "webp"] as const) {
    const buf = await sharp({
      create: { width: 64, height: 64, channels: 3, background: "red" },
    })
      .toFormat(format)
      .toBuffer();
    assert.match(
      await convertImage(
        "icon",
        "data:image/" + format + ";base64," + buf.toString("base64"),
        true,
      ),
      /^data:image\/png;/,
    );
  }
  for (const svg of [
    '<svg onload="alert(1)"/>',
    '<svg><image href="file:///tmp/test"/></svg>',
    "<!DOCTYPE svg><svg/>",
  ]) {
    await assert.rejects(
      convertImage(
        "icon",
        "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64"),
        true,
      ),
    );
  }
});
