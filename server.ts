import { update } from "./updates.ts";
import { accounts } from "./local-auth.ts";
import { backups, migrate } from "./local-storage.ts";
import { options, currencies, program } from "./program.ts";
import { initial, warnings } from "./theme.ts";
import { calculate } from "./price.ts";
import { resolve, dirname, join } from "node:path";
import { homedir } from "node:os";
import { appearanceStore, convertImage } from "./appearance-store.ts";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import sharp from "sharp";
import Excel from "exceljs";
import { limit, validateFile, persistFile, openStudio } from "./print-files.ts";
import { apply } from "./operations.ts";
import { schemas, channels, ensure } from "./model.ts";
import { defaults, formulas } from "./price.ts";
process.umask(0o077);
const profile =
  process.platform === "win32"
    ? process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local")
    : process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
const location = resolve(
  process.env.DB || join(profile, program.id, "gestao.db"),
);
mkdirSync(dirname(location), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(location);
migrate(db, location);
const users = accounts(db),
  backup = backups(db, location);
const readOptions = () => ({
  ...options,
  ...JSON.parse(
    String(db.prepare("select body from preferences where id=1").get()?.body),
  ),
});
function saveOptions(input: any) {
  ensure(
    currencies.includes(input.currency) && ["g", "kg"].includes(input.unit),
    "Confira moeda e unidade.",
  );
  const next = {
    currency: input.currency,
    unit: input.unit,
    contact: String(input.contact || "").slice(0, 150),
    cnpj: String(input.cnpj || "").slice(0, 30),
  };
  db.prepare("update preferences set body=? where id=1").run(
    JSON.stringify(next),
  );
}
const branding = appearanceStore(db);
let base: any = {
  seq: 100,
  Auditoria: [],
  Regras: [
    { id: 1, p: defaults, f: formulas, Usuário: "Configuração inicial" },
  ],
};
for (let k of Object.keys(schemas)) base[k] = [];
base.Canais = channels.map((Nome, i) => ({ Nome, id: i + 2, Percentual: 0 }));
db.prepare("insert or ignore into state values(1,0,?)").run(
  JSON.stringify(base),
);
let token = () => randomBytes(32).toString("hex"),
  sessions = new Map(),
  attempts: number[] = [];
let empty = () => !db.prepare("select 1 from accounts").get();
const desktop = (globalThis as any).desktopHost;
function throttle() {
  attempts = attempts.filter((t) => Date.now() - t < 60000);
  ensure(attempts.length < 12, "Aguarde um minuto.");
  attempts.push(Date.now());
}
setInterval(backup.tick, 60000).unref();
setTimeout(backup.tick, 8000).unref();
let port = Number(process.env.PORT || 3080);
const http = createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-src 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  let send = (data: any, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  try {
    let path = req.url || "";
    if (desktop && req.headers["x-local-app"] !== desktop.secret)
      return send({ error: "Acesso local necessário" }, 403);
    if (!process.env.ORIGIN)
      ensure(
        ["localhost:" + port, "127.0.0.1:" + port].includes(
          req.headers.host || "",
        ),
        "Host não permitido",
      );
    for (let [s, session] of sessions)
      if (session.expires < Date.now()) sessions.delete(s);
    if (path === "/brand.svg") {
      res.setHeader("Content-Type", "image/svg+xml");
      res.end(readFileSync("public/program.svg"));
      return;
    }
    if (["/", "/app.js", "/style.css"].includes(path)) {
      res.setHeader(
        "Content-Type",
        path === "/"
          ? "text/html; charset=utf-8"
          : path === "/app.js"
            ? "text/javascript"
            : "text/css",
      );
      const staticPath =
        path === "/"
          ? "/index.html"
          : path === "/app.js" && existsSync("public/desktop.js")
            ? "/desktop.js"
            : path;
      res.end(readFileSync("public" + staticPath));
      return;
    }
    if (path === "/appearance" && req.method === "GET") {
      const logged = sessions.has(
        req.headers.cookie?.match(/(?:^|; )gestaolocal=([a-f0-9]+)/)?.[1],
      );
      if (!logged) return send({ error: "Autenticação necessária" }, 401);
      const current = branding.read();
      const etag = '"theme-' + current.revision + '"';
      res.setHeader("ETag", etag);
      if (req.headers["if-none-match"] === etag) {
        res.writeHead(304);
        res.end();
        return;
      }
      return send(current);
    }
    let sid = req.headers.cookie?.match(/(?:^|; )gestaolocal=([a-f0-9]+)/)?.[1];
    let u = sessions.get(sid);
    const download = path.match(/^\/arquivo\/(\d+)$/);
    const type = req.headers["content-type"] || "";
    const multipart =
      path === "/save" && type.startsWith("multipart/form-data;");
    if (
      !u &&
      !["/login", "/recover", "/updates", "/update-preference"].includes(
        path,
      ) &&
      !(empty() && ["/setup", "/restore"].includes(path))
    )
      return send({ setup: empty(), native: !!desktop }, 401);
    ensure(
      (download && req.method === "GET") ||
        (req.method === "POST" &&
          (type === "application/json" || multipart) &&
          (!req.headers.origin ||
            req.headers.origin ===
              (process.env.ORIGIN || "http://" + req.headers.host)) &&
          (!multipart || req.headers["x-gestao"] === "upload")),
    );
    let b: any = {},
      upload;
    if (multipart) {
      ensure(u.Perfil !== "Consulta", "Acesso negado");
      ensure(
        Number(req.headers["content-length"]) <= limit + 15000000,
        "Arquivo acima do limite",
      );
      const body = await new Request("http://localhost/save", {
        method: "POST",
        headers: { "content-type": type },
        body: req,
        duplex: "half",
      } as any).formData();
      b = JSON.parse(String(body.get("data")));
      const f = body.get("file");
      ensure(
        b.kind === "Produtos" &&
          !b.action &&
          !b.removeFile &&
          f instanceof File,
      );
      upload = await validateFile(f as File);
    } else if (!download) {
      let raw = "",
        len = 0;
      req.setEncoding("utf8");
      for await (const chunk of req) {
        len += chunk.length;
        ensure(len < (path === "/restore" ? 300000000 : 15000000));
        raw += chunk;
      }
      b = JSON.parse(raw);
    }
    if (path === "/update-preference" && desktop) {
      const file = location + ".updates";
      if (typeof b.enabled === "boolean")
        writeFileSync(file, String(b.enabled), { mode: 0o600 });
      return send({
        enabled: existsSync(file) && readFileSync(file, "utf8") === "true",
      });
    }
    if (path === "/updates") {
      ensure(
        desktop && (!b.version || u?.Perfil === "Admin"),
        "Entre como administrador e abra Sobre o programa.",
      );
      try {
        return send(
          await update(
            readFileSync("repository.txt", "utf8").trim(),
            dirname(location),
            () => {
              ensure(sessions.get(sid) === u && u.expires > Date.now());
              backup.save("Antes da atualização");
            },
            b.version,
          ),
        );
      } catch {
        return send({
          error: b.version
            ? "Falha no download, validação ou backup. Atualização cancelada."
            : "Não foi possível verificar atualizações. Continue usando o sistema local.",
        });
      }
    }
    if (download || path === "/imprimir") {
      const id = download ? Number(download[1]) : b.id;
      ensure(Number.isSafeInteger(id));
      if (!download) {
        ensure(
          u.Perfil !== "Consulta" &&
            req.socket.remoteAddress === "127.0.0.1" &&
            !process.env.ORIGIN,
          "Impressão disponível para operadores no computador local.",
        );
        ensure(
          b.revision ===
            db.prepare("select revision from state").get()?.revision,
          "Recarregue o produto para imprimir a versão atual.",
        );
      }
      const model = db
        .prepare("select name,content from product_files where product=?")
        .get(id) as any;
      if (!model) return send({ error: "Sem arquivo associado" }, 404);
      if (download) {
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader(
          "Content-Disposition",
          "attachment; filename*=UTF-8''" +
            encodeURIComponent(model.name).replaceAll("'", "%27"),
        );
        res.end(model.content);
        return;
      }
      await openStudio(model);
      return send({ ok: true });
    }
    if (path === "/recover") {
      throttle();
      const code = users.recover(b);
      sessions.clear();
      return send({ code });
    }
    if (path === "/restore") {
      ensure(empty() || u?.Perfil === "Admin", "Acesso negado");
      const first = empty();
      if (!first) {
        throttle();
        users.verify(u.Login, b.password);
      }
      const contents = desktop
        ? await desktop.readBackup()
        : Buffer.from(b.file || "", "base64");
      ensure(contents && contents.length, "Nenhum backup selecionado.");
      ensure(first ? empty() : sessions.get(sid) === u);
      backup.restore(contents, String(b.key || ""), first);
      sessions.clear();
      return send({ ok: true });
    }
    if (path === "/setup") {
      ensure(empty(), "Esta instalação já foi configurada.");
      const company = {
        ...initial,
        ...b.company,
        name: b.company?.name?.trim() || initial.name,
        logo: b.logo ? await convertImage("logo", b.logo, true) : "",
      };
      const p = {
        ...defaults,
        ...Object.fromEntries(
          ["kg", "tarifa", "markup"].map((k) => [k, Number(b.pricing[k])]),
        ),
      };
      calculate(p);
      const prepared = await branding.prepare(company);
      ensure(empty());
      db.exec("BEGIN IMMEDIATE");
      try {
        users.add({ ...b, Perfil: "Admin" });
        const code = users.issue(b.Login);
        saveOptions(b.options);
        const d = JSON.parse(
          String(db.prepare("select body from state").get()?.body),
        );
        d.Regras[0].p = p;
        if (b.printer?.trim()) {
          ensure(typeof b.printer === "string" && b.printer.length <= 100);
          d.Impressoras.push({
            id: ++d.seq,
            Modelo: b.printer.trim(),
            Valor: 0,
            Aquisição: "",
            HorasIniciais: 0,
            Watts: 0,
            VidaAnos: 0,
            Revisão: "",
          });
        }
        db.prepare("update state set body=?").run(JSON.stringify(d));
        branding.publish(prepared, branding.read().revision, b.Login);
        db.exec("COMMIT");
        return send({ code });
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }
    if (path === "/login") {
      throttle();
      const a = users.verify(b.Login, b.Senha);
      sid = token();
      u = { Login: a.login, Perfil: a.role, expires: Date.now() + 28800000 };
      sessions.set(sid, u);
      res.setHeader(
        "Set-Cookie",
        "gestaolocal=" +
          sid +
          "; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800" +
          (process.env.ORIGIN?.startsWith("https") ? "; Secure" : ""),
      );
    }
    if (path === "/logout") {
      sessions.delete(sid);
      return send({});
    }
    if (!u || u.expires < Date.now())
      return send({ setup: empty(), native: !!desktop }, 401);
    let admin = u.Perfil === "Admin";
    if (path === "/access-code") {
      throttle();
      users.verify(u.Login, b.password);
      return send({ code: users.issue(u.Login) });
    }
    if (path === "/options") {
      ensure(admin, "Acesso negado");
      saveOptions(b);
      return send(readOptions());
    }
    if (path.startsWith("/backup/")) {
      ensure(admin, "Acesso negado");
      if (path === "/backup/status")
        return send({ ...backup.status(), native: !!desktop });
      if (path === "/backup/save") return send(backup.save());
      if (path === "/backup/key") {
        throttle();
        users.verify(u.Login, b.password);
        return send({ key: backup.key() });
      }
      if (path === "/backup/config") {
        const dir =
          b.choose && desktop ? await desktop.chooseFolder() : undefined;
        ensure(sessions.get(sid) === u);
        return send(backup.configure(b.auto, b.hour, dir));
      }
      if (["/backup/database", "/backup/attachments"].includes(path)) {
        throttle();
        users.verify(u.Login, b.password);
        const database = path.endsWith("database");
        const bytes = database ? backup.snapshot() : await backup.attachments();
        res.setHeader("Content-Type", "application/octet-stream");
        res.setHeader(
          "Content-Disposition",
          "attachment; filename=" + (database ? "gestao.db" : "anexos.zip"),
        );
        res.end(bytes);
        return;
      }
      return send({ error: "Operação inválida" }, 400);
    }
    if (path === "/appearance" || path === "/appearance/image") {
      if (!admin) return send({ error: "Acesso negado" }, 403);
      if (path === "/appearance/image")
        return send({ image: await convertImage(b.key, b.image, true) });
      return send(await branding.save(b, u.Login));
    }
    if (path === "/import") {
      ensure(admin && typeof b.file === "string" && b.file.length < 200000);
      let w = await new Excel.Workbook().xlsx.load(
          Buffer.from(b.file, "base64") as unknown as Parameters<
            typeof Excel.Workbook.prototype.xlsx.load
          >[0],
        ),
        p: any = {};
      for (let [sheet, map] of [
        [
          "Configurações",
          {
            tarifa: 4,
            watts: 5,
            simples: 7,
            complexa: 8,
            maquina: 10,
            anos: 11,
            manutencao: 12,
            consumiveis: 13,
          },
        ],
        [
          "Calculadora",
          { peso: 4, kg: 5, horas: 6, pos: 7, falha: 9, markup: 31, venda: 33 },
        ],
      ] as const)
        for (let [key, n] of Object.entries(map)) {
          let v = w.getWorksheet(sheet)?.getCell("B" + n).value;
          ensure(typeof v === "number", "Modelo incompatível");
          p[key] = v;
        }
      p.pintura = String(
        w.getWorksheet("Calculadora")?.getCell("B8").value,
      ).toLowerCase();
      ensure(
        ["sem pintura", "pintura simples", "pintura complexa"].includes(
          p.pintura,
        ),
      );
      p.pintura = p.pintura[0].toUpperCase() + p.pintura.slice(1);
      return send(p);
    }
    if (path === "/save") {
      ensure(
        typeof b.kind === "string" && (!b.id || Number.isSafeInteger(b.id)),
      );
      ensure(
        admin ||
          (u.Perfil === "Operação" &&
            !["Usuários", "Regras", "Alertas", "Canais"].includes(b.kind) &&
            !b.action),
        "Acesso negado",
      );
      for (let key of ["Fotos", "Comprovantes", "Capa"])
        if (b.row?.[key]) {
          ensure(
            Array.isArray(b.row[key]) &&
              b.row[key].length <= (key === "Capa" ? 1 : 5),
          );
          b.row[key] = await Promise.all(
            b.row[key].map(async (s: string) => {
              ensure(
                /^data:image\/(png|jpeg|webp);base64,/.test(s) &&
                  s.length < 4000000,
                "Imagem inválida",
              );
              let im = sharp(Buffer.from(s.split(",")[1], "base64"), {
                limitInputPixels: 20000000,
              });
              ensure(
                ["jpeg", "png", "webp"].includes((await im.metadata()).format),
              );
              return (
                "data:image/webp;base64," +
                (
                  await im
                    .rotate()
                    .resize({ width: 1600, withoutEnlargement: true })
                    .webp()
                    .toBuffer()
                ).toString("base64")
              );
            }),
          );
        }
    }
    ensure(sessions.get(sid) === u, "Sessão encerrada.");
    db.exec("BEGIN IMMEDIATE");
    try {
      let { body, revision }: any = db.prepare("select * from state").get(),
        d = JSON.parse(body);
      d.Coleções ??= [];
      if (path === "/save") {
        ensure(
          b.revision === revision,
          "Dados atualizados em outra operação. Recarregue a página.",
        );
        ensure(typeof b.token === "string" && b.token.length === 36);
        db.prepare("insert into requests values(?)").run(b.token);
        if (b.kind === "Usuários") {
          users.add(b.row);
          d.Auditoria.unshift({
            id: ++d.seq,
            Usuário: u.Login,
            Ação: "Criou " + b.row.Login,
            Hora: new Date().toISOString(),
          });
        } else {
          apply(d, b, u.Login);
          if (b.kind === "Produtos") persistFile(db, d, b, upload);
        }
        db.prepare("update state set revision=?,body=?").run(
          ++revision,
          JSON.stringify(d),
        );
      }
      d.Usuários = admin
        ? db
            .prepare(
              "select fullname Nome,login Login,role Perfil from accounts",
            )
            .all()
        : [];
      if (!admin) d.Auditoria = [];
      db.exec("COMMIT");
      send({ d, revision, u, options: readOptions(), native: !!desktop });
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch (e: any) {
    send(
      {
        error:
          e.code ||
          e instanceof TypeError ||
          e instanceof SyntaxError ||
          e.message.length > 140
            ? "Dados inválidos, duplicados ou arquivo incompatível"
            : e.message,
      },
      400,
    );
  }
});
http.listen(
  port,
  desktop ? "127.0.0.1" : process.env.HOST || "127.0.0.1",
  () => {
    port = (http.address() as any).port;
    const url = "http://127.0.0.1:" + port;
    if (desktop) desktop.ready(url);
    else console.log(url);
  },
);
