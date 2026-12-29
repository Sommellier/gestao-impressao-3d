import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdtempSync } from "node:fs";
import { scryptSync, randomUUID } from "node:crypto";
import { appearanceStore } from "../../src/services/appearance-store.ts";
import { schemas } from "../../src/domain/model.ts";
import { defaults, formulas } from "../../src/modules/precificacao/price.ts";
const file = mkdtempSync("/tmp/gestao-ci-") + "/fixture.db";
const db = new DatabaseSync(file);
for (const n of [1, 2])
  db.exec(readFileSync("database/migrations/00" + n + ".sql", "utf8"));
appearanceStore(db);
const data = {
  ...Object.fromEntries(Object.keys(schemas).map((k) => [k, []])),
  Regras: [{ id: 1, p: defaults, f: formulas }],
  seq: 100,
  Auditoria: [],
};
db.prepare("insert into state values(1,0,?)").run(JSON.stringify(data));
const salt = randomUUID();
db.prepare("insert into accounts values('teste','Admin',?,?)").run(
  salt,
  scryptSync(randomUUID(), salt, 64),
);
db.close();
console.log(file);
