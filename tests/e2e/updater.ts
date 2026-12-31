import { _electron } from "playwright";
import { build } from "esbuild";
import { execFileSync, spawn } from "node:child_process";
import {
  generateKeyPairSync,
  randomUUID,
  sign,
  createHash,
  scryptSync,
} from "node:crypto";
import {
  cpSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  existsSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { program } from "../../src/config/program.ts";
import { migrate, schemaVersion } from "../../src/services/local-storage.ts";
import { journal } from "../../desktop/activation.cjs";

const dir = mkdtempSync("/tmp/gestao-updater-"),
  base = join(dir, "base"),
  next = join(dir, "deb/opt/gestao3d"),
  version = "9.0.0";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const image = process.argv[3];
function publish() {
  const file =
    "Gestao3D-" +
    version +
    (image ? "-Linux-x86_64.AppImage" : "-Linux-amd64.deb");
  if (image) {
    const offset = Number(
      execFileSync(resolve(image), ["--appimage-offset"]).toString(),
    );
    assert(offset > 0);
    const squash = join(dir, "app.squashfs");
    execFileSync("mksquashfs", [
      next,
      squash,
      "-noappend",
      "-root-owned",
      "-no-progress",
      "-quiet",
      "-comp",
      "zstd",
      "-processors",
      "3",
    ]);
    writeFileSync(join(dir, file), readFileSync(image).subarray(0, offset));
    appendFileSync(join(dir, file), readFileSync(squash));
  } else {
    mkdirSync(join(dir, "deb/DEBIAN"), { recursive: true });
    writeFileSync(
      join(dir, "deb/DEBIAN/control"),
      "Package: gestao-test\nVersion: " +
        version +
        "\nArchitecture: amd64\nMaintainer: Test\nDescription: Test\n",
    );
    execFileSync("dpkg-deb", [
      "--build",
      "--root-owner-group",
      "-Zgzip",
      "-z1",
      join(dir, "deb"),
      join(dir, file),
    ]);
  }
  const pkg = readFileSync(join(dir, file));
  const manifest = Buffer.from(
    JSON.stringify({
      version,
      id: program.id,
      notes: "Teste isolado",
      files: {
        [file]: {
          size: pkg.length,
          sha256: createHash("sha256").update(pkg).digest("hex"),
        },
      },
    }),
  );
  for (const [name, bytes] of Object.entries({
    latest: JSON.stringify({ tag_name: "v" + version }),
    "release.json": manifest,
    "release.sig": sign(null, manifest, privateKey),
  }))
    writeFileSync(join(dir, name), bytes);
}
cpSync(resolve(process.argv[2] || ".build/linux"), base, { recursive: true });
async function bundle(runtime: string, trial: boolean) {
  const app = join(runtime, "resources/app");
  for (const name of ["main", "bridge", "activation", "launcher"])
    cpSync("desktop/" + name + ".cjs", join(app, name + ".cjs"));
  const launcher = join(app, "launcher.cjs");
  writeFileSync(
    launcher,
    readFileSync(launcher, "utf8").replace(
      'stdio: "ignore"',
      'stdio: ["ignore","ignore","inherit"]',
    ),
  );
  for (const name of ["database", "public/style.css", "public/index.html"])
    cpSync(name, join(app, name), { recursive: true });
  writeFileSync(
    join(app, "program.json"),
    JSON.stringify({ ...program, ...(trial ? { version } : {}) }),
  );
  writeFileSync(
    join(app, "release.pub"),
    publicKey.export({ format: "pem", type: "spki" }),
  );
  writeFileSync(join(app, "repository.txt"), "Sommellier/gestao-impressao-3d");
  // Somente as cópias de teste simulam o GitHub e o próximo esquema.
  const plugins = trial
    ? [
        {
          name: "fixture",
          setup(b) {
            b.onLoad(
              { filter: /\/(program|local-storage)\.ts$/ },
              ({ path }) => ({
                loader: "ts",
                contents: readFileSync(path, "utf8")
                  .replace(
                    "version: pkg.version",
                    "version: " + JSON.stringify(version),
                  )
                  .replace(
                    "schemaVersion = " + schemaVersion,
                    "schemaVersion = " + (schemaVersion + 1),
                  ),
              }),
            );
          },
        },
      ]
    : [];
  await build({
    plugins,
    entryPoints: ["src/app.tsx"],
    bundle: true,
    outfile: join(app, "public/app.js"),
  });
  await build({
    plugins,
    entryPoints: ["src/server.ts"],
    platform: "node",
    bundle: true,
    external: ["sharp", "@aws-sdk/client-s3"],
    outfile: join(app, "server.cjs"),
    banner: {
      js:
        'globalThis.fetch=async url=>new Response(require("node:fs").readFileSync("' +
        dir +
        "/" +
        '"+new URL(url).pathname.split("/").pop()))',
    },
  });
  appendFileSync(
    join(app, "main.cjs"),
    `
 const probe=setInterval(()=>{if(win?.isVisible()&&!switching&&require("./activation.cjs").journal(home).read().history.length){
 clearInterval(probe);require("node:fs").writeFileSync(join(home,"opened"),program.version);app.quit()
 }},200)
 setTimeout(()=>app.exit(1),60000)
 `,
  );
}
await bundle(base, false);
cpSync(base, next, { recursive: true });
await bundle(next, true);
for (const fail of [true, false]) {
  const root = join(dir, fail ? "failure" : "success"),
    home = join(root, program.id),
    location = join(home, "gestao.db"),
    marker = join(home, "opened");
  mkdirSync(home, { recursive: true });
  const env = {
    ...process.env,
    XDG_DATA_HOME: root,
    XDG_CONFIG_HOME: join(root, "config"),
    XDG_CACHE_HOME: join(root, "cache"),
    GESTAO_PACKAGE: image ? "portable" : "deb",
  } as NodeJS.ProcessEnv;
  delete env.DB;
  delete env.APPIMAGE;
  delete env.ELECTRON_RUN_AS_NODE;
  const pass = randomUUID();
  cpSync(
    execFileSync(process.execPath, ["tests/fixtures/fixture.ts"])
      .toString()
      .trim(),
    location,
  );
  const db = new DatabaseSync(location);
  migrate(db, location);
  db.prepare("update accounts set hash=?").run(
    scryptSync(
      pass,
      String(db.prepare("select salt from accounts").get().salt),
      64,
    ),
  );
  const state = () => "select body from state";
  const before = db.prepare(state()).get().body;
  db.close();
  journal(home).write({ enabled: true, automatic: fail });
  writeFileSync(
    join(
      next,
      "resources/app/database/migrations/00" + (schemaVersion + 1) + ".sql",
    ),
    fail ? "INVALID SQL" : "PRAGMA user_version=" + (schemaVersion + 1),
  );
  publish();
  const executablePath = join(base, "gestao3d");
  const app = await _electron.launch({ executablePath, env, timeout: 30000 });
  app
    .process()
    .stderr?.on("data", (chunk) => console.error(String(chunk).slice(0, 400)));
  const page = await app.firstWindow();
  page.on("pageerror", console.error);
  page.on("response", async (r) => {
    if (r.url().endsWith("/updates"))
      console.log(await r.text().catch(() => "-"));
  });
  const opened = async () => {
    for (let n = 0; n < 300 && !existsSync(marker); n++) await delay(200);
    console.log(journal(home).read());
    assert.equal(
      readFileSync(marker, "utf8"),
      fail ? program.version : version,
    );
  };
  try {
    await page.locator("[name=Login]").fill("teste");
    await page.locator("[name=Senha]").fill(pass);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    if (!fail)
      await page
        .getByText("Atualizar agora", { exact: true })
        .click({ timeout: 10000 });
    await opened();
  } finally {
    const timeout = setTimeout(() => app.process().kill("SIGKILL"), 5000);
    await app.close().catch(() => {});
    clearTimeout(timeout);
  }
  assert(
    readdirSync(home).some((name) =>
      name.startsWith("gestao.db.antes-v" + (schemaVersion + 1) + "-"),
    ),
    "A migração de teste precisa ter começado",
  );
  const restored = new DatabaseSync(location, { readOnly: true });
  assert.equal(
    restored.prepare("pragma user_version").get().user_version,
    schemaVersion + Number(!fail),
  );
  assert.equal(restored.prepare(state()).get().body, before);
  restored.close();
  assert.equal(
    journal(home).read().history[0].status,
    fail ? "Falha" : "Concluída",
  );
  if (!fail) {
    await delay(1500);
    rmSync(marker);
    spawn(executablePath, [], { env, stdio: "ignore" });
    await opened();
  }
}
await delay(1000);
rmSync(dir, { recursive: true });
