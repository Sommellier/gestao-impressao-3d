import { basename, dirname } from "node:path";
import { readFileSync, statSync } from "node:fs";
import { program } from "../config/program.ts";
import { ensure } from "../domain/model.ts";
import { journal, discard } from "../../desktop/activation.cjs";
import { update } from "./updates.ts";
import { install } from "./installer.ts";

export function updateCenter(location: string, backup: any, desktop: any) {
  const home = dirname(location),
    log = journal(home);
  let installing = false,
    busy = false,
    progress: any = {};
  function status() {
    const {
      enabled,
      automatic,
      checkedAt,
      installedAt,
      history,
      latest,
      checkMessage,
    } = log.read();
    return {
      enabled,
      automatic,
      checkedAt,
      checkMessage,
      installedAt,
      history,
      latest,
      progress,
      busy,
    };
  }
  function preferences(b, admin) {
    if (typeof b.enabled === "boolean" || typeof b.automatic === "boolean") {
      ensure(
        admin && !busy,
        "Apenas administradores podem alterar as preferências.",
      );
      const previous = log.read();
      const enabled = b.enabled ?? previous.enabled;
      log.write({
        enabled,
        automatic: enabled && (b.automatic ?? previous.automatic),
      });
    }
    return status();
  }
  async function run(version: string | undefined, authorized: () => boolean) {
    ensure(!busy, "Já existe uma atualização em andamento.");
    if (version)
      ensure(
        authorized() &&
          typeof version === "string" &&
          /^\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(version),
        "Entre como administrador.",
      );
    busy = true;
    installing = !!version;
    const stage = (name: string, received?: number, total?: number) => {
      progress = { name, received, total };
      if (version && !received) desktop.stage?.(name);
    };
    stage("Verificando atualização");
    try {
      if (version) log.write({ preparing: { version } });
      const repo = readFileSync("repository.txt", "utf8").trim();
      ensure(
        repo === "Sommellier/gestao-impressao-3d",
        "Repositório oficial não configurado.",
      );
      const result = await update(
        repo,
        home,
        () => {
          ensure(authorized(), "Sessão expirada.");
          backup.save("Antes da atualização");
        },
        version,
        undefined,
        stage,
        statSync(location).size,
      );
      if (!version) {
        log.write({
          checkedAt: new Date().toISOString(),
          checkMessage: result.message,
          latest: result.version ? result : null,
        });
        progress = {};
        busy = false;
        return { ...result, ...status() };
      }
      ensure(result.target && authorized());
      log.write({
        preparing: { version, dir: basename(dirname(result.target)) },
      });
      stage("Instalando atualização");
      const target = await install(
        result.target,
        version,
        result.sha256,
        backup.snapshot,
      );
      ensure(authorized(), "Sessão expirada.");
      stage("Reiniciando o sistema");
      desktop.activate(target);
      return { message: progress.name };
    } catch (error) {
      const message = error.message?.startsWith("Espaço insuficiente")
        ? error.message
        : version
          ? "Atualização interrompida. A versão instalada foi mantida. Tente novamente."
          : "Não foi possível verificar atualizações. Continue usando o sistema local.";
      busy = false;
      if (version) {
        desktop.stage?.("");
        const preparing = log.read().preparing;
        if (preparing?.dir) discard(home, preparing);
        log.record(
          {
            version,
            status: "Falha",
            message: progress.name + " • " + message,
          },
          { preparing: null, automatic: false },
        );
      }
      console.error(
        JSON.stringify({
          event: "update-failed",
          version: version || program.version,
          step: progress.name,
          code: error.code || error.name,
        }),
      );
      progress = {};
      return { message, ...status() };
    }
  }
  return { run, preferences, locked: () => busy && installing };
}
