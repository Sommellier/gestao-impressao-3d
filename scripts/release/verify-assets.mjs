import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { installers } from "../../src/config/artifacts.ts";
import { program } from "../../src/config/program.ts";
import { getBytes, update } from "../../src/services/updates.ts";
const repo = process.env.GITHUB_REPOSITORY;
const version = program.version;
const tag = "v" + version;
const files = [
  ...installers.map((s) => "Gestao3D-" + version + "-" + s),
  "release.json",
  "release.sig",
  "release.pub",
  "SHA256SUMS",
  "Fontes-nativas.tar",
];
const hash = (b) => "sha256:" + createHash("sha256").update(b).digest("hex");
function check(assets) {
  assert.deepEqual(assets.map((a) => a.name).sort(), [...files].sort());
  for (const { name, size, state, digest } of assets) {
    const bytes = read(name === "release.pub" ? name : "dist/" + name);
    assert.equal(state, "uploaded");
    assert.equal(size, bytes.length);
    if (digest) assert.equal(digest, hash(bytes));
  }
}
async function verifyPublic() {
  const data = JSON.parse(
    await getBytes(
      "https://api.github.com/repos/" + repo + "/releases/latest",
      1000000,
    ),
  );
  assert.equal(data.tag_name, tag);
  assert(!data.draft && !data.prerelease);
  check(data.assets);
  for (const a of data.assets) {
    assert.equal(
      a.browser_download_url,
      "https://github.com/" + repo + "/releases/download/" + tag + "/" + a.name,
    );
    assert.equal(
      hash(await getBytes(a.browser_download_url, a.size)),
      a.digest,
    );
  }
  // Simula a consulta de uma versão anterior só neste processo de CI.
  program.version = "0.0.0";
  assert.equal((await update(repo, "", () => assert.fail())).version, version);
}
if (process.argv[2] === "draft") {
  const draft = JSON.parse(read(0, "utf8"));
  assert(draft.isDraft && !draft.isPrerelease);
  assert.equal(draft.tagName, tag);
  assert.equal(draft.targetCommitish, process.env.GITHUB_SHA);
  check(draft.assets);
} else {
  assert.equal(process.argv[2], "public");
  for (let attempt = 0; ; attempt++) {
    try {
      await verifyPublic();
      break;
    } catch (e) {
      if (attempt === 3) throw e;
      await wait(15000);
    }
  }
}
