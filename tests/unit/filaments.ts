import { test } from "node:test";
import assert from "node:assert/strict";
import { apply } from "../../src/domain/operations.ts";
import { available } from "../../src/domain/model.ts";
import { simulateCollection } from "../../src/modules/colecoes/simulation.ts";
import { estimate, gram } from "../../src/domain/filaments.ts";
import { reports, alerts } from "../../src/domain/reports.ts";
import { calculate, defaults } from "../../src/modules/precificacao/price.ts";
const parts = ["Preto", "Branco", "Azul"].map((Cor, i) => ({
  Cor,
  Material: "PLA",
  Marca: "M",
  Peso: 95 + 5 * i,
  Perda: 5,
}));
const product = {
  Nome: "Kit",
  SKU: "K",
  Categoria: "A",
  Preço: 100,
  Custo: 30,
  Embalagem: 0,
  Acessórios: 0,
  Precificação: { modo: "Manual", manual: true, margem: 0 },
  Fotos: [],
  Preços: [],
  Estado: "Ativo",
  Horas: 1,
};
function scenario(n = 2) {
  const d: any = {
    seq: 100,
    Auditoria: [],
    Estoque: [],
    Filamentos: [],
    Produção: [],
    Produtos: [],
    Impressoras: [{ id: 1 }],
    Coleções: [],
    Alertas: [],
    Licenças: [],
    Financeiro: [],
    Manutenções: [],
    Vendas: [],
    Canais: [],
    Clientes: [],
  };
  function save(kind, row, id?) {
    const copy = structuredClone(d);
    apply(copy, { kind, row, id }, "teste");
    Object.assign(d, copy);
    return d[kind][0];
  }
  const reels = parts.slice(0, n).map((l, i) =>
    save("Filamentos", {
      ...l,
      Código: "R" + i,
      Original: 1000,
      Restante: 1000,
      Situação: "Fechado",
      Valor: 100 + i * 10,
      Aquisição: "2026-02-01",
      Hexadecimal: "#222222",
    }),
  );
  const p = save("Produtos", {
    ...product,
    Composição: reels.map((r, i) => ({ ...parts[i], Filamento: r.Filamento })),
  });
  const row = {
    Produto: p.id,
    Impressora: 1,
    Quantidade: 1,
    Estado: "Aguardando",
    Materiais: reels.map((r, i) => ({
      Carretel: r.id,
      Previsto: parts[i].Peso + 5,
      PerdaPrevista: 5,
    })),
  };
  return { d, save, p, row, reels };
}
for (const n of [1, 2, 3])
  test(n + " carretéis • composição, preço, reserva, conclusão única", () => {
    const { d, save, p, row } = scenario(n);
    assert.equal(p.Custo, 30);
    const price = estimate(d.Filamentos, p.Composição);
    const result = calculate({
      ...defaults,
      peso: p.Peso,
      perda: p.Perda,
      kg: (price * 1000) / (p.Peso + p.Perda),
    });
    assert.equal(gram(result.material), gram(price));
    const o = save("Produção", row);
    assert.equal(d.Filamentos.at(-1).Restante, 1000);
    assert.equal(available(d.Filamentos.at(-1)), 900);
    const sim = simulateCollection([p], d.Filamentos, 1, null, 0);
    assert.equal(sim.materials.capacity, [9, 8, 8][n - 1]);
    assert.equal(sim.materials.rows.length, n);
    const end = {
      ...row,
      Estado: "Concluída",
      Aprovadas: 1,
      Materiais: row.Materiais.map((m) => ({
        ...m,
        Consumo: m.Previsto - 5,
        Desperdício: 5,
      })),
    };
    save("Produção", end, o.id);
    assert.throws(() => save("Produção", end, o.id));
    assert.equal(d.Produtos[0].Total, 1);
    assert.deepEqual(
      d.Filamentos.map((r) => r.Restante).reverse(),
      [900, 895, 890].slice(0, n),
    );
    const report = reports(d).tables;
    assert.equal(report["Consumo por material"][0].Consumo, p.Peso + p.Perda);
    assert.equal(report["Resumo de impressão"][0].Desperdício, n * 5);
    assert.equal(report["Consumo por cor"].length, n);
    assert.equal(d.Produção[0].Custo, price);
  });
