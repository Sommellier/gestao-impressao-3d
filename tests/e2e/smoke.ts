import { _electron } from "playwright";
import { mkdtempSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { program } from "../../src/config/program.ts";
const dir = mkdtempSync("/tmp/gestao-install-");
const secret = randomUUID();
const env: NodeJS.ProcessEnv = {
  ...process.env,
  XDG_DATA_HOME: dir,
  XDG_CONFIG_HOME: join(dir, "config"),
  XDG_CACHE_HOME: join(dir, "cache"),
};
delete env.ELECTRON_RUN_AS_NODE;
const executablePath = resolve(process.argv[2] || ".build/linux/gestao3d");
for (const fresh of [true, false]) {
  const app = await _electron.launch({ executablePath, env, timeout: 60000 });
  try {
    const page = await app.firstWindow({ timeout: 60000 });
    page.setDefaultTimeout(7000);
    page.on("pageerror", (e) => console.error(e.message));
    page.on("response", async (r) => {
      if (r.status() === 400) console.log((await r.json()).error);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 200));
    });
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.getByText(program.name, { exact: true }).first().waitFor();
    assert.equal(await page.title(), program.name);
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: fresh
          ? "docs/screenshots/inicio.png"
          : "docs/screenshots/login.png",
        fullPage: true,
      });
    if (!fresh) {
      await page.getByText("Atualizações e novidades").click();
      await click("Verificar atualizações");
      await page
        .locator("details [role=status]")
        .filter({ hasText: /./ })
        .first()
        .waitFor({ timeout: 35000 });
    }
    await page
      .context()
      .route(/^https?:\/\/(?!127\.0\.0\.1:)/, (route) => route.abort());
    if (fresh) {
      await page.getByLabel("Nome completo").fill("Pessoa de teste");
      await page.locator("[name=Login]").fill("gestor");
      await page.locator("[name=Senha]").fill(secret);
      await page.locator("[name=Confirmação]").fill(secret);
      await click("Continuar");
      await page.getByLabel("Nome da empresa").fill("Instalação independente");
      await page.locator("[type=file]").setInputFiles({
        name: "icone.svg",
        mimeType: "image/svg+xml",
        buffer: readFileSync("public/program.svg"),
      });
      await click("Continuar");
      await click("Continuar");
      await click("Criar conta local");
      await click("Ir para o login");
    }
    await page.locator("[name=Login]").fill("gestor");
    await page.locator("[name=Senha]").fill(secret);
    await click("Entrar");
    await page
      .locator(".company")
      .filter({ hasText: "Instalação independente" })
      .waitFor();
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: "docs/screenshots/painel.png",
        fullPage: true,
      });
    await click("Backup e restauração");
    await click("Criar backup");
    await page.getByText("Backup criado e verificado.").waitFor();
    console.log(
      fresh
        ? "Instalação limpa e login OK"
        : "Reabertura com conta e empresa preservadas OK",
    );
  } finally {
    await app.close();
  }
}
const db = new DatabaseSync(join(dir, program.id, "gestao.db"), {
  readOnly: true,
});
assert.equal(db.prepare("select count(*) n from accounts").get().n, 1);
assert.equal(db.prepare("select count(*) n from product_files").get().n, 0);
db.close();
