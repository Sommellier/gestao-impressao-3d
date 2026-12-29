import { join } from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
for (const dir of ["linux", "win32"]) {
  const out = ".build/" + dir + "/resources/app";
  const paths = readdirSync(out, { recursive: true, encoding: "utf8" });
  assert(!paths.some((f) => /\.(db|sqlite|3mf|stl|g3backup|env|key)$/.test(f)));
  for (const f of [
    "main.cjs",
    "public/app.js",
    "public/index.html",
    "server.cjs",
  ]) {
    const payload = readFileSync(join(out, f), "utf8");
    assert(!/\/home\/[^/]+\/Documentos|BEGIN PRIVATE KEY/i.test(payload));
  }
}
console.log("Pacotes sem dados locais nas verificações de inclusão");