test("Reservas concorrentes, cancelamento e saldo exato", () => {
  const { d, save, row, reels } = scenario(1);
  const all = {
    ...row,
    Quantidade: 10,
    Materiais: [{ Carretel: reels[0].id, Previsto: 1000 }],
  };
  const o = save("Produção", all);
  assert.throws(() => save("Produção", row), /insuficiente/);
  assert.throws(() =>
    save("Estoque", { Item: reels[0].id, Quantidade: 0.001, Motivo: "Saída" }),
  );
  save("Produção", { ...all, Estado: "Cancelada" }, o.id);
  assert.equal(available(d.Filamentos[0]), 1000);
  save("Produção", {
    ...all,
    Estado: "Concluída",
    Aprovadas: 10,
    Materiais: [{ ...all.Materiais[0], Consumo: 950, Desperdício: 50 }],
  });
  assert.equal(d.Filamentos[0].Restante, 0);
  assert.equal(d.Produtos[0].Total, 10);
  assert(alerts(d, reports(d)).some((a) => a.includes("esgotado")));
});
for (const Estado of ["Cancelada", "Falhou", "Parcialmente concluída"])
  test(Estado + " com baixa real", () => {
    const { d, save, row } = scenario(1);
    const o = save("Produção", { ...row, Quantidade: 2 });
    const n = Estado === "Parcialmente concluída" ? 1 : 0;
    save(
      "Produção",
      {
        ...o,
        Estado,
        Aprovadas: n,
        Materiais: [
          { ...o.Materiais[0], Consumo: 20.125, Desperdício: 12.375 },
        ],
      },
      o.id,
    );
    assert.equal(d.Filamentos[0].Restante, 967.5);
    assert.equal(d.Produtos[0].Total, n);
    assert.equal(d.Produção[0].Custo, 3.25);
    assert.equal(d.Filamentos[0].Reservado, 0);
    assert(alerts(d, reports(d)).some((a) => a.includes("Divergência")));
    if (Estado === "Falhou")
      assert.equal(
        reports(d).tables["Resumo de impressão"][0]["Custo de falhas"],
        3.25,
      );
  });
test("Carretéis do mesmo lote com saldos distintos e ajustes auditados", () => {
  const { d, save, reels } = scenario(1);
  save("Filamentos", {
    ...reels[0],
    Código: "L",
    Original: 250,
    Restante: 250,
    Unidades: 2,
  });
  const a = d.Filamentos[0].id;
  save("Estoque", {
    Item: a,
    Quantidade: 50,
    Motivo: "Ajuste negativo",
    Observações: "Pesagem",
  });
  assert.deepEqual(
    d.Filamentos.map((m) => m.Restante),
    [200, 250, 1000],
  );
  assert.equal(d.Estoque[0].Usuário, "teste");
  assert.throws(() =>
    save("Filamentos", { ...reels[0], Código: "X", Hexadecimal: "url(bad)" }),
  );
});
test("Reposição compartilha o tipo e respeita o custo atualizado sem alterar o histórico", () => {
  const { save, d, p, reels, row } = scenario(1);
  const r = reels[0];
  assert.notEqual(r.Filamento, r.id);
  save("Produção", {
    ...row,
    Estado: "Concluída",
    Aprovadas: 1,
    Materiais: [{ ...row.Materiais[0], Consumo: 95, Desperdício: 5 }],
  });
  const history = structuredClone(d.Produção);
  save("Estoque", { Item: r.id, Motivo: "Descarte", Quantidade: 900 });
  save("Produtos", p, p.id);
  assert.equal(d.Filamentos[0].Restante, 0);
  const next = save("Filamentos", { ...r, Código: "novo", Valor: 120 });
  assert.equal(next.Filamento, r.Filamento);
  assert.equal(estimate(d.Filamentos, p.Composição), 12);
  const moves = structuredClone(d.Estoque);
  save("Filamentos", { ...next, Valor: 150 }, next.id);
  assert.equal(estimate(d.Filamentos, p.Composição), 15);
  assert.deepEqual(d.Estoque, moves);
  assert.deepEqual(d.Produção, history);
  assert.equal(d.Produtos[0].Preço, p.Preço);
});
test("Identificador obrigatório, inativação e proteção de histórico", () => {
  const { save, d, p, reels, row } = scenario(1);
  const r = reels[0];
  for (const Filamento of [undefined, r.id, "desconhecido"])
    assert.throws(
      () =>
        save(
          "Produtos",
          { ...p, Composição: [{ ...parts[0], Filamento }] },
          p.id,
        ),
      /cadastrado/,
    );
  save("Filamentos", { ...r, Inativo: true }, r.id);
  assert.throws(() => save("Produtos", { ...p, SKU: "outra" }), /inativo/);
  assert.throws(() => save("Produção", row), /inativo/);
  assert.throws(
    () =>
      apply(
        structuredClone(d),
        { kind: "Filamentos", id: r.id, row: r, action: "delete" },
        "teste",
      ),
    /histórico/,
  );
  save("Filamentos", { ...r, Inativo: false }, r.id);
  save(
    "Produtos",
    { ...p, Composição: [{ ...p.Composição[0], Cor: "alterada" }] },
    p.id,
  );
  assert.equal(d.Produtos[0].Cor, r.Cor);
});
