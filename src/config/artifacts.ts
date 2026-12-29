import assert from "node:assert/strict";
export function suffix(platform: string, arch: string, portable: boolean) {
  assert(arch === "x64" && ["linux", "win32"].includes(platform));
  return platform === "win32"
    ? "Windows-x64.exe"
    : portable
      ? "Linux-x86_64.AppImage"
      : "Linux-amd64.deb";
}
export const installers = [
  suffix("win32", "x64", false),
  suffix("linux", "x64", false),
  suffix("linux", "x64", true),
];
