import { _electron } from "playwright";
import { mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { program } from "../../src/config/program.ts";
const path = resolve(process.argv[2]);
const dir = mkdtempSync("/tmp/gestao-import-");
const env = {
  ...process.env,
  XDG_DATA_HOME: dir,
  XDG_CONFIG_HOME: join(dir, "config"),
  XDG_CACHE_HOME: join(dir, "cache"),
};
const app = await _electron.launch({
  executablePath: resolve(process.argv[3]),
  env,
  timeout: 60000,
});
try {
  const p = await app.firstWindow({ timeout: 60000 });
  p.setDefaultTimeout(10000);
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({
      filePaths: [file],
      canceled: false,
    });
  }, path);
  await p.getByText("Migrar instalação ou restaurar backup").click();
  await p.getByRole("button", { name: "Escolher arquivo e restaurar" }).click();
  await p.getByRole("heading", { name: "Entrar" }).waitFor();
  assert.equal(await p.getByText("Nome completo").count(), 0);
  assert.equal(await p.title(), program.name);
} finally {
  await app.close();
}
const a = new DatabaseSync(path, { readOnly: true }),
  b = new DatabaseSync(join(dir, program.id, "gestao.db"), { readOnly: true });
for (const table of [
  "accounts",
  "state",
  "product_files",
  "requests",
  "appearance",
]) {
  const cols = table === "accounts" ? "login,role,hash,salt" : "*";
  const sql = "select " + cols + " from " + table + " order by rowid";
  assert.deepEqual(a.prepare(sql).all(), b.prepare(sql).all());
}
a.close();
b.close();
console.log("Importação via assistente verificada nas cinco tabelas antigas");
