import { installers } from "../../src/config/artifacts.ts";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { sign, verify, createHash } from "node:crypto";
import { program } from "../../src/config/program.ts";
import assert from "node:assert/strict";
const version = program.version,
  files = {};
for (const suffix of installers) {
  const name = "Gestao3D-" + version + "-" + suffix,
    data = read("dist/" + name);
  files[name] = {
    size: data.length,
    sha256: createHash("sha256").update(data).digest("hex"),
  };
}
const bytes = Buffer.from(
  JSON.stringify(
    {
      version,
      id: program.id,
      date: new Date().toISOString(),
      notes: program.changes[0],
      files,
    },
    null,
    2,
  ),
);
const sig = sign(null, bytes, process.env.RELEASE_KEY || read(process.argv[2]));
assert(verify(null, bytes, read("release.pub"), sig));
write("dist/release.json", bytes);
write("dist/release.sig", sig);
