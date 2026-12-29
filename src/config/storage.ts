import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { program } from "./program.ts";
const profile =
  process.platform === "win32"
    ? process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local")
    : process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
export const location = resolve(
  process.env.DB || join(profile, program.id, "gestao.db"),
);
