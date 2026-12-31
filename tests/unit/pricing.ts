import { test } from "node:test";
import assert from "node:assert/strict";
import { pricing, policy } from "../../src/domain/product-pricing.ts";
import { defaults, formulas } from "../../src/modules/precificacao/price.ts";
import { apply } from "../../src/domain/operations.ts";
function setup() {
  const d: any = {
    Filamentos: ["Preto", "Branco"].map((Cor, i) => ({
      id: i + 1,
      Filamento: "f" + i,
      Código: "c" + i,
      Material: "PLA",
      Marca: "M",
      Cor,
      Original: 1000,
      Restante: 1000,
      Valor: 100,
      Aquisição: "2026-01-01",
      Situação: "Fechado",
    })),
    Produtos: [],
    Regras: [{ p: { ...defaults }, f: { ...formulas } }],
    Auditoria: [],
    seq: 5,
    Estoque: [],
    Licenças: [],
    Canais: [],
    Impressoras: [],
    Produção: [],
    Vendas: [],
    Clientes: [],
  };
  const product: any = {
    Nome: "Teste",
    SKU: "A",
    Categoria: "A",
    Custo: 25,
    Preço: 50,
    Horas: 0,
    Embalagem: 0,
    Acessórios: 0,
    Estado: "Ativo",
    Preços: [],
    Fotos: [],
    Composição: [
      { Filamento: "f0", Peso: 195, Perda: 5 },
      { Filamento: "f1", Peso: 100, Perda: 5 },
    ],
    Precificação: { modo: "Automático", margem: 40 },
  };
  const save = (kind, row, id?) => apply(d, { kind, row, id }, "teste");
  return { d, product, save };
}
test("Margem de 40%, 305 g e arredondamento sem duplicar perdas", () => {
  const { d, product, save } = setup();
  const q = pricing(d, product);
  assert.deepEqual(
    [q.calculated, q.profit, q.margin, q.suggested, q.waste, q.minimum],
    [30.5, 19.5, 39, 50.84, 1, 30.5],
  );
  assert.notEqual(q.margin, q.markup);
  save("Produtos", product);
  assert.equal(d.Produtos[0].Custo, 30.5);
  assert.equal(d.Produtos[0].Preço, 50);
  product.Composição[0].Peso = 95;
  product.Composição[1].Perda = 10;
  assert.equal(pricing(d, product).cost, 21);
  product.Composição.pop();
  assert.equal(pricing(d, product).cost, 10);
  product.Preço = 9;
  assert(pricing(d, product).margin < 0);
});
test("Energia, desgaste, rateio, canal e fórmulas publicadas", () => {
  const { d, product, save } = setup();
  d.Impressoras = [{ id: 90, Watts: 500, Valor: 1920, VidaAnos: 1 }];
  d.Canais = [{ id: 91, Percentual: 10 }];
  d.Licenças = [{ id: 92, Valor: 100 }];
  Object.assign(d.Regras[0].p, {
    tarifa: 1,
    imposto: 5,
    taxa: 20,
    licenca: 10,
  });
  Object.assign(product, {
    Horas: 2,
    Embalagem: 2,
    Acessórios: 1,
    Licença: 92,
  });
  Object.assign(product.Precificação, {
    canal: 91,
    impressora: 90,
    unidades: 100,
  });
  const q = pricing(d, product);
  assert.deepEqual(
    [q.cost, q.fees, q.tax, q.minimum, q.suggested],
    [37.5, 5, 2.5, 44.12, 83.34],
  );
  save("Produtos", product);
  save("Regras", { p: d.Regras[0].p, f: { ...formulas, energia: "0" } });
  assert.equal(d.Produtos[0].Custo, 36.5);
  save(
    "Licenças",
    {
      id: 92,
      Valor: 200,
      Nome: "Comercial",
      Autorização: "Sim",
      Tipo: "Comercial",
      Aquisição: "2026-01-01",
      Comprovantes: [],
    },
    92,
  );
  assert.equal(d.Produtos[0].Custo, 37.5);
});
test("Zero explícito, custos ausentes, referências e margem impossível", () => {
  const { d, product, save } = setup();
  for (const invalid of ["", null, undefined])
    assert.throws(
      () => save("Produtos", { ...product, Embalagem: invalid }),
      /Embalagem/,
    );
  assert.throws(() =>
    pricing(d, {
      ...product,
      Precificação: { modo: "Automático", margem: 100 },
    }),
  );
  assert.throws(() =>
    pricing(d, {
      ...product,
      Precificação: { modo: "Automático", margem: 40, canal: 999 },
    }),
  );
  assert.equal(policy(d, { id: 1 }).manual, true);
  d.Filamentos.forEach((t) => (t.Valor = 0));
  assert.equal(pricing(d, product).cost, 0);
});
test("Reajuste seletivo e em massa mantém preço livre, custo manual e vendas anteriores", () => {
  const { d, product, save } = setup();
  const automatic = { ...product.Precificação, seguir: true };
  save("Produtos", { ...product, Precificação: automatic });
  const a = d.Produtos[0];
  save("Produtos", { ...product, SKU: "B" });
  const b = d.Produtos[0];
  save("Produtos", {
    ...product,
    SKU: "C",
    Precificação: { modo: "Manual", margem: 40, manual: true },
  });
  const c = d.Produtos[0];
  d.Clientes.push({ id: 20 });
  d.Canais.push({ id: 21, Percentual: 0 });
  save("Estoque", { Item: a.id, Motivo: "Entrada", Quantidade: 1 });
  save("Vendas", {
    Cliente: 20,
    Canal: 21,
    Data: "2026-02-01",
    Pagamento: "Pix",
    Financeiro: "Pago",
    Entrega: "Entregue",
    Estado: "Venda",
    Itens: [{ Produto: a.id, Unitário: a.Preço, Quantidade: 1 }],
  });
  const sale = structuredClone(d.Vendas);
  const edit = (Valor, Atualizar?) =>
    save("Filamentos", { ...d.Filamentos[0], Valor, Atualizar }, 1);
  edit(120, { ids: [a.id], precos: false });
  assert.deepEqual(
    [a.Custo, a.Preço, b.Custo, b.RevisarPreço],
    [34.5, 50.84, 30.5, true],
  );
  edit(130);
  assert.deepEqual(
    [a.Custo, a.Preço, b.Custo, b.Preço, c.Custo, c.Preço],
    [36.5, 60.84, 36.5, 50, 25, 50],
  );
  assert.deepEqual(d.Vendas, sale);
  assert.equal(sale[0].Itens[0].Custo, 30.5);
});
