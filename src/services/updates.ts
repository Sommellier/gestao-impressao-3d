import { createHash, verify } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { program } from "../config/program.ts";
import { checkSpace } from "./installer.ts";
import { suffix } from "../config/artifacts.ts";
import assert from "node:assert/strict";

export function newer(candidate: string, current = program.version) {
  const parts = (v: string) => {
    assert(/^(0|[1-9]\d{0,7})(\.(0|[1-9]\d{0,7})){2}$/.test(v));
    return v.split(".").map(Number);
  };
  const a = parts(candidate),
    b = parts(current);
  return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0;
}
export function authenticate(
  bytes: Buffer,
  signature: Buffer,
  key: string,
  version: string,
  file: string,
) {
  assert(verify(null, bytes, key, signature));
  const m = JSON.parse(bytes.toString());
  assert(
    m.version === version &&
      newer(version) &&
      m.id === program.id &&
      typeof m.notes === "string",
  );
  const item = m.files[file];
  assert(
    /^[a-f0-9]{64}$/.test(item.sha256) &&
      Number.isSafeInteger(item.size) &&
      item.size > 0 &&
      item.size <= 400 * 1024 * 1024,
  );
  return {
    date: m.date,
    notes: m.notes.slice(0, 4000),
    ...{ size: item.size, sha256: item.sha256 },
  };
}
export class ReleaseNotFound extends Error {}

export async function getBytes(
  url: string,
  max: number,
  progress?: (count: number) => void,
) {
  for (let i = 0; i < 3; i++) {
    const u = new URL(url);
    assert(
      u.protocol === "https:" &&
        [
          "api.github.com",
          "github.com",
          "release-assets.githubusercontent.com",
          "objects.githubusercontent.com",
        ].includes(u.host),
    );
    const r = await fetch(u, {
      redirect: "manual",
      signal: AbortSignal.timeout(max > 1000000 ? 300000 : 15000),
      headers: { "User-Agent": "Gestao3D" },
    });
    if ([301, 302, 307, 308].includes(r.status)) {
      await r.body?.cancel();
      url = r.headers.get("location")!;
      continue;
    }
    if (
      r.status === 404 &&
      u.host === "api.github.com" &&
      u.pathname.endsWith("/releases/latest")
    ) {
      await r.body?.cancel();
      throw new ReleaseNotFound();
    }
    assert(r.ok && r.body && Number(r.headers.get("content-length")) <= max);
    const chunks = [];
    let total = 0;
    for await (const chunk of r.body) {
      total += chunk.length;
      assert(total <= max);
      progress?.(total);
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  throw Error("Origem indisponível");
}
export async function update(
  repo: string,
  home: string,
  save: () => unknown,
  requested?: string,
  read = getBytes,
  stage: (name: string, received?: number, total?: number) => void = () => {},
  dbSize = 0,
) {
  if (!/^[\w-]+\/[\w-][\w.-]*$/.test(repo))
    return {
      message: "Repositório oficial ainda não configurado nesta compilação.",
    };
  let release;
  try {
    release = JSON.parse(
      (
        await read(
          "https://api.github.com/repos/" + repo + "/releases/latest",
          1000000,
        )
      ).toString(),
    );
  } catch (error) {
    if (!requested && error instanceof ReleaseNotFound)
      return {
        message:
          "Nenhuma versão estável disponível no GitHub. Você pode continuar usando o aplicativo.",
      };
    throw error;
  }
  assert(
    !release.draft && !release.prerelease && /^v\d/.test(release.tag_name),
  );
  const version = release.tag_name.slice(1);
  if (!newer(version)) {
    assert(!requested);
    return { message: "Seu sistema está atualizado" };
  }
  const file =
    "Gestao3D-" +
    version +
    "-" +
    suffix(
      process.platform,
      process.arch,
      !!process.env.APPIMAGE || process.env.GESTAO_PACKAGE === "portable",
    );
  const asset = (name: string, max: number, progress?: (n: number) => void) =>
    read(
      "https://github.com/" +
        repo +
        "/releases/download/v" +
        version +
        "/" +
        name,
      max,
      progress,
    );
  const { notes, sha256, size, date } = authenticate(
    await asset("release.json", 64000),
    await asset("release.sig", 128),
    readFileSync("release.pub", "utf8"),
    version,
    file,
  );
  if (!requested) return { version, notes, file, date };
  assert(requested === version);
  const folder = join(home, "Atualizacoes");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  checkSpace(folder, size, dbSize);
  stage("Baixando arquivos", 0, size);
  const bytes = await asset(file, size, (n) =>
    stage("Baixando arquivos", n, size),
  );
  stage("Validando integridade");
  assert(
    bytes.length === size &&
      createHash("sha256").update(bytes).digest("hex") === sha256,
  );
  const target = join(mkdtempSync(join(folder, "v" + version + "-")), file);
  writeFileSync(target, bytes, { flag: "wx", mode: 0o600 });
  try {
    stage("Realizando backup");
    save();
  } catch (e) {
    unlinkSync(target);
    throw e;
  }
  return { version, notes, file, target, sha256 };
}
