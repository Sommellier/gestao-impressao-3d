import { apply } from "../../src/domain/operations.ts";
import { defaults, formulas } from "../../src/modules/precificacao/price.ts";
import { DatabaseSync } from "node:sqlite";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { migrate, backups } from "../../src/services/local-storage.ts";
import { accounts } from "../../src/services/local-auth.ts";
import { appearanceStore } from "../../src/services/appearance-store.ts";
import { randomUUID, scryptSync } from "node:crypto";
import JSZip from "jszip";
const source = process.argv[2];
assert(
  source && existsSync(source),
  "Informe o caminho de um backup anterior.",
);
const original = new DatabaseSync(source, { readOnly: true });
const create = (migrated = false) => {
  const root = mkdtempSync(join(tmpdir(), "g3-integration-"));
  const file = join(root, "gestao.db");
  if (migrated) copyFileSync(source, file);
  const db = new DatabaseSync(file);
  migrate(db, file);
  appearanceStore(db);
  return { db, file, backup: backups(db, file), root };
};
const a = create(true),
  b = create();
function same(db: DatabaseSync) {
  for (const table of [
    "state",
    "requests",
    "accounts",
    "appearance",
    "product_files",
  ]) {
    const cols = table === "accounts" ? "login,role,salt,hash" : "*";
    const sql = "select " + cols + " from " + table + " order by rowid";
    assert.deepEqual(db.prepare(sql).all(), original.prepare(sql).all());
  }
  assert.equal(
    db.prepare("pragma integrity_check").get().integrity_check,
    "ok",
  );
}
same(a.db);
migrate(a.db, a.file);
same(a.db);
assert.equal(
  readdirSync(a.root).filter((f) => f.includes("antes-v")).length,
  1,
);
assert.equal(b.db.prepare("select count(*) n from accounts").get().n, 0);
const pass = randomUUID();
b.db
  .prepare(
    "insert into accounts(login,role,salt,hash) values('teste','Admin','123456789',?)",
  )
  .run(scryptSync(pass, "123456789", 64));
const auth = accounts(b.db);
auth.verify("teste", pass);
assert.equal(
  b.db.prepare("select algorithm from accounts").get().algorithm,
  "argon2id",
);
const code = auth.issue("teste");
auth.recover({ Login: "teste", Senha: pass, Confirmação: pass, code });
assert.throws(() =>
  auth.recover({ Login: "teste", Senha: pass, Confirmação: pass, code }),
);
b.backup.restore(readFileSync(source), "", true);
same(b.db);
const saved = a.backup.save();
const bytes = readFileSync(saved.history[0].path);
assert(!bytes.includes(Buffer.from("SQLite format 3")));
const tampered = Buffer.from(bytes);
tampered[tampered.length - 1] ^= 1;
assert.throws(() => b.backup.restore(tampered, a.backup.key()));
assert.throws(() => b.backup.restore(bytes, b.backup.key()));
same(b.db);
b.db.prepare("update state set revision=revision+1").run();
b.backup.restore(bytes, a.backup.key());
assert(
  b.backup.status().history.some((h) => h.kind === "Antes da restauração"),
);
same(b.db);
a.backup.configure(true, 0);
a.backup.tick();
a.backup.tick();
assert.equal(
  a.backup.status().history.filter((h) => h.kind === "Automático").length,
  1,
);
const exported = await JSZip.loadAsync(await a.backup.attachments());
const count = original.prepare("select count(*) n from product_files").get().n;
assert.equal(
  Object.keys(exported.files).filter((f) => /\.(stl|3mf)$/i.test(f)).length,
  count,
);
a.db.close();
b.db.close();
original.close();
console.log(
  "Migração de dados e senha, atualização repetida, isolamento, recuperação, cópias protegidas, anexos OK",
);

// Mesmo formato da versão anterior, apenas com produtos fictícios.
const previousFile = join(mkdtempSync(join(tmpdir(), "g3-legacy-")), "old.db");
const previous = new DatabaseSync(previousFile);
for (const n of [1, 2, 3])
  previous.exec(readFileSync("database/migrations/00" + n + ".sql", "utf8"));
const originalPart = {
  id: 1,
  SKU: "T",
  Nome: "Teste",
  Marca: "M",
  Material: "PLA",
  Cor: "Preto",
  Peso: 95,
  Perda: 5,
  Custo: 12.34,
  Preço: 90,
  Licença: 5,
  Fotos: ["foto"],
};
const payload = {
  Produtos: [originalPart, { ...originalPart, id: 2, Material: "PLA/PETG" }],
  Vendas: [{ Custo: 5 }],
  Produção: [
    {
      id: 9,
      Estado: "Em produção",
      Materiais: [{ Carretel: 3, Previsto: 100, Consumo: 20, Desperdício: 5 }],
    },
  ],
  Filamentos: [
    { id: 3, Restante: 975, Material: "PLA", Marca: "M", Cor: "Preto" },
  ],
};
previous
  .prepare("INSERT INTO state VALUES(1,42,?)")
  .run(JSON.stringify(payload));
