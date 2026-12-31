import { Field } from "../../components/Forms.tsx";
import { useState, useEffect } from "react";
import { program } from "../../config/program.ts";
export function Updates({ api, login = false }: any) {
  const [result, set] = useState<any>({}),
    [busy, wait] = useState(false),
    [auto, toggle] = useState(false);
  async function run(version?: string) {
    if (
      version &&
      !confirm(
        "Baixar a versão " + version + " e criar um backup antes de instalar?",
      )
    )
      return;
    wait(true);
    try {
      set(await api("updates", { version }));
    } catch (e) {
      set({ message: e.message });
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    api("update-preference")
      .then(({ enabled }) => {
        toggle(enabled);
        if (enabled && login) run();
      })
      .catch(() => {});
  }, []);
  return (
    <details open={!!result.version || !!result.message}>
      <summary>Atualizações e novidades</summary>
      <p>Versão instalada {program.version}</p>
      <button type="button" disabled={busy} onClick={() => run()}>
        Verificar atualizações
      </button>
      <Field>
        <input
          type="checkbox"
          checked={auto}
          onChange={async (e) => {
            try {
              toggle(
                (await api("update-preference", { enabled: e.target.checked }))
                  .enabled,
              );
            } catch (e) {
              set({ message: e.message });
            }
          }}
        />{" "}
        Verificar automaticamente ao iniciar
      </Field>
      <details>
        <summary>Consultar novidades da versão</summary>
        {program.changes.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </details>
      <p role="status" style={{ overflowWrap: "anywhere" }}>
        {busy ? "Aguarde…" : result.message}
      </p>
      {result.version && (
        <>
          <p>
            {result.file} • {result.notes}
          </p>
          {login ? (
            <p>
              Para atualizar, entre como administrador e abra Configurações →
              Sobre o programa.
            </p>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(result.version)}
            >
              Atualizar aplicativo
            </button>
          )}
        </>
      )}
    </details>
  );
}
