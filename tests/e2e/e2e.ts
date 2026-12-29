import { initial } from "../../src/modules/configuracoes/theme.ts";
import { program } from "../../src/config/program.ts";
import JSZip from "jszip";
import { readFileSync } from "node:fs";
import chromium from "@sparticuz/chromium";
import { chromium as pw } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
let dir = mkdtempSync("/tmp/g3-"),
  key = randomUUID(),
  url = "http://127.0.0.1:39344",
  db = dir + "/test.db";
let s = spawn(process.execPath, ["src/server.ts"], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: "39344",
    INIT_KEY: key,
    DB: db,
  },
});
let b;
try {
  await once(s.stdout, "data");
  b = await pw.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
  });
  let p = await (await b.newContext()).newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror", console.error);
  await p.goto(url);
  let fill = (k, v) => p.getByLabel(k, { exact: true }).fill(v),
    click = (k) =>
      p.getByRole("button", { name: k, exact: true }).first().click();
  const capture = async (name: string) => {
    if (!process.env.DOCS_SCREENSHOTS) return;
    await p.mouse.move(1, 1);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({
      path: "docs/screenshots/" + name + ".png",
      animations: "disabled",
    });
  };
  await fill("Nome completo", "Responsável Teste");
  await fill("Nome de usuário", "admin");
  await p.locator("[name=Senha]").fill(key);
  await p.locator("[name=Confirmação]").fill(key);
  await click("Continuar");
  await fill("Nome da empresa", "Empresa teste");
  await click("Continuar");
  await click("Continuar");
  await click("Criar conta local");
  const recovery = await p.locator("code").innerText();
  await click("Ir para o login");
  await capture("login");
  const demoImage = process.env.DOCS_SCREENSHOTS
    ? await p.locator(".program img").screenshot()
    : null;
  await click("Recuperar acesso local");
  await fill("Nome de usuário", "admin");
  await fill("Código de recuperação", recovery);
  await p.locator("[name=Senha]").fill(key);
  await p.locator("[name=Confirmação]").fill(key);
  await click("Redefinir senha");
  await click("Ir para o login");
  await fill("Nome de usuário", "admin");
  await p.locator("[name=Senha]").fill(key);
  await click("Entrar");
  await p.getByRole("heading", { name: "Visão geral" }).waitFor();
  const businessBefore = await (
    await p.request.post(url + "/state", { data: {} })
  ).json();
  await click("Aparência e identidade visual");
  const company = p.getByLabel("Nome da empresa", { exact: true });
  const selectTheme = p.getByLabel("Tema", { exact: true });
  const themeState = () =>
    p.request.get(url + "/appearance").then((x) => x.json());
  await capture("personalizacao");
  const baseline = await themeState();
  const observer = await p.context().newPage();
  await observer.goto(url);
  await observer.locator("aside .logo").waitFor();
  await company.fill("Marca de teste");
  await p
    .locator(".previewHeader")
    .getByText("Marca de teste")
    .or(p.locator(".previewHeader").filter({ hasText: "Marca de teste" }))
    .first()
    .waitFor();
  assert.equal((await themeState()).theme.name, baseline.theme.name);
  await click("Cancelar alterações");
  assert.equal(await company.inputValue(), baseline.theme.name);
  await selectTheme.selectOption("Azul corporativo");
  await fill("Cor dos textos HEX", "#FFFFFF");
  assert(
    await p.getByRole("button", { name: "Salvar alterações" }).isDisabled(),
  );
  await p
    .getByText(/contraste .*Mínimo/)
    .first()
    .waitFor();
  await selectTheme.selectOption("Escuro");
  await company.fill("Oficina do Norte");
  await fill("Título da aplicação", "Oficina 3D");
  await fill("Cor dos botões HEX", "#2463AC");
  const logo = p.getByLabel("Logotipo", { exact: true });
  const svg = (body: string) => ({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="80">' +
        body +
        "</svg>",
    ),
  });
  await logo.setInputFiles(svg("<script>alert(1)</script>"));
  await p.getByRole("alert").filter({ hasText: /SVG/ }).first().waitFor();
  await logo.setInputFiles(
    svg('<circle cx="30" cy="30" r="20" fill="green"/>'),
  );
  const thumb = p.getByAltText("Logotipo atual");
  await thumb.waitFor();
  for (const key of ["Ícone da empresa", "Favicon"]) {
    await p
      .getByLabel(key, { exact: true })
      .setInputFiles(svg('<rect width="32" height="32" fill="blue"/>'));
    await p.getByAltText(key + " atual").waitFor();
  }
  const first = await thumb.getAttribute("src");
  assert(first.startsWith("data:image/png;"));
  await logo.setInputFiles({
    name: "imagem.png",
    mimeType: "image/png",
    buffer: await p.screenshot({ clip: { x: 1, y: 1, width: 70, height: 70 } }),
  });
  await p.waitForFunction(
    (prev) =>
      document
        .querySelector('img[alt="Logotipo atual"]')
        .getAttribute("src") !== prev,
    first,
  );
  await p.setViewportSize({ width: 375, height: 760 });
  assert(
    await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    "Aparência excedeu a largura do celular",
  );
  await p.setViewportSize({ width: 1280, height: 850 });
  await click("Salvar alterações");
  await p.getByText(/Aparência salva/).waitFor();
  await observer.evaluate(() => window.dispatchEvent(new Event("focus")));
  await observer
    .locator("aside .logo")
    .filter({ hasText: "Oficina do Norte" })
    .waitFor({ timeout: 4000 });
  await observer.close();
  await p.reload();
  await p.locator(".company").filter({ hasText: "Oficina do Norte" }).waitFor();
  assert.equal(await p.title(), program.name);
  assert.equal(
    await p.locator("link[rel=icon]").getAttribute("href"),
    (await themeState()).theme.favicon,
  );
  await p.getByAltText("Ícone da empresa").waitFor();
  assert.equal(
    await p.locator("aside .logo img").getAttribute("src"),
    (await themeState()).theme.logo,
  );
  assert.equal(
    await p
      .locator(".themeRoot")
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--button").trim(),
      ),
    "#2463AC",
  );
  const businessAfter = await (
    await p.request.post(url + "/state", { data: {} })
  ).json();
  assert.deepEqual(businessBefore.d, businessAfter.d);
  assert.equal(businessBefore.revision, businessAfter.revision);
  await click("Sair");
  await p.locator(".program").waitFor();
  assert(!(await p.locator("body").innerText()).includes("Oficina do Norte"));
  await fill("Nome de usuário", "admin");
  await p.locator("[name=Senha]").fill(key);
  await click("Entrar");
  await click("Aparência e identidade visual");
  await click("Restaurar tema padrão");
  await click("Salvar alterações");
  await p.getByText(/Aparência salva/).waitFor();
  assert.deepEqual((await themeState()).theme, initial);
  console.log(
    "Identidade, prévia, cancelamento, contraste, imagens, celular, persistência, login e restauração OK",
  );
  await click("Backup e restauração");
  await click("Criar backup");
  await p.getByText("Backup criado e verificado.").waitFor();
  await click("Produtos");
  await click("Adicionar");
  await fill("Nome", "Teste");
  await fill("SKU", "A");
  await fill("Categoria", "Arte");
  await fill("Preço (R$)", "15");
  await fill("Custo (R$)", "5");
  await fill("Peso (g)", "100");
  await fill("Perda (g)", "10");
  await fill("Horas", "1.5");
  await fill("Material", "PLA");
  await fill("Cor", "Azul");
  await p.locator("[accept*=jpeg]").setInputFiles({
    name: "a.png",
    mimeType: "image/png",
    buffer: demoImage ?? (await p.screenshot()),
  });
  await p.locator("form img").waitFor();
  const printButton = p.getByRole("button", {
    name: "Imprimir no Bambu Studio",
  });
  const upload = p.getByLabel("Arquivo para impressão");
  const license = p.getByLabel("Licença comercial", { exact: true });
  assert(await printButton.isDisabled());
  const stl = Buffer.alloc(84 + 4 * 50);
  stl.writeUInt32LE(4, 80);
  const points = [
    [0, 0, 0],
    [10, 0, 0],
    [0, 10, 0],
    [0, 0, 10],
  ];
  [
    [0, 2, 1],
    [0, 1, 3],
    [0, 3, 2],
    [1, 2, 3],
  ].forEach((face, i) => {
    face
      .flatMap((k) => points[k])
      .forEach((v, j) => stl.writeFloatLE(v, 96 + 50 * i + 4 * j));
  });
  const putFile = (name, buffer) =>
    upload.setInputFiles({
      name,
      buffer,
      mimeType: "application/octet-stream",
    });
  await putFile("Peça.stl", stl);
  for (const name of ["Comercial", "Autorizada"]) {
    await click("Cadastrar licença");
    await fill("Nome", name);
    await fill("Tipo", "Vitalícia");
    await p.getByLabel("Autorização").selectOption("Sim");
    await click("Salvar");
    await license.waitFor();
    assert.match(
      await license.locator("option:checked").innerText(),
      new RegExp(name),
    );
  }
  assert.equal(await license.locator("option").count(), 3);
  await license.selectOption({ index: 2 });
  const licenseId = await license.inputValue();
  await click("Salvar");
  await click("Teste");
  await click("Fechar");
  await p.reload();
  await click("Produtos");
  await click("Teste");
  assert.equal(await license.inputValue(), licenseId);
  assert(await printButton.isEnabled());
  async function checkDownload(name, buffer) {
    let result = p.waitForEvent("download");
    await p.getByRole("link", { name: "Baixar arquivo" }).click();
    const download = await result;
    assert.equal(download.suggestedFilename(), name);
    assert.deepEqual(readFileSync(await download.path()), buffer);
  }
  if (process.env.TEST_STUDIO === "1") {
    await printButton.click();
    await p.getByText(/Abertura solicitada/).waitFor({ timeout: 10000 });
    console.log("Abertura real solicitada pelo botão no Chromium");
  }
  await checkDownload("Peça.stl", stl);
  await putFile("falso.stl", Buffer.from("inválido"));
  await click("Salvar");
  await p.getByText(/Arquivo inválido/).waitFor();
  await click("Desfazer alteração");
  await checkDownload("Peça.stl", stl);
  const zip = new JSZip();
  zip.file("[Content_Types].xml", "<Types/>");
  zip.file("_rels/.rels", "<Relationships/>");
  zip.file(
    "3D/3dmodel.model",
    '<model><resources><object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources><build><item objectid="1"/></build></model>',
  );
  const mf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  await putFile("modelo.3mf", mf);
  await license.selectOption({ index: 1 });
  const secondId = await license.inputValue();
  await click("Salvar");
  await click("Teste");
  assert.equal(await license.inputValue(), secondId);
  await checkDownload("modelo.3mf", mf);
  await license.selectOption("");
  await click("Remover arquivo");
  await click("Salvar");
  await click("Teste");
  assert(await printButton.isDisabled());
  assert.equal(await license.inputValue(), "");
  assert.equal(
    await p.getByRole("link", { name: "Baixar arquivo" }).count(),
    0,
  );
  await putFile("modelo.3mf", mf);
  console.log("STL, 3MF, download, rejeição, remoção e licenças OK");
  await fill("Nome", "Peça");
  await click("Salvar");
  await click("Peça");
  await click("Criar variação");
  await fill("SKU", "B");
  await click("Salvar");
  await p.getByText("2 registros").waitFor();
  console.log("Login, foto, cadastro, edição e variação OK");
  await p.setViewportSize({ width: 375, height: 760 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.getByRole("button", { name: "Menu", exact: true }).focus();
  await p.keyboard.press("Tab");
  assert.equal(
    await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
    "Trocar tema",
  );
  await click("Menu");
  await click("Relatórios");
  let excel = p.waitForEvent("download");
  await click("Excel");
  assert((await excel).suggestedFilename().endsWith(".xlsx"));
  await click("Menu");
  await click("Precificação");
  await fill("Peso", "100");
  await fill("Preço por kg", "120");
  await p.getByText(/12,00/).first().waitFor();
  console.log("Mobile, foco e simulador OK");
  let post = (path, data = {}) =>
    p.request.post(url + "/" + path, { data }).then((a) => a.json());
  let a = await post("state");
  let save = (kind, row) =>
    post("save", { kind, row, revision: a.revision, token: randomUUID() });
  async function add(k, r) {
    a = await save(k, r);
    assert(a.d, a.error);
  }
  await add("Regras", {
    ...a.d.Regras[0],
    f: { ...a.d.Regras[0].f, energia: "0" },
  });
  assert.equal(a.d.Regras.length, 2);
  let id = a.d.Produtos[0].id;
  await add("Estoque", { Item: id, Quantidade: 1, Motivo: "Entrada" });
  await add("Clientes", { Nome: "Teste" });
  await add("Canais", { Nome: "Loja teste", Percentual: 10 });
  let v = {
    Cliente: a.d.Clientes[0].id,
    Canal: 2,
    Data: "2026-12-01",
    Estado: "Venda",
    Itens: [{ Produto: id, Quantidade: 1, Unitário: 9 }],
    Pagamento: "Pix",
    Financeiro: "Pago",
    Entrega: "Entregue",
  };
  let race = await Promise.all([save("Vendas", v), save("Vendas", v)]);
  assert.equal(race.filter((r) => r.d).length, 1);
  a = await post("state");
  assert.equal(a.d.Produtos[0].Total, 0);
  assert((await save("Vendas", v)).error);
  await p.setViewportSize({ width: 1280, height: 850 });
  await p.reload();
  await click("Coleções");
  if (process.env.DOCS_SCREENSHOTS) {
    for (const [i, cor] of ["Azul", "Preto", "Branco"].entries()) {
      await add("Filamentos", {
        Código: "F-00" + (i + 1),
        Aquisição: "2026-12-01",
        Marca: "Oficina",
        Cor: cor,
        Material: "PLA",
        Original: 1000,
        Restante: 50,
        Situação: "Aberto",
        Valor: 85,
        Mínimo: 100,
      });
    }
    await p.reload();
    for (const [menu, name] of [
      ["Painel", "painel"],
      ["Produtos", "produtos"],
      ["Filamentos", "filamentos"],
      ["Financeiro", "financeiro"],
      ["Precificação", "precificacao"],
    ]) {
      await click(menu);
      if (menu === "Precificação") {
        await fill("Peso", "100");
        await fill("Preço por kg", "85");
      }
      await capture(name);
    }
    await click("Coleções");
  }
  await click("Nova coleção");
  await fill("Nome", "Design");
  await fill("Descrição", "Coleção de teste");
  await p.locator("form input[type=file]").setInputFiles({
    name: "capa.png",
    mimeType: "image/png",
    buffer: demoImage ?? (await p.screenshot()),
  });
  await p.locator("form img").waitFor();
  await p.locator(".picker select").selectOption("Arte");
  await fill("Nome ou SKU", "B");
  assert.equal(await p.getByRole("checkbox").count(), 1);
  await p.getByRole("checkbox").check();
  await fill("Nome ou SKU", "peca");
  await p.getByRole("checkbox", { name: "Peça · A" }).check();
  await click("Subir A");
  await click("Salvar");
  await p.getByRole("link", { name: /Design/ }).click();
  await p.getByRole("heading", { name: "Design" }).waitFor();
  await p.reload();
  await p.locator(".productCard").first().waitFor();
  assert.match(await p.locator(".productCard").first().innerText(), /Peça · A/);
  assert.equal(await p.locator(".productCard").count(), 2);
  assert.equal(await p.locator(".collectionHero img").count(), 1);
  assert.equal(
    await p
      .locator(".realized strong")
      .nth(2)
      .innerText()
      .then((s) => s.replace(/\s/g, "")),
    "R$9,00",
  );
  await capture("colecoes");
  const snapshot = (await post("state")).revision;
  const metric = async (label) =>
    p
      .locator(".metrics article")
      .filter({ has: p.getByText(label, { exact: true }) })
      .last()
      .innerText()
      .then((t) => t.replace(/\s/g, ""));
  await fill("Quantidade de coleções", "3");
  await fill("Preço promocional por kit (R$)", "8");
  assert.match(await metric("Total de peças"), /6$/);
  assert.match(await metric("Lucro estimado"), /60,00/);
  await p.getByText("660 g · 0,66 kg", { exact: true }).first().waitFor();
  await p.getByText(/Venda com prejuízo/).waitFor();
  await p
    .getByLabel("Canal de venda", { exact: true })
    .selectOption(String(a.d.Canais[0].id));
  await p.getByText(/Venda com prejuízo.*2,80/).waitFor();
  await p.getByText(/Material insuficiente/).waitFor();
  assert.equal((await post("state")).revision, snapshot);
  await p.setViewportSize({ width: 375, height: 760 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 1280, height: 850 });
  await p.locator(".productCard").first().click();
  await fill("Nome", "Atualizada");
  await fill("Peso (g)", "150");
  await click("Salvar");
  await p.locator(".productCard").filter({ hasText: "Atualizada" }).waitFor();
  await p.getByText("810 g · 0,81 kg", { exact: true }).first().waitFor();
  await click("Editar coleção");
  await click("Remover A");
  await click("Salvar");
  await p.getByRole("heading", { name: "Produtos (1)" }).waitFor();
  await p.getByText("330 g · 0,33 kg", { exact: true }).first().waitFor();
  console.log(
    "Simulação, prejuízo, estoque, recálculo e preservação da revisão OK",
  );
  await click("Editar coleção");
  await click("Duplicar");
  await click("Salvar");
  await p.getByRole("link", { name: /cópia/ }).click();
  await click("Editar coleção");
  await click("Arquivar");
  await p.getByText("Arquivada", { exact: true }).waitFor();
  await click("Editar coleção");
  p.once("dialog", (dialog) => dialog.accept());
  await click("Excluir");
  await p.getByRole("link", { name: /Design/ }).waitFor();
  await p.setViewportSize({ width: 375, height: 760 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  a = await post("state");
  assert.equal(a.d.Coleções.length, 1);
  assert.deepEqual(a.d.Coleções[0].Produtos, [id]);
  assert.equal(a.d.Produtos.length, 2);
  assert.equal(a.d.Vendas.length, 1);
  assert(
    (await save("Coleções", { ...a.d.Coleções[0], Produtos: [id, id] })).error,
  );
  console.log(
    "Coleções • capa, filtro, ordem, produto, indicadores, persistência, arquivo e exclusão OK",
  );
  await add("Usuários", {
    Nome: "Conta Consulta",
    Login: "consulta",
    Senha: key,
    Confirmação: key,
    Perfil: "Consulta",
  });
  const beforeBackup = await post("state");
  const archive = (await post("backup/save")).history[0].path;
  const keyData = await post("backup/key", { password: key });
  assert.equal(keyData.key.length, 64);
  assert(
    (
      await post("restore", {
        file: Buffer.from("inválido").toString("base64"),
        password: key,
      })
    ).error,
  );
  await p.setViewportSize({ width: 1280, height: 850 });
  await click("Backup e restauração");
  await p.getByText("Restaurar backup completo", { exact: true }).click();
  await p.getByLabel("Arquivo de backup").setInputFiles(archive);
  await p.locator("details").getByLabel("Senha atual").fill(key);
  p.once("dialog", (dialog) => dialog.accept());
  await click("Restaurar");
  await p.getByRole("heading", { name: "Entrar" }).waitFor();
  await post("login", { Login: "admin", Senha: key });
  assert.deepEqual((await post("state")).d, beforeBackup.d);
  assert(
    (await post("backup/status")).history.some(
      (h) => h.kind === "Antes da restauração",
    ),
  );
  console.log("Restauração pela interface e cópia de segurança OK");
  await post("logout");
  assert.equal(
    (await p.request.post(url + "/state", { data: {} })).status(),
    401,
  );
  await post("login", { Login: "consulta", Senha: key });
  assert((await post("backup/status")).error);
  assert((await post("setup", {})).error);
  assert.equal(
    (await p.request.post(url + "/appearance", { data: baseline })).status(),
    403,
  );
  assert.equal(
    (await p.request.post(url + "/appearance/image", { data: {} })).status(),
    403,
  );
  await p.setViewportSize({ width: 1280, height: 850 });
  await p.goto(url);
  await p.getByRole("heading", { name: "Visão geral" }).waitFor();
  assert.equal(
    await p
      .getByRole("button", { name: "Aparência e identidade visual" })
      .count(),
    0,
  );
  assert.equal(
    (await save("Clientes", { Nome: "Teste" })).error,
    "Acesso negado",
  );
  assert.equal(
    (await post("imprimir", { id, revision: a.revision })).error,
    "Impressão disponível para operadores no computador local.",
  );
  console.log("Versões, concorrência, estoque e autorização OK");
  execFileSync(
    process.execPath,
    ["scripts/backup.ts", "backup", dir + "/backup.db"],
    {
      env: { ...process.env, DB: db },
    },
  );
  execFileSync(
    process.execPath,
    ["scripts/backup.ts", "restore", dir + "/backup.db"],
    {
      env: { ...process.env, DB: dir + "/copy.db" },
    },
  );
  let copy = new DatabaseSync(dir + "/copy.db");
  assert.equal(
    copy.prepare("pragma integrity_check").get().integrity_check,
    "ok",
  );
  assert.equal(
    JSON.parse(copy.prepare("select body from state").get().body as string)
      .Vendas.length,
    1,
  );
  assert.deepEqual(
    Buffer.from(
      copy.prepare("select content from product_files").get()
        .content as Uint8Array,
    ),
    mf,
  );
  copy.close();
  console.log("Cópia reaberta OK");
} finally {
  s.kill();
  await b?.close();
}
