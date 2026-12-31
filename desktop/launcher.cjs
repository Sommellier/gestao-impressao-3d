const { spawn } = require("node:child_process");
const { join, resolve } = require("node:path");
const { existsSync } = require("node:fs");
const {
  discard,
  journal,
  executable,
  activation,
} = require("./activation.cjs");

function launch(home, target, token) {
  return startProcess(executable(home, target), home, target.kind, token);
}
function startProcess(file, home, kind, token) {
  const env = { ...process.env, GESTAO_PACKAGE: kind };
  for (const name of [
    "APPIMAGE",
    "APPDIR",
    "ELECTRON_RUN_AS_NODE",
    "NODE_OPTIONS",
    "NODE_PATH",
    "GESTAO_TRIAL",
  ])
    delete env[name];
  if (token) env.GESTAO_TRIAL = token;

  if (!existsSync(file)) throw Error("Instalação incompleta.");
  return spawn(file, [], { env, cwd: home, detached: true, stdio: "ignore" });
}
function launcher(app, home, program) {
  const store = journal(home),
    transaction = activation(home);
  const token = process.env.GESTAO_TRIAL;
  delete process.env.GESTAO_TRIAL;
  let trial = false;
  function start() {
    const { pending, active, preparing } = store.read();
    if (preparing && !pending) {
      if (preparing.dir) discard(home, preparing);
      store.record(
        {
          version: preparing.version,
          status: "Falha",
          message: "Preparação interrompida. Versão anterior mantida.",
        },
        { preparing: null, automatic: false },
      );
    }
    if (pending) {
      if (
        token === pending.token &&
        pending.version === program.version &&
        resolve(process.execPath) === resolve(executable(home, pending))
      ) {
        trial = true;
        return true;
      }
      try {
        process.kill(pending.owner, 0);
        app.quit();
        return false;
      } catch {}
      transaction.rollback(
        "Instalação interrompida. Versão anterior restaurada.",
      );
    }
    if (token) throw Error("Versão não reconhecida.");
    if (
      active &&
      active.version.localeCompare(program.version, "en", { numeric: true }) > 0
    ) {
      app.releaseSingleInstanceLock();
      const child = launch(home, active);
      child.once("error", () => app.exit(1));
      child.once("spawn", () => {
        child.unref();
        app.exit(0);
      });
      return false;
    }
    return true;
  }
  function confirm() {
    if (!trial) return;
    transaction.confirm(program.version, token);
    trial = false;
  }
  function activate(target, win) {
    function finish(code = 0) {
      if (!win.isDestroyed()) win.destroy();
      app.exit(code);
    }
    const progress = (text) =>
      win
        .loadURL(
          "data:text/html;charset=utf-8," +
            encodeURIComponent(
              '<body style="background:#11151d;color:white;display:grid;place-items:center;font:18px system-ui">' +
                text +
                "</body>",
            ),
        )
        .catch(() => {});
    let timer,
      processNext,
      done = false;
    function recover(reason) {
      if (done) return;
      done = true;
      clearInterval(timer);
      if (store.read().active?.dir === target.dir) return finish();
      if (!app.hasSingleInstanceLock() && !app.requestSingleInstanceLock())
        return finish(1);
      if (store.read().pending) transaction.rollback(reason);
      else {
        discard(home, target);
        store.record(
          { version: target.version, status: "Falha", message: reason },
          { preparing: null, automatic: false },
        );
      }
      // Reinicie com o mesmo ambiente limpo usado na ativação.
      app.releaseSingleInstanceLock();
      const previous = startProcess(
        process.env.APPIMAGE || process.execPath,
        home,
        process.env.GESTAO_PACKAGE || target.kind,
      );
      previous.once("error", () => finish(1));
      previous.once("spawn", () => {
        previous.unref();
        finish();
      });
    }
    try {
      const pending = transaction.begin(target);
      progress("Reiniciando o sistema…");
      app.releaseSingleInstanceLock();
      processNext = launch(home, target, pending.token);
      processNext.once("error", () =>
        recover("Falha ao iniciar a nova versão."),
      );
      processNext.once("exit", () =>
        recover(
          "A nova versão não abriu ou a migração falhou. Versão anterior restaurada.",
        ),
      );
      const limit = Date.now() + 180000;
      let migrating = false;
      timer = setInterval(() => {
        if (store.read().active?.dir === target.dir) {
          done = true;
          clearInterval(timer);
          processNext.unref();
          finish();
        } else if (Date.now() > limit) processNext.kill("SIGKILL");
        else if (
          !migrating &&
          existsSync(join(home, "Atualizacoes", target.dir, "migrating"))
        ) {
          migrating = true;
          progress("Atualizando banco de dados e verificando a inicialização…");
        }
      }, 350);
    } catch {
      recover("Não foi possível ativar a atualização.");
    }
  }
  return { start, activate, confirm, isTrial: () => trial };
}
module.exports = { launcher };
