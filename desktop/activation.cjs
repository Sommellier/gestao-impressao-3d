// O lançador instalado permanece intacto. A confirmação troca um único ponteiro.
const fs = require("node:fs");
const { join } = require("node:path");
const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
function journal(home) {
  const file = join(home, "gestao.db.updates");
  const read = () => {
    const state = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : {};
    return {
      enabled: false,
      automatic: false,
      history: [],
      ...(typeof state === "boolean" ? { enabled: state } : state),
    };
  };
  function write(changes) {
    const temp = file + "." + randomUUID();
    const state = { ...read(), ...changes };
    fs.writeFileSync(temp, JSON.stringify(state), {
      flag: "wx",
      mode: 0o600,
      flush: true,
    });
    fs.renameSync(temp, file);
    return state;
  }
  function record(event, changes = {}) {
    const entry = { date: new Date().toISOString(), ...event };
    return write({
      ...changes,
      history: [entry, ...read().history].slice(0, 50),
    });
  }
  return { read, write, record };
}
function folder(home, target) {
  assert(
    /^v\d+\.\d+\.\d+-[a-zA-Z0-9]+$/.test(target.dir) &&
      target.dir.startsWith("v" + target.version + "-"),
  );
  return join(home, "Atualizacoes", target.dir);
}
function executable(home, target) {
  return join(
    folder(home, target),
    "app",
    process.platform === "win32" ? "Gestao3D.exe" : "gestao3d",
  );
}
// Somente diretórios de preparação conhecidos e sem banco de recuperação.
function discard(home, target) {
  const { active, pending } = journal(home).read();
  const path = folder(home, target);
  if (
    [active, pending].some((item) => item?.dir === target.dir) ||
    fs.existsSync(join(path, "previous.db"))
  )
    return;
  try {
    fs.rmSync(path, { force: true, recursive: true });
  } catch (error) {
    console.warn(JSON.stringify({ event: "update-cleanup", code: error.code }));
  }
}
function activation(home) {
  const log = journal(home),
    db = join(home, "gestao.db");
  function begin(target) {
    assert(!log.read().pending);
    assert(fs.statSync(executable(home, target)).isFile());
    const pending = { ...target, owner: process.pid, token: randomUUID() };
    const root = folder(home, target);
    assert(fs.existsSync(join(root, "snapshot.db")));
    for (const suffix of ["-wal", "-shm", "-journal"])
      assert(!fs.existsSync(db + suffix));
    log.write({ pending, preparing: null });
    fs.renameSync(db, join(root, "previous.db"));
    fs.renameSync(join(root, "snapshot.db"), db);
    return pending;
  }
  function rollback(reason) {
    const pending = log.read().pending;
    if (!pending) return;
    const dir = folder(home, pending),
      original = join(dir, "previous.db");
    if (fs.existsSync(original)) {
      for (const suffix of ["-wal", "-shm", "-journal", ""]) {
        if (fs.existsSync(db + suffix))
          fs.renameSync(
            db + suffix,
            join(dir, "failed-" + randomUUID() + suffix),
          );
      }
      fs.renameSync(original, db);
    }
    log.record(
      { version: pending.version, status: "Falha", message: reason },
      { pending: null, automatic: false },
    );
    discard(home, pending);
  }
  function confirm(version, token) {
    const { pending } = log.read();
    assert(pending && pending.token === token && pending.version === version);
    const { dir, kind } = pending;
    log.record(
      { version, status: "Concluída", message: "Atualização concluída" },
      {
        active: { version, dir, kind },
        pending: null,
        latest: null,
        installedAt: new Date().toISOString(),
      },
    );
    try {
      fs.unlinkSync(join(folder(home, pending), "previous.db"));
    } catch {}
  }
  return { begin, rollback, confirm };
}
module.exports = { discard, journal, folder, executable, activation };
