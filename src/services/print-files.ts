import { Readable } from "node:stream";
import JSZip from "jszip";
import { SaxesParser } from "saxes";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { createHash } from "node:crypto";
import { ensure } from "../domain/model.ts";
import type { DatabaseSync } from "node:sqlite";

export const limit = 100 * 1024 * 1024;
function validStl(data: Buffer) {
  if (data.length >= 134 && 84 + 50 * data.readUInt32LE(80) === data.length) {
    for (let offset = 84; offset < data.length; offset += 50)
      for (let j = 0; j < 48; j += 4)
        if (!Number.isFinite(data.readFloatLE(offset + j))) return false;
    return true;
  }
  if (!/^\s*solid\b/i.test(data.subarray(0, 128).toString())) return false;
  let phase = 0,
    count = 0;
  for (let start = 0; start < data.length;) {
    let end = data.indexOf(10, start);
    if (end < 0) end = data.length;
    if (end - start > 4096) return false;
    const [tag, ...args] = data
      .toString("utf8", start, end)
      .trim()
      .toLowerCase()
      .split(/\s+/);
    start = end + 1;
    if (!tag) continue;
    if (!phase && tag === "solid") {
      phase = 1;
      continue;
    }
    if (phase === 1 && tag === "endsolid") {
      phase = 0;
      continue;
    }
    if (
      tag !==
      [
        "",
        "facet",
        "outer",
        "vertex",
        "vertex",
        "vertex",
        "endloop",
        "endfacet",
      ][phase]
    )
      return false;
    if (
      (phase === 1 && args.shift() !== "normal") ||
      (phase === 2 && args.join(" ") !== "loop")
    )
      return false;
    if (
      (phase === 1 || (phase >= 3 && phase <= 5)) &&
      (args.length !== 3 || !args.every((n) => Number.isFinite(Number(n))))
    )
      return false;
    if (++phase === 8) {
      phase = 1;
      count++;
    }
  }
  return !phase && count > 0;
}
async function valid3mf(data: Buffer) {
  if (data.readUInt32LE(0) !== 0x04034b50) return false;
  const zip = await JSZip.loadAsync(data);
  const entries = Object.values(zip.files);
  if (
    entries.length > 4096 ||
    !zip.file("[Content_Types].xml") ||
    !zip.file("_rels/.rels")
  )
    return false;
  let size = 0,
    geometry = false,
    build = false;
  for (const entry of entries) {
    if (entry.dir) continue;
    const name = entry.unsafeOriginalName ?? entry.name;
    if (
      name !== entry.name ||
      name.startsWith("/") ||
      name.includes("\\") ||
      name.includes("\0") ||
      name.includes(":")
    )
      return false;
    const xml = entry.name.toLowerCase().endsWith(".model");
    const parser = xml ? new SaxesParser({ xmlns: true }) : null;
    const decoder = new TextDecoder("utf8", { fatal: true });
    let root = false;
    parser?.on("doctype", () => {
      throw Error("DTD inválido");
    });
    parser?.on("opentag", (tag) => {
      if (!root && tag.local !== "model") throw Error("Modelo inválido");
      root = true;
      if (
        tag.local === "triangle" &&
        ["v1", "v2", "v3"].every((k) => tag.attributes[k])
      )
        geometry = true;
      if (tag.local === "item" && tag.attributes.objectid) build = true;
    });
    for await (const chunk of new Readable({ read() {} }).wrap(
      entry.nodeStream(),
    )) {
      size += chunk.length;
      if (size > 512 * 1024 * 1024) return false;
      if (parser) parser.write(decoder.decode(chunk, { stream: true }));
    }
    if (parser) parser.write(decoder.decode()).close();
  }
  return geometry && build;
}
export async function validateFile(file: File) {
  const name = file.name.normalize("NFC");
  ensure(
    Buffer.byteLength(name) <= 175 &&
      !/[\\/\x00-\x1f\x7f]/.test(name) &&
      /\.(stl|3mf)$/i.test(name),
    "Selecione um arquivo STL ou 3MF.",
  );
  ensure(file.size > 0 && file.size <= limit, "O limite é 100 MB por modelo.");
  const bytes = Buffer.from(await file.arrayBuffer());
  let valid = false;
  try {
    valid = /\.stl$/i.test(name) ? validStl(bytes) : await valid3mf(bytes);
  } catch {}
  ensure(valid, "Arquivo inválido ou sem geometria 3D compatível.");
  return { name, bytes };
}

export function persistFile(
  db: DatabaseSync,
  d: any,
  b: any,
  file?: { name: string; bytes: Buffer },
) {
  const id = b.id ?? d.Produtos[0].id;
  if (b.action === "delete" || b.removeFile) {
    db.prepare("delete from product_files where product=?").run(id);
    if (!b.action) delete d.Produtos.find((p) => p.id === id).Arquivo;
  } else if (file) {
    db.prepare(
      "insert or replace into product_files(product,name,content) values(?,?,?)",
    ).run(id, file.name, file.bytes);
    d.Produtos.find((p) => p.id === id).Arquivo = {
      nome: file.name,
      tamanho: file.bytes.length,
    };
  }
}

export function studioArgs(path: string) {
  return [
    "run",
    "--file-forwarding",
    "com.bambulab.BambuStudio",
    "@@",
    path,
    "@@",
  ];
}
export async function openStudio(model: { name: string; content: Uint8Array }) {
  ensure(
    process.platform === "win32" ||
      (process.platform === "linux" &&
        (process.env.DISPLAY || process.env.WAYLAND_DISPLAY)),
    "Abra o programa na sessão gráfica local.",
  );
  ensure(!/[\\/:]/.test(model.name) && /\.(3mf|stl)$/i.test(model.name));
  const dir = join(homedir(), ".cache", "gestao-impressao-3d", "impressao");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const key = createHash("sha256")
    .update(model.content)
    .digest("hex")
    .slice(0, 12);
  const path = join(dir, key + "-" + model.name);
  writeFileSync(path, model.content, { mode: 0o600 });
  await new Promise<void>((resolve, reject) => {
    const win = process.platform === "win32";
    const child = spawn(
      win
        ? join(
            process.env.ProgramFiles || "C:\\Program Files",
            "Bambu Studio",
            "bambu-studio.exe",
          )
        : "/usr/bin/flatpak",
      win ? [path] : studioArgs(path),
      {
        stdio: "ignore",
        detached: true,
      },
    );
    const timer = setTimeout(() => {
      child.unref();
      resolve();
    }, 1800);
    function fail() {
      clearTimeout(timer);
      reject(
        Error("Não foi possível abrir o Bambu Studio. Confira a instalação."),
      );
    }
    child.once("error", fail);
    child.once("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else fail();
    });
  });
}
