import { suffix } from "../../src/config/artifacts.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, createHash, randomUUID } from "node:crypto";
import { mkdtempSync, writeFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { getBytes, update, newer } from "../../src/services/updates.ts";
import { program } from "../../src/config/program.ts";
import { migrate } from "../../src/services/local-storage.ts";
import { accounts } from "../../src/services/local-auth.ts";
const tmp = mkdtempSync("/tmp/g3-tests-");
test("Versões estáveis e arquitetura", async () => {
  assert(newer("2.10.0", "2.9.9"));
  assert(!newer("1.9.0"));
  assert.throws(() => newer("3.0.0-beta"));
  assert.throws(() => suffix("linux", "arm64", false));
  assert.equal(suffix("win32", "x64", false), "Windows-x64.exe");
  assert.equal(suffix("linux", "x64", true), "Linux-x86_64.AppImage");
  await assert.rejects(getBytes("http://github.com", 12));
  await assert.rejects(getBytes("https://example.org", 12));
});
test("Transação de migração e versões futuras", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("create table preferences(x text)");
  assert.throws(() => migrate(db, tmp + "/db"));
  assert.equal(db.prepare("pragma user_version").get().user_version, 0);
  assert.equal(
    db.prepare("select 1 from sqlite_master where name='state'").get(),
    undefined,
  );
  db.exec("pragma user_version=99");
  assert.throws(() => migrate(db, tmp + "/db"));
  db.close();
});
test("Senha inválida, login, senha curta e conta ausente", () => {
  const db = new DatabaseSync(":memory:");
  migrate(db, tmp + "/db");
  const a = accounts(db),
    Senha = randomUUID(),
    row = {
      Nome: "Teste",
      Login: "teste",
      Perfil: "Admin",
      Senha,
      Confirmação: Senha,
    };
  assert.throws(() => a.add({ ...row, Senha: "1", Confirmação: "1" }));
  a.add(row);
  assert.throws(() => a.verify("teste", randomUUID()));
  assert.throws(() => a.verify("outro", Senha));
  a.verify("teste", Senha);
  db.close();
});
test("Distribuição sintética assinada, indisponibilidade, integridade e cancelamento", async () => {
  const original = process.cwd();
  try {
    process.chdir(tmp);
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    writeFileSync(
      "release.pub",
      publicKey.export({ type: "spki", format: "pem" }),
    );
    const version = "9.0.0",
      name =
        "Gestao3D-" +
        version +
        "-" +
        suffix(process.platform, process.arch, false),
      file = Buffer.from("teste");
    const bytes = Buffer.from(
      JSON.stringify({
        id: program.id,
        version,
        notes: "Teste",
        files: {
          [name]: {
            size: file.length,
            sha256: createHash("sha256").update(file).digest("hex"),
          },
        },
      }),
    );
    const data = {
      latest: Buffer.from(JSON.stringify({ tag_name: "v" + version })),
      "release.json": bytes,
      "release.sig": sign(null, bytes, privateKey),
      [name]: file,
    };
    const read = async (url: string) => data[url.split("/").pop()!];
    let saved = 0;
    await assert.rejects(
      update(
        "demo/app",
        tmp,
        () => ++saved,
        version,
        async (url) => {
          if (url.endsWith(name)) throw Error("conexão interrompida");
          return read(url);
        },
      ),
      /conexão interrompida/,
    );
    const run = (save = () => ++saved) =>
      update("demo/app", tmp, save, version, read);
    await assert.rejects(
      update(
        "demo/app",
        tmp,
        () => {},
        version,
        async () => {
          throw Error("offline");
        },
      ),
    );
    await assert.rejects(
      run(() => {
        throw Error("backup");
      }),
    );
    assert(
      !readdirSync("Atualizacoes", { recursive: true }).some((x) =>
        String(x).endsWith(".deb"),
      ),
    );
    await run();
    data[name] = file.subarray(1);
    await assert.rejects(run());
    data[name] = Buffer.alloc(file.length);
    await assert.rejects(run());
    data[name] = file;
    data["release.sig"][0] ^= 1;
    await assert.rejects(run());
    data.latest = Buffer.from('{"tag_name":"v1.0.0"}');
    await assert.rejects(run());
    assert.equal(saved, 1);
  } finally {
    process.chdir(original);
  }
});

test("Identificadores e recuperação de contas locais", () => {
  const db = new DatabaseSync(":memory:");
  migrate(db, tmp + "/conta.db");
  const auth = accounts(db),
    secret = randomUUID();
  const user = {
    Nome: "Teste",
    Login: "operador",
    Perfil: "Operação",
    Senha: secret,
    Confirmação: secret,
  };
  for (const Login of ["", "nome com espaço", "conta'", "a".repeat(51)])
    assert.throws(() => auth.add({ ...user, Login }));
  auth.add(user);
  const record = db
    .prepare("select algorithm,role,length(hash) bytes from accounts")
    .get();
  assert.equal(record.algorithm, "argon2id");
  assert.equal(record.bytes, 32);
  assert.equal(record.role, "Operação");
  assert.throws(() => auth.add({ ...user, Perfil: "Admin" }));
  assert.equal(
    db.prepare("select count(*) n from accounts where role='Admin'").get().n,
    0,
  );
  db.close();
});
test("Origem da versão, arquitetura e versão estável", async () => {
  let calls = 0;
  const read = async () => {
    calls++;
    return Buffer.from('{"tag_name":"v8.0.0","prerelease":true}');
  };
  for (const repo of ["", "https://example.org", "org/repo/extra"])
    await update(repo, tmp, () => {}, undefined, read);
  assert.equal(calls, 0);
  await assert.rejects(update("demo/app", tmp, () => {}, undefined, read));
  assert.equal(calls, 1);
  assert.throws(() => suffix("darwin", "x64", false));
});

import { ReleaseNotFound } from "../../src/services/updates.ts";
test("Consulta sem release estável preserva o uso local e não inicia a instalação", async () => {
  const unavailable = async () => {
    throw new ReleaseNotFound();
  };
  const never = () => assert.fail("Backup inesperado");
  const response = await update("demo/app", tmp, never, undefined, unavailable);
  assert.match(response.message, /Nenhuma versão estável/);
  await assert.rejects(
    update("demo/app", tmp, never, "9.0.0", unavailable),
    ReleaseNotFound,
  );
});
