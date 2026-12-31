import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import {
  activation,
  journal,
  folder,
  executable,
} from "../../desktop/activation.cjs";
import { launcher } from "../../desktop/launcher.cjs";
import { checkSpace } from "../../src/services/installer.ts";
import { updateCenter } from "../../src/services/update-center.ts";
import { program } from "../../src/config/program.ts";

test("Espaço insuficiente interrompe a preparação", () => {
  assert.throws(
    () => checkSpace(".", 5000, 1000, { bavail: 1, bsize: 4096 } as any),
    /Espaço insuficiente/,
  );
});
test("Reabertura após interrupção descarta a migração incompleta", () => {
  const home = mkdtempSync("/tmp/update-recovery-"),
    target = { version: "9.0.0", dir: "v9.0.0-test", kind: "deb" };
  const db = join(home, "gestao.db");
  mkdirSync(join(folder(home, target), "app"), { recursive: true });
  writeFileSync(executable(home, target), "fixture");
  writeFileSync(db, "original");
  writeFileSync(join(folder(home, target), "snapshot.db"), "copy");
  const transaction = activation(home);
  const pending = transaction.begin(target);
  assert.throws(() => transaction.begin(target));
  assert.throws(() => transaction.confirm(target.version, "invalid"));
  writeFileSync(db, "incomplete");
  journal(home).write({ pending: { ...pending, owner: 2147483647 } });
  assert(launcher({}, home, program).start());
  assert.equal(readFileSync(db, "utf8"), "original");
  assert.equal(journal(home).read().history[0].status, "Falha");
  assert(!journal(home).read().pending);
});
test("Preferências antigas, autorização, concorrência e versão atual", async () => {
  const home = mkdtempSync("/tmp/update-center-"),
    file = join(home, "gestao.db"),
    original = process.cwd();
  writeFileSync(file, "test");
  writeFileSync(file + ".updates", "true");
  writeFileSync(join(home, "repository.txt"), "Sommellier/gestao-impressao-3d");
  const fetch = globalThis.fetch;
  try {
    process.chdir(home);
    globalThis.fetch = async () =>
      Response.json({ tag_name: "v" + program.version });
    const center = updateCenter(file, {}, {}),
      allowed = () => true;
    assert(center.preferences({}, false).enabled);
    assert.throws(() => center.preferences({ automatic: true }, false));
    await assert.rejects(center.run("9.0.0", () => false));
    const first = center.run(undefined, allowed);
    await assert.rejects(center.run("9.0.0", allowed), /andamento/);
    assert.equal((await first).message, "Seu sistema está atualizado");
    assert(center.preferences({}, false).checkedAt);
  } finally {
    globalThis.fetch = fetch;
    process.chdir(original);
  }
});
