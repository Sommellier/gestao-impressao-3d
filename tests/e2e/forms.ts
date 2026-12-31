import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";
import chromium from "@sparticuz/chromium";
import { chromium as pw } from "playwright";
import { apply } from "../../src/domain/operations.ts";
const before = process.argv.includes("--before");
const dir = ".build/ui-review";
mkdirSync(dir, { recursive: true });
const temporary = mkdtempSync("/tmp/forms-");
const db = temporary + "/isolado.db";
const server = spawn(process.execPath, ["src/server.ts"], {
  env: { ...process.env, HOST: "127.0.0.1", DB: db, PORT: "39349" },
});
let browser;
try {
  await once(server.stdout, "data");
  const store = new DatabaseSync(db);
  const d = JSON.parse(
    String(store.prepare("select body from state").get().body),
  );
  for (let i = 217; i > 0; i--) {
    const code = String(i).padStart(3, "0");
    apply(
      d,
      {
        kind: "Produtos",
        row: {
          Nome: "Produto " + code,
          SKU: "LAB-" + code,
          Categoria: i % 2 ? "Arte" : "Brinquedos",
          Preço: i,
          Custo: 4,
          Embalagem: 0,
          Acessórios: 0,
          Horas: 0,
          Precificação: { modo: "Manual", manual: true, margem: 0 },
          Fotos: [],
          Preços: [],
          Estado: i % 2 ? "Ativo" : "Inativo",
          Composição: [],
        },
      },
      "teste",
    );
  }
  store.prepare("update state set body=?").run(JSON.stringify(d));
  store.close();
  browser = await pw.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  p.on("pageerror", (e) => console.error(e.message));
  p.setDefaultTimeout(5500);
  await p.goto("http://127.0.0.1:39349");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const field = (s: string) => p.getByLabel(s, { exact: true }).first();
  const shot = async (s: string) => {
    await p.mouse.move(1, 1);
    await p.screenshot({
      path: dir + "/" + (before ? "antes" : "depois") + "-" + s + ".png",
      animations: "disabled",
    });
  };
  const key = randomUUID();
  if (!before) {
    await click("Continuar");
    assert.equal(
      await field("Nome completo").getAttribute("aria-invalid"),
      "true",
    );
  }
  await field("Nome completo").fill("Teste local");
  await p.locator("[name=Login]").fill("teste");
  await p.locator("[name=Senha]").fill(key);
  await p.locator("[name=Confirmação]").fill(key);
  await click("Continuar");
  await field("Nome da empresa").fill("Oficina de impressão");
  await click("Continuar");
  await click("Continuar");
  await click("Criar conta local");
  await click("Ir para o login");
  await p.locator("[name=Login]").fill("teste");
  await p.locator("[name=Senha]").fill(key);
  await click("Entrar");
  await click("Produtos");
  await p.getByText("217 registros", { exact: true }).waitFor();
  await shot("tabela");
  await click("Adicionar");
  const form = p.locator("form[role=dialog]");
  const measure = async () => {
    const boxes = await Promise.all(
      ["Nome", "Modelo", "Subcategoria"].map((s) => field(s).boundingBox()),
    );
    console.log(boxes);
    if (!before) {
      assert.equal(boxes[0].height, boxes[1].height);
      assert.equal(boxes[1].height, boxes[2].height);
      if (p.viewportSize().width > 950) assert.equal(boxes[1].y, boxes[2].y);
    }
  };
  await measure();
  await shot("produto");
  if (!before) {
    const photos = form.locator(".fieldGroup input[type=file]");
    const prices = form.getByRole("group", {
      name: "Preços por canal",
      exact: true,
    });
    await photos.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const sameRow = async () => {
      const photoBox = await photos.boundingBox();
      const priceBox = await prices.boundingBox();
      assert(photoBox.x + photoBox.width <= priceBox.x);
      assert(Math.abs(photoBox.y - priceBox.y - 25) < 2);
    };
    await sameRow();
    await shot("fotos-precos");
    await prices.getByRole("button", { name: "Adicionar" }).click();
    await sameRow();
    assert(await prices.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await prices.getByRole("button", { name: "Remover" }).click();
    const rows = p.locator(".dataTable tbody tr");
    const viewport = async (width: number, height: number) => {
      await p.setViewportSize({ width, height });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    };
    assert.equal(await rows.count(), 10);
    assert.equal(await field("Nome").getAttribute("aria-required"), "true");
    assert.equal(await field("Modelo").getAttribute("aria-required"), null);
    assert.equal(
      await form
        .locator("label:has(:required):not(:has(.requiredMark))")
        .count(),
      0,
    );
    assert.equal(
      await form.locator("label:has(:optional) .requiredMark").count(),
      0,
    );
    await field("SKU").fill("TESTE-218");
    await click("Salvar");
    assert(await field("Nome").evaluate((e) => e === document.activeElement));
    assert.equal(await field("Nome").getAttribute("aria-invalid"), "true");
    assert.equal(await field("SKU").inputValue(), "TESTE-218");
    await field("Nome").fill("Projeto especial");
    await field("Categoria").fill("Arte");
    await field("Preço (R$)").fill("20");
    await click("Adicionar filamento");
    await field("Peso (g)").fill("100");
    assert.equal(
      await field("Filamento cadastrado").getAttribute("aria-required"),
      "true",
    );
    await click("Salvar");
    await form.locator(".filamentLine [role=alert]").first().waitFor();
    await click("Cadastrar novo filamento");
    await field("Código").fill("LAB-ZERO");
    await field("Marca do filamento").fill("Oficina");
    await field("Cor").fill("Azul");
    await field("Tipo de material").fill("PLA");
    await field("Peso original (g)").fill("1000");
    await field("Restante (g)").fill("0");
    await field("Valor (R$)").fill("100");
    await click("Salvar");
    await p.getByText(/Sem estoque ·/).waitFor();
    assert.equal(await field("Peso (g)").inputValue(), "100");
    assert.equal(await field("Custo (R$)").inputValue(), "10");
    await field("Preço de venda").selectOption("1");
    assert.equal(await field("Preço (R$)").inputValue(), "16.67");
    await p.getByText("Simular outro preço sem salvar").click();
    await field("Preço de teste (R$)").fill("5");
    assert.match(
      await form.locator(".productPricing").innerText(),
      /-50,00%|-100,00%/,
    );
    assert.equal(await field("Preço (R$)").inputValue(), "16.67");
    await click("Cadastrar licença");
    await field("Nome").fill("Autorizada");
    await field("Tipo").fill("Vitalícia");
    await field("Autorização").selectOption("Sim");
    await click("Salvar");
    await field("Licença comercial").waitFor();
    assert(await field("Licença comercial").inputValue());
    for (const [w, h] of [
      [1280, 720],
      [768, 850],
      [375, 680],
    ]) {
      await viewport(w, h);
      await measure();
      assert(
        await form
          .locator(".modalBody")
          .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      );
      await form
        .locator(".modalBody")
        .evaluate((e) => (e.scrollTop = e.scrollHeight));
      assert(
        await form.evaluate(
          (f) =>
            f.querySelector("footer").getBoundingClientRect().bottom <=
              innerHeight &&
            f.querySelector("h2").getBoundingClientRect().top >= 0,
        ),
      );
      await form.locator(".modalBody").evaluate((e) => (e.scrollTop = 0));
    }
    await shot("celular");
    await viewport(1366, 850);
    await click("Salvar");
    await form.waitFor({ state: "detached" });
    await p.reload();
    await click("Produtos");
    await p.getByText("218 registros", { exact: true }).waitFor();
    await click("Próxima");
    await p.getByText(/Exibindo 11–20/).waitFor();
    await click("Anterior");
    for (const size of [25, 50, 100, 10]) {
      await field("Registros por página").selectOption(String(size));
      assert.equal(await rows.count(), size);
    }
    await click("Nome");
    assert.match(await rows.first().innerText(), /Produto 001/);
    await field("Filtrar por estado").selectOption("Inativo");
    await p.getByText("108 registros", { exact: true }).waitFor();
    for (const type of ["CSV", "Excel"]) {
      const result = p.waitForEvent("download");
      await click(type);
      const path = await (await result).path();
      if (type === "CSV")
        assert.equal(readFileSync(path, "utf8").split("\r\n").length, 109);
      else {
        const book = new (await import("exceljs")).default.Workbook();
        await book.xlsx.readFile(path);
        assert.equal(book.worksheets[0].rowCount, 109);
      }
    }
    await field("Pesquisar").fill("LAB-216");
    assert.equal(await rows.count(), 1);
    await field("Pesquisar").fill("LAB-217");
    await p.getByText("Nenhum resultado").waitFor();
    await field("Filtrar por estado").selectOption("");
    assert.equal(await rows.count(), 1);
    await field("Pesquisar").fill("TESTE-218");
    await click("Projeto especial");
    assert(await field("Licença comercial").inputValue());
    await click("Fechar");
    await field("Pesquisar").fill("");
    await p.evaluate(
      () =>
        (window.print = () => {
          document.body.dataset.printed = String(
            document.querySelectorAll(".printing tbody tr").length,
          );
        }),
    );
    await click("PDF");
    assert.equal(await p.locator("body").getAttribute("data-printed"), "218");
    assert.equal(await rows.count(), 10);
    await click("Trocar tema");
    await shot("tema");
    await viewport(375, 720);
    await shot("tabela-celular");
    await viewport(1280, 850);
    await click("Filamentos");
    await p.locator(".reel").filter({ hasText: "LAB-ZERO" }).click();
    await field("Status do filamento").selectOption("Inativo");
    await field("Valor (R$)").fill("130");
    const review = form.locator(".priceImpact");
    await review.getByText(/Projeto especial/).waitFor();
    await click("Desmarcar todos");
    assert.match(await review.innerText(), /16,67/);
    await click("Selecionar todos");
    assert.match(await review.innerText(), /21,67/);
    await review.screenshot({ path: dir + "/impacto.png" });
    await click("Salvar");
    await form.waitFor({ state: "detached" });
    await p.reload();
    await click("Produtos");
    await field("Pesquisar").fill("TESTE-218");
    await click("Projeto especial");
    await p.getByText(/Filamento inativo ·/).waitFor();
    assert.equal(await field("Custo (R$)").inputValue(), "13");
    assert.equal(await field("Preço (R$)").inputValue(), "21.67");
    assert.match(await form.locator(".totals").innerText(), /13,00/);
    await click("Adicionar filamento");
    await field("Filamento cadastrado").click();
    await p.getByText("Nenhum filamento ativo encontrado.").waitFor();
    assert.equal(await p.locator(".pickList button").count(), 0);
    await click("Fechar");
    console.log("Saldo zero, alteração de custo e inativação OK");
    console.log(
      "Formulário, licença, persistência, paginação, pesquisa, filtro, ordenação, PDF e responsividade OK",
    );
  }
} finally {
  await browser?.close();
  server.kill();
  if (server.exitCode === null && server.signalCode === null)
    await once(server, "exit");
  rmSync(temporary, { recursive: true, force: true });
}
