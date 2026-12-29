import { DatabaseSync } from "node:sqlite";
import { existsSync, renameSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
process.umask(0o077);
let [mode, path] = process.argv.slice(2),
  live = process.env.DB || "data/gestao.db";
if (!["backup", "restore"].includes(mode) || !path)
  throw Error("Use node backup.ts backup|restore arquivo.db");
let [source, target] = mode === "backup" ? [live, path] : [path, live];
if (
  !existsSync(source) ||
  resolve(source) === resolve(target) ||
  existsSync(target)
)
  throw Error(
    "Origem ausente ou destino existente. A restauração exige destino novo.",
  );
mkdirSync("data", { recursive: true });
function verify(file: string) {
  let db = new DatabaseSync(file, { readOnly: true });
  if (
    db.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok" ||
    ![1, 2, 3].includes(
      Number(db.prepare("PRAGMA user_version").get()?.user_version),
    )
  )
    throw Error("Banco incompatível");
  db.prepare("SELECT login FROM accounts").all();
  db.prepare("SELECT token FROM requests LIMIT 1").get();
  let data = JSON.parse(
    String(db.prepare("SELECT body FROM state WHERE id=1").get()?.body),
  );
  if (!Array.isArray(data.Estoque) || !Array.isArray(data.Vendas))
    throw Error("Dados inválidos");
  return db;
}
let db = verify(source),
  temp = target + "." + randomUUID();
db.prepare("VACUUM INTO ?").run(temp);
db.close();
verify(temp).close();
renameSync(temp, target);
console.log("Banco verificado", target);
