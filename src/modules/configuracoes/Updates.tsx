import { useEffect, useState, useRef } from "react";
import { RefreshCw, Download, ShieldCheck } from "lucide-react";
import { Button } from "../../components/Forms.tsx";
import { program } from "../../config/program.ts";

const date = (stamp) =>
  stamp ? new Date(stamp).toLocaleString("pt-BR") : "Sem registro";
let startup = true;
export function Updates({
  api,
  login = false,
  banner = false,
  admin = false,
}: any) {
  const [state, set] = useState<any>({ history: [] }),
    [message, notify] = useState(""),
    [waiting, wait] = useState(false),
    [installing, block] = useState(false),
    [later, defer] = useState(false);
  const active = useRef(true);
  const latest = state.latest;
  const event = state.history[0];
  const progress = state.progress ?? {};
  const busy = waiting || installing;
  async function install(version: string) {
    if (
      !active.current ||
      document.querySelector('[role="dialog"]') ||
      document.querySelector("form:focus-within")
    ) {
      notify("Salve ou cancele as edições antes de atualizar.");
      return;
    }
    block(true);
    notify("Verificando atualização");
    const poll = setInterval(
      () =>
        api("update-preference")
          .then(set)
          .catch(() => {}),
      400,
    );
    try {
      const result = await api("updates", { version });
      if (result.history) {
        set(result);
        notify(result.message);
        block(false);
      } else notify(result.message);
    } catch (e) {
      notify(e.message || "Confira a conexão e tente novamente.");
      block(false);
    } finally {
      clearInterval(poll);
    }
  }
  async function check(auto = false) {
    wait(true);
    notify("Verificando atualização");
    try {
      const data = await api("updates");
      if (!active.current) return;
      set(data);
      notify(auto ? "" : data.message || "");
      if (data.version) {
        defer(false);
        if (
          auto &&
          data.automatic &&
          admin &&
          !sessionStorage.getItem("later-" + data.version)
        )
          await install(data.version);
      }
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  async function preferences(fields) {
    try {
      set(await api("update-preference", fields));
    } catch (e) {
      notify(e.message);
    }
  }
  useEffect(() => {
    active.current = true;
    const initial = banner && startup;
    if (banner) startup = false;
    api("update-preference")
      .then(async (data) => {
        if (!active.current) return;
        set(data);
        if (
          data.latest &&
          sessionStorage.getItem("later-" + data.latest.version)
        )
          defer(true);
        if (initial && data.enabled) await check(true);
      })
      .catch(() => notify("Não foi possível consultar as preferências."));
    return () => {
      active.current = false;
    };
  }, []);
  const recent = event && Date.now() - Date.parse(event.date) < 300000;
  if (banner && (!latest || later) && !installing && !message) return null;
  if (login || (banner && !admin))
    return (
      <details className="updateLogin" open={!!recent}>
        <summary>
          Atualizações e novidades
          {latest ? " • Nova versão " + latest.version : ""}
        </summary>
        {recent && (
          <p role="status">
            {event.message} · {event.version}
          </p>
        )}
        <Button disabled={busy} onClick={() => check()}>
          Verificar atualizações
        </Button>
        <p role="status">
          {message ||
            (latest
              ? "Versão " +
                latest.version +
                " disponível. Entre como administrador para atualizar."
              : "")}
        </p>
      </details>
    );
  const actions = latest && (!later || !banner) && admin && (
    <>
      <div className="row">
        <Button
          className="primary"
          disabled={busy}
          onClick={() => install(latest.version)}
        >
          <Download />
          Atualizar agora
        </Button>
        <Button
          disabled={busy}
          onClick={() => {
            sessionStorage.setItem("later-" + latest.version, "1");
            defer(true);
            notify(banner ? "" : "Atualização adiada.");
          }}
        >
          Atualizar posteriormente
        </Button>
      </div>
    </>
  );
  const notes = latest && (
    <details open={!banner}>
      <summary>Novidades da versão {latest.version}</summary>
      <p>{latest.notes}</p>
      {latest.date && <small>{date(latest.date)}</small>}
    </details>
  );
  const overlay = installing && (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={(e) => e.preventDefault()}
      className="overlay updating"
      role="alertdialog"
      aria-modal="true"
    >
      <article>
        <h2>Atualização em andamento</h2>
        <p role="status">{progress.name || message}</p>
        {!!progress.total && (
          <>
            <progress value={progress.received} max={progress.total} />
            <p>
              {Math.floor((progress.received * 100) / progress.total)}% ·{" "}
              {(progress.received / 1048576).toFixed(1)} de{" "}
              {(progress.total / 1048576).toFixed(1)} MB
            </p>
          </>
        )}
        <small>
          Mantenha o computador ligado. O sistema vai reiniciar automaticamente.
        </small>
      </article>
    </dialog>
  );
  if (banner)
    return (
      <article className="updates">
        {overlay}
        {latest && !later && (
          <>
            <b>Nova versão disponível · {latest.version}</b>
            {notes}
            {actions}
          </>
        )}
        <span role="status">{message}</span>
      </article>
    );
  return (
    <section className="updates">
      {overlay}
      <div className="bar">
        <h3>
          <RefreshCw /> Atualizações do sistema
        </h3>
        {latest && <mark>Nova versão</mark>}
      </div>
      <div className="versionGrid">
        <span>
          Versão instalada<b>{program.version}</b>
        </span>
        <span>
          Última disponível
          <b>{latest?.version ?? (state.checkedAt ? program.version : "—")}</b>
        </span>
        <span>
          Última atualização<small>{date(state.installedAt)}</small>
        </span>
        <span>
          Última verificação<small>{date(state.checkedAt)}</small>
        </span>
      </div>
      <p role="status">
        {message ||
          state.checkMessage ||
          (latest
            ? "Atualização disponível"
            : state.checkedAt
              ? "Seu sistema está atualizado"
              : "Verificação pendente")}
      </p>
      {notes}
      <p className="row">
        <ShieldCheck />
        Backup automático antes da instalação
      </p>
      {actions}
      <Button disabled={busy} onClick={() => check()}>
        Verificar atualizações
      </Button>
      {admin && (
        <>
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={!!state.enabled}
              onChange={(e) => preferences({ enabled: e.target.checked })}
            />
            Verificar automaticamente ao entrar
          </label>
          <label>
            <input
              type="checkbox"
              disabled={busy}
              checked={!!state.automatic}
              onChange={(e) =>
                preferences({ automatic: e.target.checked, enabled: true })
              }
            />
            Instalar automaticamente ao entrar como administrador
          </label>
        </>
      )}
      <details>
        <summary>Histórico de atualizações</summary>
        {!state.history.length && <p>Nenhuma atualização registrada.</p>}
        {state.history.map((a) => (
          <p key={a.date}>
            {date(a.date)} · {a.version} · {a.message}
          </p>
        ))}
      </details>
    </section>
  );
}
