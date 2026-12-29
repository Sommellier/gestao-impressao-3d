import { DatabaseSync } from "node:sqlite";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { migrate, backups } from "../local-storage.ts";
import { accounts } from "../local-auth.ts";
import { appearanceStore } from "../appearance-store.ts";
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
for (const dir of ["linux", "win32"]) {
  const out = ".build/" + dir + "/resources/app";
  const paths = readdirSync(out, { recursive: true, encoding: "utf8" });
  assert(!paths.some((f) => /\.(db|sqlite|3mf|stl|g3backup|env|key)$/.test(f)));
  for (const f of [
    "main.cjs",
    "public/app.js",
    "public/index.html",
    "server.cjs",
  ]) {
    const payload = readFileSync(join(out, f), "utf8");
    assert(
      !/\/home\/[^/]+\/Documentos|BEGIN PRIVATE KEY/i.test(payload),
    );
  }
}
a.db.close();
b.db.close();
original.close();
console.log(
  "Migração de dados e senha, atualização repetida, isolamento, recuperação, cópias protegidas, anexos e pacotes limpos OK",
);
