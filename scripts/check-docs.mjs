import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
import { program } from "../src/config/program.ts";
import { installers } from "../src/config/artifacts.ts";
const files = new Set(
  execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean),
);
const read = (f) => readFileSync(f, "utf8");
// Preserve endereços já divulgados mesmo quando nenhum guia novo aponta para eles.
const published = [
  "BACKUP",
  "CODE_OF_CONDUCT",
  "CONTRIBUTING",
  "INSTALACAO",
  "PRIVACIDADE",
  "PUBLICACAO",
  "RELATORIO",
  "SECURITY",
  "TESTES",
  "THIRD_PARTY",
  "docs/ARCHITECTURE",
  "docs/BACKUP",
  "docs/ESTRUTURA",
  "docs/INSTALACAO",
  "docs/INSTALLATION",
  "docs/PRIVACIDADE",
  "docs/PRIVACY",
  "docs/PUBLICACAO",
  "docs/RELATORIO",
  "docs/RELEASING",
  "docs/TESTES",
  "docs/TESTING",
];
for (const name of published)
  assert(files.has(name + ".md"), "Endereço removido: " + name + ".md");
const mainUrl = "https://github.com/Sommellier/gestao-impressao-3d/blob/main/";
const images = new Set();
let links = 0;
for (const path of files) {
  if (!path.endsWith(".md")) continue;
  const contents = read(path)
    .replace(/\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)/g, "![$1]($2) [$1]($3)")
    .replace(/```[\s\S]*?```/g, "");
  for (const match of contents.matchAll(
    /(!?)\[[^\]]*\]\(([^)]+)\)|^\[[^\]]+\]:\s*(\S+)/gm,
  )) {
    const url = (match[2] || match[3]).split("?")[0];
    const onMain = url.startsWith(mainUrl);
    if (onMain)
      assert(
        files.has(decodeURIComponent(url.slice(mainUrl.length).split("#")[0])),
        path + " → " + url,
      );
    if (/^(https?:|mailto:)/.test(url)) continue;
    const [name, anchor] = decodeURIComponent(url).split("#");
    const target = name ? relative(".", resolve(dirname(path), name)) : path;
    assert(files.has(target), path + " → " + url);
    if (anchor) {
      const headings = [...read(target).matchAll(/^#+\s+(.+)$/gm)].map((m) =>
        m[1]
          .trim()
          .toLowerCase()
          .replace(/[^\p{L}\p{N} _-]/gu, "")
          .replaceAll(" ", "-"),
      );
      assert(headings.includes(anchor), path + " → " + url);
    }
    if (match[1]) images.add(target);
    links++;
  }
}
for (const f of files)
  if (f.startsWith("docs/screenshots/") && f.endsWith(".png")) images.add(f);
for (const image of images) await sharp(image, { failOn: "error" }).stats();
const readme = read("README.md");
assert(
  readme.includes(
    "https://github.com/Sommellier/gestao-impressao-3d/releases/latest",
  ),
);
assert(read("CHANGELOG.md").includes("## " + program.version + " "));
for (const f of ["README.md", "docs/usuario/INSTALACAO.md"]) {
  const text = read(f);
  assert(!/Gestao3D-\d+\.\d+\.\d+/.test(text));
  for (const suffix of installers)
    assert(text.includes(suffix.slice(suffix.lastIndexOf("."))));
}
console.log(links + " links internos e " + images.size + " imagens conferidos");
