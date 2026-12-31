import { program } from "../src/config/program.ts";
import * as fs from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { build } from "esbuild";
const buildRoot = resolve(process.env.TOOLS || "/tmp/g3-build");
const target = process.argv[2];
if (!["win32", "linux"].includes(target)) throw Error("Use linux ou win32");
const windows = target === "win32";
const folder = resolve(".build", target);
const runtime = join(buildRoot, target);
const out = join(folder, "resources/app");
if (fs.existsSync(folder))
  fs.renameSync(folder, folder + "-anterior-" + Date.now());
fs.mkdirSync(out, { recursive: true });
fs.cpSync(runtime, folder, {
  recursive: true,
  filter: (p) => !p.endsWith("default_app.asar"),
});
const copy = (src, dest = src) =>
  fs.cpSync(src, join(out, dest), { recursive: true });
const write = (f, data) => fs.writeFileSync(join(out, f), data);
write("program.json", JSON.stringify(program));
write("repository.txt", process.env.RELEASE_REPOSITORY || "");
write(
  "package.json",
  JSON.stringify({
    name: program.id,
    productName: program.name,
    version: program.version,
    main: "main.cjs",
  }),
);
copy("LICENSE");
copy("docs/seguranca/TERCEIROS.md");
copy("docs/licenses");
copy("desktop/main.cjs", "main.cjs");
copy("desktop/bridge.cjs", "bridge.cjs");
copy("desktop/activation.cjs", "activation.cjs");
copy("desktop/launcher.cjs", "launcher.cjs");
const nodeFolder = join(
  buildRoot,
  "runtime-node/node_modules",
  windows ? "node-win-x64" : "node-linux-x64",
);
const bin = windows ? "node.exe" : "node";
copy(join(nodeFolder, "bin", bin), bin);
copy(
  join(buildRoot, "runtime-node/node_modules/node-linux-x64/LICENSE"),
  "NODE-LICENSE.txt",
);
for (const f of [
  "database/migrations/001.sql",
  "database/migrations/002.sql",
  "database/migrations/003.sql",
  "database/migrations/004.sql",
  "database/migrations/005.sql",
  "release.pub",
  "public/style.css",
  "public/index.html",
  "public/program.svg",
])
  copy(f);
const backend = await build({
  entryPoints: ["src/server.ts"],
  platform: "node",
  format: "cjs",
  target: "node24",
  bundle: true,
  external: ["sharp", "@aws-sdk/client-s3"],
  outfile: join(out, "server.cjs"),
  metafile: true,
});
const frontend = await build({
  entryPoints: ["src/app.tsx"],
  minify: true,
  bundle: true,
  outfile: join(out, "public/app.js"),
  metafile: true,
});
const licenses = new Set();
for (const path of [
  ...Object.keys(frontend.metafile.inputs),
  ...Object.keys(backend.metafile.inputs),
]) {
  let m = path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (m) licenses.add(m[1]);
}
let legal = "";
for (const dir of licenses) {
  for (const f of fs
    .readdirSync(dir)
    .filter((x) => /^(?:licen[cs]e|notice|copying)(\.(md|txt))?$/i.test(x)))
    legal += dir + "\n" + fs.readFileSync(join(dir, f), "utf8") + "\n";
}
write("LICENSES.txt", legal);
for (const dep of [
  "sharp",
  "@img/colour",
  "detect-libc",
  "semver",
  ...(windows
    ? ["@img/sharp-win32-x64"]
    : ["@img/sharp-linux-x64", "@img/sharp-libvips-linux-x64"]),
]) {
  const src = join(
    windows ? join(buildRoot, "win-sharp") : ".",
    "node_modules",
    dep,
  );
  copy(src, join("node_modules", dep));
}
const png = await sharp("public/program.svg").resize(512).png().toBuffer();
write("icon.png", png);
if (windows) {
  const tools = join(buildRoot, "tools/node_modules");
  const { default: ico } = await import(
    pathToFileURL(join(tools, "png-to-ico/index.js"))
  );
  const edit = await import(
    pathToFileURL(join(tools, "resedit/dist/index.js"))
  );
  const pe = await import(
    pathToFileURL(join(tools, "pe-library/dist/index.js"))
  );
  const icon = await ico(join(out, "icon.png"));
  write("icon.ico", icon);
  const src = join(folder, "electron.exe");
  const exe = pe.NtExecutable.from(fs.readFileSync(src), { ignoreCert: true });
  const res = pe.NtExecutableResource.from(exe);
  for (const group of edit.Resource.IconGroupEntry.fromEntries(res.entries)) {
    edit.Resource.IconGroupEntry.replaceIconsForResource(
      res.entries,
      group.id,
      group.lang,
      edit.Data.IconFile.from(icon).icons.map((x) => x.data),
    );
  }
  for (const info of edit.Resource.VersionInfo.fromEntries(res.entries)) {
    info.setFileVersion(...program.version.split(".").map(Number), 0, 1033);
    info.setProductVersion(...program.version.split(".").map(Number), 0, 1033);
    info.setStringValues(
      { lang: 1033, codepage: 1200 },
      {
        FileDescription: program.name,
        ProductName: program.name,
        OriginalFilename: "Gestao3D.exe",
        CompanyName: program.name,
        InternalName: program.id,
      },
    );
    info.outputToResourceEntries(res.entries);
  }
  res.outputResource(exe);
  fs.writeFileSync(join(folder, "Gestao3D.exe"), Buffer.from(exe.generate()));
  fs.unlinkSync(src);
} else fs.renameSync(join(folder, "electron"), join(folder, "gestao3d"));
console.log(folder);