migrate(previous, previousFile);
previous.close();
const reopened = new DatabaseSync(previousFile);
migrate(reopened, previousFile);
const migrated = JSON.parse(
  String(reopened.prepare("SELECT body FROM state").get().body),
);
assert.equal(reopened.prepare("PRAGMA user_version").get().user_version, 5);
const { Composição, ...untouched } = migrated.Produtos[0];
assert.deepEqual(untouched, originalPart);
assert.deepEqual(Composição, [
  {
    Filamento: migrated.Filamentos[0].Filamento,
    Material: "PLA",
    Marca: "M",
    Cor: "Preto",
    Peso: 95,
    Perda: 5,
  },
]);
assert(migrated.Produtos[1].Revisar && !migrated.Produtos[1].Composição);
assert.deepEqual(payload.Vendas, migrated.Vendas);
assert.deepEqual(payload.Produção, migrated.Produção);
assert.equal(migrated.Filamentos[0].Reservado, 75);
assert.equal(migrated.Filamentos[0].Restante, 975);
reopened.close();
console.log(
  "Esquema 5, confirmação de materiais ambíguos e reabertura sem repetir baixas OK",
);
const version4File = join(mkdtempSync(join(tmpdir(), "g3-v4-")), "previous.db");
const v4 = new DatabaseSync(version4File);
for (const n of [1, 2, 3, 4])
  v4.exec(readFileSync("database/migrations/00" + n + ".sql", "utf8"));
const part = { Material: "PLA", Cor: "Preto", Marca: "M", Peso: 95, Perda: 5 };
const reel = {
  ...part,
  Original: 1000,
  Restante: 800,
  Reservado: 200,
  Valor: 100,
};
const v4state = {
  Produtos: [
    { id: 1, Composição: [part, { ...part, Marca: "" }] },
    { id: 2, Composição: [{ ...part, Cor: "Azul" }] },
  ],
  Filamentos: [
    { ...reel, id: 10 },
    { ...reel, id: 11 },
    { ...reel, id: 12, Marca: "B" },
  ],
  Estoque: [{ Item: 10, Quantidade: 800 }],
  Produção: [{ Custo: 20 }],
  Vendas: [{ Receita: 80 }],
};
v4.prepare("INSERT INTO state VALUES(1,70,?)").run(JSON.stringify(v4state));
migrate(v4, version4File);
const readState = (db) =>
  JSON.parse(db.prepare("SELECT body FROM state").get().body);
const upgraded = readState(v4);
const [first, second, other] = upgraded.Filamentos;
assert(first.Filamento && first.Filamento === second.Filamento);
assert.notEqual(first.Filamento, other.Filamento);
assert.equal(first.Reservado, 200);
assert.equal(upgraded.Produtos[0].Composição[0].Filamento, first.Filamento);
assert.deepEqual(
  upgraded.Produtos[0].Composição[1],
  v4state.Produtos[0].Composição[1],
);
assert(upgraded.Produtos.every((x) => x.Revisar));
for (const k of ["Estoque", "Produção", "Vendas"])
  assert.deepEqual(upgraded[k], v4state[k]);
v4.close();
const again = new DatabaseSync(version4File);
migrate(again, version4File);
assert.deepEqual(readState(again), upgraded);
again.close();
console.log(
  "Versão 4 → 5 • equivalência, ambiguidades, reservas, histórico e UUID persistente OK",
);

const pricingStore = create();
const priced: any = {
  seq: 10,
  Filamentos: [],
  Produtos: [],
  Regras: [{ id: 1, p: defaults, f: formulas }],
  Estoque: [],
  Vendas: [],
  Produção: [],
  Auditoria: [],
};
function register(kind, row, id?) {
  apply(priced, { kind, row, id }, "integração");
}
register("Filamentos", {
  Código: "Teste",
  Material: "PLA",
  Cor: "Branco",
  Marca: "M",
  Original: 1000,
  Restante: 1000,
  Valor: 100,
  Aquisição: "2026-01-01",
  Situação: "Fechado",
});
const spool = priced.Filamentos[0];
for (const SKU of ["A", "B", "C"])
  register("Produtos", {
    SKU,
    Nome: SKU,
    Categoria: "A",
    Estado: "Ativo",
    Custo: 999,
    Preço: 50,
    Preços: [],
    Fotos: [],
    Horas: 0,
    Embalagem: 0,
    Acessórios: 0,
    Precificação: { modo: "Automático", margem: 40, seguir: SKU !== "B" },
    Composição: [{ Filamento: spool.Filamento, Peso: 195, Perda: 5 }],
  });
const [third, secondProduct, firstProduct] = priced.Produtos;
assert.equal(firstProduct.Custo, 20);
register(
  "Filamentos",
  {
    ...spool,
    Valor: 120,
    Atualizar: { ids: [firstProduct.id, secondProduct.id], precos: true },
  },
  spool.id,
);
pricingStore.db
  .prepare("INSERT INTO state VALUES(1,1,?)")
  .run(JSON.stringify(priced));
pricingStore.db.close();
const restored = new DatabaseSync(pricingStore.file);
const savedPricing = readState(restored);
assert.deepEqual(
  savedPricing.Produtos.map((p) => [p.Custo, p.Preço]),
  [
    [20, 33.34],
    [24, 50],
    [24, 40],
  ],
);
assert.equal(savedPricing.Produtos[0].id, third.id);
assert.equal(savedPricing.Produtos[0].RevisarPreço, true);
assert.equal(savedPricing.Produtos[2].Precificação.seguir, true);
assert.equal(savedPricing.Estoque.length, 1);
restored.close();
console.log(
  "SQLite • custo recalculado no servidor, seleção parcial, margem e preço ajustável OK",
);
