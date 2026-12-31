const { app, BrowserWindow, dialog, session } = require("electron");
const { randomBytes } = require("node:crypto");
const { join } = require("node:path");
const { fork } = require("node:child_process");
const { mkdirSync } = require("node:fs");
const program = require("./program.json");
app.setName(program.name);
app.commandLine.appendSwitch("disable-background-networking");
app.commandLine.appendSwitch("disable-component-update");
app.commandLine.appendSwitch("disable-sync");
const home = join(
  process.platform === "win32"
    ? process.env.LOCALAPPDATA || app.getPath("appData")
    : process.env.XDG_DATA_HOME || join(app.getPath("home"), ".local", "share"),
  program.id,
);
mkdirSync(home, { recursive: true, mode: 0o700 });
app.setPath("userData", join(home, "interface"));
mkdirSync(app.getPath("userData"), { recursive: true, mode: 0o700 });
let win;
const updater = require("./launcher.cjs").launcher(app, home, program);
let switching = false;

if (!app.requestSingleInstanceLock()) app.quit();
else if (updater.start()) {
  app.on("second-instance", () => {
    win?.restore();
    win?.focus();
  });
  app.on("window-all-closed", () => {
    if (!switching) app.quit();
  });
  app
    .whenReady()
    .then(() => {
      process.chdir(__dirname);
      process.env.DB = join(home, "gestao.db");
      process.env.PORT = "0";
      delete process.env.ORIGIN;
      const secret = randomBytes(32).toString("hex");
      const host = {
        secret,
        async chooseFolder() {
          const selected = await dialog.showOpenDialog(win, {
            title: "Destino dos backups",
            properties: ["openDirectory", "createDirectory"],
          });
          return selected.filePaths[0];
        },
        async readBackup() {
          const selected = await dialog.showOpenDialog(win, {
            title: "Escolher backup local",
            properties: ["openFile"],
            filters: [
              { name: "Backup de gestão", extensions: ["g3backup", "db"] },
            ],
          });
          if (!selected.canceled) return selected.filePaths[0];
        },
        ready(origin) {
          const ses = session.defaultSession;
          ses.setPermissionRequestHandler((_, p, cb) => cb(false));
          ses.webRequest.onBeforeRequest((details, cb) => {
            const url = new URL(details.url);
            cb({
              cancel: !(
                url.origin === origin ||
                url.protocol === "data:" ||
                url.protocol === "devtools:"
              ),
            });
          });
          ses.webRequest.onBeforeSendHeaders((details, cb) => {
            if (new URL(details.url).origin === origin)
              details.requestHeaders["X-Local-App"] = secret;
            cb({ requestHeaders: details.requestHeaders });
          });
          win = new BrowserWindow({
            show: !updater.isTrial(),
            width: 1250,
            height: 830,
            minWidth: 380,
            minHeight: 560,
            title: program.name,
            icon: join(__dirname, "icon.png"),
            autoHideMenuBar: true,
            backgroundColor: "#101b32",
            webPreferences: {
              nodeIntegration: false,
              contextIsolation: true,
              sandbox: true,
              spellcheck: false,
              devTools: false,
            },
          });
          win.setMenu(null);
          win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
          win.webContents.on("will-navigate", (e, url) => {
            if (new URL(url).origin !== origin) e.preventDefault();
          });
          win.on("close", (e) => {
            if (switching) e.preventDefault();
          });
          win
            .loadURL(origin + "/")
            .then(async () => {
              if (!updater.isTrial()) return;
              for (let n = 0; n < 150; n++) {
                if (
                  await win.webContents.executeJavaScript(
                    'Boolean(document.querySelector(".access form input[name=Login]"))',
                  )
                ) {
                  updater.confirm();
                  win.show();
                  return;
                }
                await new Promise((resolve) => setTimeout(resolve, 200));
              }
              throw Error("Interface indisponível");
            })
            .catch(() => app.quit());
        },
      };
      const env = { ...process.env };
      delete env.NODE_OPTIONS;
      delete env.NODE_PATH;
      delete env.ELECTRON_RUN_AS_NODE;
      const child = fork(join(__dirname, "bridge.cjs"), [], {
        execPath: join(
          __dirname,
          process.platform === "win32" ? "node.exe" : "node",
        ),
        execArgv: [],
        cwd: __dirname,
        env,
        windowsHide: true,
      });
      let closing = false;
      let target;
      app.on("before-quit", () => {
        closing = true;
        if (child.connected) child.disconnect();
      });
      child.on("exit", () => {
        if (target) return updater.activate(target, win);
        if (updater.isTrial()) return app.quit();
        if (!closing) {
          dialog.showErrorBox(
            program.name,
            "O serviço local foi interrompido. Verifique o banco e as permissões da pasta de dados.",
          );
          app.quit();
        }
      });
      child.on("message", async (message) => {
        if (message.type === "stage" && win)
          return win.setTitle(message.name || program.name);
        if (message.type === "activate" && win && !switching) {
          switching = true;
          target = message.target;
          child.disconnect();
          return;
        }
        if (
          message.type === "ready" &&
          !win &&
          /^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(message.origin)
        )
          return host.ready(message.origin);
        if (
          !["folder", "file"].includes(message.type) ||
          !Number.isSafeInteger(message.id)
        )
          return;
        const path =
          message.type === "folder"
            ? await host.chooseFolder()
            : await host.readBackup();
        if (child.connected) child.send({ id: message.id, path });
      });
      if (updater.isTrial()) {
        const pending = require("./activation.cjs")
          .journal(home)
          .read().pending;
        require("node:fs").writeFileSync(
          join(require("./activation.cjs").folder(home, pending), "migrating"),
          "",
        );
      }
      child.send({ type: "start", trial: updater.isTrial(), secret });
    })
    .catch((e) => {
      console.error(e);
      if (updater.isTrial()) return app.quit();
      dialog.showErrorBox(
        program.name,
        "Não foi possível abrir os dados locais. " + e.message,
      );
      app.quit();
    });
}
