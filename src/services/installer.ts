import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  chmodSync,
  readFileSync,
  renameSync,
  unlinkSync,
  existsSync,
  statfsSync,
  writeFileSync,
  statSync,
} from "node:fs";
import { join, dirname, basename } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { program } from "../config/program.ts";
const exec = promisify(execFile);
export function checkSpace(
  folder: string,
  size: number,
  dbSize: number,
  space = statfsSync(folder),
) {
  if (
    space.bavail * space.bsize <
    size + Math.max(3 * size, 1024 ** 3) + dbSize * 5
  )
    throw Error("Espaço insuficiente para instalar e preservar os dados.");
}
export async function install(
  target: string,
  version: string,
  hash: string,
  snapshot: () => Buffer,
) {
  const root = dirname(target),
    app = join(root, "app");
  assert(
    createHash("sha256").update(readFileSync(target)).digest("hex") === hash,
  );
  const opts = {
    timeout: 240000,
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
    cwd: root,
  };
  const kind =
    process.platform === "win32"
      ? "windows"
      : target.endsWith(".AppImage")
        ? "portable"
        : "deb";
  if (kind === "windows") {
    await exec(target, ["/S", "/GESTAOUPDATE", "/D=" + app], {
      ...opts,
      windowsVerbatimArguments: true,
    });
  } else if (kind === "portable") {
    chmodSync(target, 0o700);
    await exec(target, ["--appimage-extract"], opts);
    renameSync(join(root, "squashfs-root"), app);
  } else {
    await exec("/usr/bin/dpkg-deb", ["--extract", target, root], opts);
    renameSync(join(root, "opt", "gestao3d"), app);
  }
  const resources = join(app, "resources", "app");
  const next = JSON.parse(
    readFileSync(join(resources, "program.json"), "utf8"),
  );
  assert(next.id === program.id && next.version === version);
  for (const name of [
    "main.cjs",
    "server.cjs",
    "bridge.cjs",
    "activation.cjs",
    "launcher.cjs",
    "public/app.js",
    "release.pub",
    "repository.txt",
    kind === "windows" ? "node.exe" : "node",
  ])
    assert(statSync(join(resources, name)).size > 0);
  assert(
    readFileSync(join(resources, "release.pub")).equals(
      readFileSync("release.pub"),
    ),
  );
  assert(
    readFileSync(join(resources, "repository.txt"), "utf8").trim() ===
      readFileSync("repository.txt", "utf8").trim(),
  );
  assert(
    existsSync(join(app, kind === "windows" ? "Gestao3D.exe" : "gestao3d")),
  );
  unlinkSync(target);
  const copy = snapshot();
  const path = join(root, "snapshot.db");
  writeFileSync(path, copy, { flag: "wx", mode: 0o600, flush: true });
  assert(readFileSync(path).equals(copy));
  return { dir: basename(root), version, kind };
}
