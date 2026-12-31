import { join } from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
for (const dir of ["linux", "win32"]) {
  const out = ".build/" + dir + "/resources/app";
  const paths = readdirSync(out, { recursive: true, encoding: "utf8" });
  assert(
    !paths.some((f) =>
      /\.(db.*|sqlite.*|3mf|stl|g3backup|env|key|pem|pfx|xlsx|jpe?g|webp|log)$/i.test(
        f,
      ),
    ),
  );
  for (const name of [
    "LICENSE",
    "docs/seguranca/TERCEIROS.md",
    "LICENSES.txt",
    "docs/licenses/AVISO-2.1.1.txt",
    "docs/licenses/LGPL-3",
    "docs/licenses/LGPL-2.1",
    "docs/licenses/GPL-3",
    "release.pub",
  ]) {
    assert(readFileSync(join(out, name)).length > 50);
  }
  for (const f of [
    "main.cjs",
    "activation.cjs",
    "launcher.cjs",
    "bridge.cjs",
    "public/app.js",
    "public/index.html",
    "server.cjs",
  ]) {
    const payload = readFileSync(join(out, f), "utf8");
    assert(!/\/home\/[^/]+\/Documentos|BEGIN PRIVATE KEY/i.test(payload));
  }
}
console.log("Pacotes sem dados locais nas verificações de inclusão");
