import { SaxesParser } from "saxes";
import sharp from "sharp";
import { ensure } from "../domain/model.ts";
import {
  initial,
  original,
  presets,
  warnings,
} from "../modules/configuracoes/theme.ts";
import type { DatabaseSync } from "node:sqlite";

function safeSvg(buffer: Buffer) {
  const xml = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  const allowed = new Set(
    "svg g path rect circle ellipse polygon polyline line title desc defs linearGradient radialGradient stop clipPath mask text tspan".split(
      " ",
    ),
  );
  const parser = new SaxesParser({ xmlns: true });
  let nodes = 0;
  const fail = () => {
    throw Error("SVG com recurso não permitido. Use um SVG simples ou PNG.");
  };
  parser.on("doctype", fail);
  parser.on("processinginstruction", fail);
  parser.on("opentag", (tag) => {
    if (
      !allowed.has(tag.name) ||
      (++nodes === 1 && tag.name !== "svg") ||
      nodes > 5000
    )
      fail();
    for (const attr of Object.values(tag.attributes)) {
      if (
        /^on|href|src|base/i.test(attr.local) ||
        (/[\\@]|javascript:|data:|file:|https?:|\/\*/i.test(
          attr.value.replace(/url\(#[\w.-]+\)/gi, ""),
        ) &&
          !attr.name.startsWith("xmlns"))
      )
        fail();
      if (/url\s*\(/i.test(attr.value.replace(/url\(#[\w.-]+\)/gi, ""))) fail();
    }
  });
  parser.write(xml).close();
}
export async function convertImage(key: string, value: string, upload = false) {
  ensure(["logo", "icon", "favicon"].includes(key));
  if (!upload && value === "") return "";
  ensure(
    typeof value === "string" && value.length < 3000000,
    "Imagem acima de 2 MB.",
  );
  const match = value.match(
    /^data:image\/(png|jpeg|webp|svg\+xml);base64,([a-zA-Z0-9+/]+={0,2})$/,
  );
  ensure(match && (upload || match[1] === "png"), "Use PNG, JPG, WEBP ou SVG.");
  const buffer = Buffer.from(match![2], "base64");
  ensure(buffer.length <= 2097152, "Imagem acima de 2 MB.");
  const type = match![1].split("+")[0];
  if (type === "svg") safeSvg(buffer);
  const limit = key === "logo" ? 768 : key === "icon" ? 256 : 64;
  const image = sharp(buffer, { limitInputPixels: 12000000, failOn: "error" });
  const m = await image.metadata();
  ensure(
    m.format === type && (!m.pages || m.pages === 1),
    "Tipo de imagem incompatível.",
  );
  const png = await image
    .rotate()
    .resize(limit, key === "logo" ? 320 : limit, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .png()
    .toBuffer();
  return "data:image/png;base64," + png.toString("base64");
}
export function appearanceStore(db: DatabaseSync) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS appearance (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, body TEXT NOT NULL CHECK(json_valid(body)), author TEXT, updated TEXT)",
  );
  db.prepare(
    "INSERT OR IGNORE INTO appearance(id,revision,body) VALUES(1,0,?)",
  ).run(JSON.stringify(initial));
  const read = () => {
    const row = db
      .prepare("SELECT revision,body FROM appearance WHERE id=1")
      .get()!;
    return {
      revision: Number(row.revision),
      theme: JSON.parse(String(row.body)),
    };
  };
  async function prepare(v: any) {
    const theme = structuredClone(initial);
    for (const k of ["name", "title", "slogan"]) {
      ensure(
        typeof v[k] === "string" &&
          v[k].trim().length <= 80 &&
          (k === "slogan" || v[k].trim()),
        "Confira os campos da identidade.",
      );
      theme[k] = v[k].trim();
    }
    for (const k of Object.keys(original)) theme.colors[k] = v.colors[k];
    ensure(!warnings(theme.colors).length, "Verifique as cores e o contraste.");
    theme.preset =
      Object.hasOwn(presets, v.preset) &&
      JSON.stringify(presets[v.preset]) === JSON.stringify(theme.colors)
        ? v.preset
        : "Personalizado";
    for (const k of ["logo", "icon", "favicon"])
      theme[k] = await convertImage(k, v[k]);
    return theme;
  }
  function publish(theme: any, revision: number, login: string) {
    const result = db
      .prepare(
        "UPDATE appearance SET revision=revision+1,body=?,author=?,updated=? WHERE id=1 AND revision=?",
      )
      .run(JSON.stringify(theme), login, new Date().toISOString(), revision);
    ensure(
      result.changes === 1,
      "Outro administrador salvou alterações. Recarregue a página.",
    );
    return read();
  }
  async function save(input: any, login: string) {
    return publish(await prepare(input.theme), input.revision, login);
  }
  return { read, save, prepare, publish };
}
