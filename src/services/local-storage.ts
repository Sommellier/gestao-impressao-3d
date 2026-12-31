import { migrateCatalog } from "../domain/catalog.ts";
import { DatabaseSync } from "node:sqlite";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  unlinkSync,
  renameSync,
} from "node:fs";
import { join, dirname, basename } from "node:path";
import {
  randomBytes,
  randomUUID,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import JSZip from "jszip";
import { ensure } from "../domain/model.ts";
import { initial } from "../modules/configuracoes/theme.ts";
import { program } from "../config/program.ts";

import { migrateFilaments } from "../domain/filaments.ts";
function upgradeState(db: DatabaseSync, v: number) {
  const record = db.prepare("SELECT body FROM state WHERE id=1").get();
  if (record) {
    const d = JSON.parse(String(record.body));
    if (v < 4) migrateFilaments(d);
    migrateCatalog(d);
    if (JSON.stringify(d) !== record.body)
      db.prepare("UPDATE state SET body=? WHERE id=1").run(JSON.stringify(d));
  }
}
export const schemaVersion = 5;
export function migrate(db: DatabaseSync, filename: string) {
  const v = Number(db.prepare("pragma user_version").get()?.user_version);
  ensure(
    v <= schemaVersion,
    "Versão mais recente do banco. Atualize o programa.",
  );
  if (v > 0 && v < schemaVersion) {
    const path =
      filename + ".antes-v" + schemaVersion + "-" + randomUUID() + ".db";
    db.prepare("VACUUM INTO ?").run(path);
    const check = new DatabaseSync(path, { readOnly: true });
    try {
      ensure(
        check.prepare("pragma integrity_check").get()?.integrity_check === "ok",
        "Falha na cópia de atualização",
      );
    } finally {
      check.close();
    }
  }
  if (v < schemaVersion) {
    db.exec("BEGIN IMMEDIATE");
    try {
      for (let n = v + 1; n <= schemaVersion; n++)
        db.exec(readFileSync("database/migrations/00" + n + ".sql", "utf8"));
      upgradeState(db, v);
      ensure(
        db.prepare("pragma integrity_check").get()?.integrity_check === "ok",
        "Falha ao validar migração",
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
  db.exec("PRAGMA trusted_schema=OFF;PRAGMA busy_timeout=5000");
}
const header = Buffer.from("G3BACK01");
function decrypt(bytes: Buffer, key: string) {
  if (bytes.subarray(0, 16).toString() === "SQLite format 3\0") return bytes;
  ensure(
    bytes.subarray(0, 8).equals(header) && /^[0-9a-f]{64}$/i.test(key),
    "Backup inválido ou chave ausente.",
  );
  try {
    const cipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(key, "hex"),
      bytes.subarray(8, 20),
    );
    cipher.setAuthTag(bytes.subarray(20, 36));
    return Buffer.concat([cipher.update(bytes.subarray(36)), cipher.final()]);
  } catch {
    throw Error("Chave incorreta ou arquivo adulterado.");
  }
}
function verify(copy: DatabaseSync) {
  copy.exec("PRAGMA trusted_schema=OFF");
  const version = Number(
    copy.prepare("pragma user_version").get()?.user_version,
  );
  ensure(
    version >= 1 &&
      version <= schemaVersion &&
      copy.prepare("pragma integrity_check").get()?.integrity_check === "ok",
    "Banco incompatível ou corrompido.",
  );
  ensure(
    !copy
      .prepare(
        "select 1 from sqlite_master where type in ('trigger','view') or upper(sql) like 'CREATE VIRTUAL%'",
      )
      .get(),
  );
  const row = copy.prepare("SELECT body FROM state WHERE id=1").get();
  const d = JSON.parse(String(row?.body));
  ensure(
    [
      "Produtos",
      "Vendas",
      "Estoque",
      "Filamentos",
      "Produção",
      "Regras",
      "Clientes",
      "Licenças",
      "Auditoria",
      "Canais",
    ].every((k) => Array.isArray(d[k])) &&
      d.Regras.length &&
      Number.isSafeInteger(d.seq),
    "Cadastro incompleto.",
  );
  ensure(
    copy.prepare("select 1 from accounts where role='Admin'").get(),
    "A cópia não contém administrador.",
  );
  if (version >= 3) {
    const pref = copy.prepare("SELECT body FROM preferences WHERE id=1").get();
    ensure(pref && JSON.parse(String(pref.body)), "Configurações ausentes.");
    const logins = copy
      .prepare(
        "SELECT role,login,algorithm,salt,length(hash) bytes FROM accounts",
      )
      .all();
    ensure(
      logins.every(
        (a) =>
          ["Admin", "Operação", "Consulta"].includes(String(a.role)) &&
          typeof a.login === "string" &&
          typeof a.salt === "string" &&
          ((a.algorithm === "argon2id" && a.bytes === 32) ||
            (a.algorithm === "scrypt" && a.bytes === 64)),
      ),
      "Conta local inconsistente.",
    );
  }
  if (version >= 2) {
    const files = copy
      .prepare("select product,name,length(content) size from product_files")
      .all();
    ensure(
      files.every(
        (f) =>
          /^[^/\\:\x00-\x1f]+\.(stl|3mf)$/i.test(String(f.name)) &&
          d.Produtos.some(
            (p) => p.id === f.product && p.Arquivo?.tamanho === f.size,
          ),
      ) && d.Produtos.filter((p) => p.Arquivo).length === files.length,
      "Arquivos de impressão inconsistentes.",
    );
  }
  return version;
}
export function backups(db: DatabaseSync, filename: string) {
  const home = dirname(filename),
    settings = filename + ".backup.json",
    secret = filename + ".key";
  const config = () =>
    existsSync(settings)
      ? JSON.parse(readFileSync(settings, "utf8"))
      : { directory: join(home, "Backups"), auto: true, hour: 20 };
  const temp = () => join(home, "." + randomUUID() + ".db");
  function key() {
    if (!existsSync(secret))
      writeFileSync(secret, randomBytes(32).toString("hex"), {
        mode: 0o600,
        flag: "wx",
      });
    const k = readFileSync(secret, "utf8");
    ensure(/^[a-f0-9]{64}$/.test(k));
    return k;
  }
  function log(kind: string, path: string) {
    db.prepare("insert into backup_log(created,kind,path) values(?,?,?)").run(
      new Date().toISOString(),
      kind,
      path,
    );
  }
  function status() {
    return {
      ...config(),
      file: filename,
      history: db
        .prepare("select * from backup_log order by id desc limit 100")
        .all(),
    };
  }
  function configure(auto: boolean, hour: number, directory?: string) {
    ensure(
      typeof auto === "boolean" &&
        Number.isInteger(hour) &&
        hour >= 0 &&
        hour < 24,
    );
    const next = { auto, hour, directory: directory || config().directory };
    writeFileSync(settings, JSON.stringify(next), { mode: 0o600 });
    return status();
  }
  function snapshot() {
    const f = temp();
    try {
      db.prepare("vacuum into ?").run(f);
      const copy = new DatabaseSync(f, { readOnly: true });
      try {
        verify(copy);
      } finally {
        copy.close();
      }
      return readFileSync(f);
    } finally {
      if (existsSync(f)) unlinkSync(f);
    }
  }
  function save(kind = "Manual") {
    const folder = config().directory;
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    const dest = join(
      folder,
      "gestao-" +
        program.version +
        "-" +
        new Date().toISOString().replace(/[:.]/g, "-") +
        "-" +
        randomUUID().slice(0, 6) +
        ".g3backup",
    );
    const nonce = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", Buffer.from(key(), "hex"), nonce);
    const plain = snapshot();
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    const tmp = dest + ".tmp";
    writeFileSync(
      tmp,
      Buffer.concat([header, nonce, cipher.getAuthTag(), body]),
      { flag: "wx", mode: 0o600 },
    );
    if (kind === "Antes da atualização") {
      ensure(
        decrypt(readFileSync(tmp), key()).equals(plain),
        "Falha ao conferir backup de atualização.",
      );
    }
    renameSync(tmp, dest);
    log(kind, dest);
    return status();
  }
  function restore(bytes: Buffer, pass: string, first = false) {
    const path = temp();
    const decoded = decrypt(
      bytes,
      pass.trim() || (existsSync(secret) ? key() : ""),
    );
    writeFileSync(path, decoded, { flag: "wx", mode: 0o600 });
    const src = new DatabaseSync(path, { readOnly: true });
    try {
      const v = verify(src);
      const tables = ["state", "accounts", "requests"];
      if (v >= 2) tables.push("product_files");
      if (v >= 3) tables.push("preferences");
      if (
        src.prepare("select 1 from sqlite_master where name='appearance'").get()
      )
        tables.push("appearance");
      if (!first) save("Antes da restauração");
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const table of [
          "state",
          "accounts",
          "requests",
          "product_files",
          "appearance",
          "preferences",
        ])
          db.exec("DELETE FROM " + table);
        for (const t of tables) {
          const cols = db
            .prepare("pragma table_info(" + t + ")")
            .all()
            .map((x) => x.name)
            .filter(
              (n) =>
                !(
                  t === "accounts" &&
                  v < 3 &&
                  ["fullname", "recovery", "algorithm"].includes(String(n))
                ),
            );
          const stmt = db.prepare(
            "insert into " +
              t +
              "(" +
              cols.join() +
              ") values(" +
              cols.map(() => "?").join() +
              ")",
          );
          for (const row of src
            .prepare("select " + cols.join() + " from " + t)
            .iterate())
            stmt.run(...cols.map((k) => row[String(k)]));
        }
        db.prepare("insert or ignore into preferences values(1,'{}')").run();
        db.prepare(
          "insert or ignore into appearance(id,revision,body) values(1,0,?)",
        ).run(JSON.stringify(initial));
        if (v < schemaVersion) upgradeState(db, v);
        log("Restaurado", "Banco local");
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } finally {
      src.close();
      unlinkSync(path);
    }
  }
  let last = "";
  function tick() {
    try {
      if (!db.prepare("select 1 from accounts").get()) return;
      const c = config();
      const now = new Date();
      const stamp = now.toLocaleDateString("sv-SE");
      if (!c.auto || last === stamp) return;
      const previous = db
        .prepare(
          "select created from backup_log where kind='Automático' order by id desc limit 1",
        )
        .get();
      if (
        previous &&
        new Date(String(previous.created)).toLocaleDateString("sv-SE") === stamp
      ) {
        last = stamp;
        return;
      }
      if (
        now.getHours() >= c.hour ||
        (previous &&
          Date.now() - Date.parse(String(previous.created)) > 86400000)
      ) {
        save("Automático");
        last = stamp;
      }
    } catch {
      last = new Date().toLocaleDateString("sv-SE");
      log("Falha automática", "Verifique espaço e permissões da pasta");
    }
  }
  async function attachments() {
    const zip = new JSZip();
    const d = JSON.parse(
      String(db.prepare("select body from state").get()?.body),
    );
    for (const row of db.prepare("select * from product_files").iterate())
      zip.file(
        "modelos/" + row.product + "-" + basename(String(row.name)),
        row.content as Uint8Array,
      );
    for (const [table, k] of [
      ["Produtos", "Fotos"],
      ["Coleções", "Capa"],
      ["Licenças", "Comprovantes"],
    ])
      for (const row of d[table] || [])
        for (const [i, url] of (row[k] || []).entries())
          zip.file(
            table + "/" + row.id + "-" + i + ".webp",
            Buffer.from(url.split(",")[1], "base64"),
          );
    const theme = JSON.parse(
      String(db.prepare("select body from appearance").get()?.body),
    );
    for (const k of ["logo", "icon", "favicon"])
      if (theme[k])
        zip.file(
          "empresa/" + k + ".png",
          Buffer.from(theme[k].split(",")[1], "base64"),
        );
    return zip.generateAsync({ type: "nodebuffer" });
  }
  return { status, key, save, snapshot, restore, configure, tick, attachments };
}
