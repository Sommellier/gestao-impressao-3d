import {
  Field,
  RequiredNote,
  ValidatedSection,
} from "../../components/Forms.tsx";
import { useState, useEffect } from "react";
import { program } from "../../config/program.ts";
import { Code, Company, Restore } from "../../components/AccountFields.tsx";
import { Updates } from "./Updates.tsx";
export const sections = [
  "Empresa e operação",
  "Backup e restauração",
  "Meu acesso",
  "Sobre o programa",
];

export function LocalSettings({
  page,
  api,
  preferences,
  native,
  admin,
  file,
  saveFile,
}: any) {
  const [info, I] = useState<any>(),
    [password, P] = useState(""),
    [secret, K] = useState(""),
    [o, O] = useState(preferences),
    [message, M] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  async function run(fn: () => Promise<any>) {
    B(true);
    E("");
    M("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    if (page === sections[1]) run(async () => I(await api("backup/status")));
  }, []);
  const passwordField = (
    <Field>
      Senha atual
      <input
        type="password"
        required
        value={password}
        onChange={(e) => P(e.target.value)}
      />
    </Field>
  );
  const config = async (choose = false) => {
    I(
      await api("backup/config", { auto: info.auto, hour: +info.hour, choose }),
    );
    M("Configuração salva.");
  };
  async function download(scope: string) {
    const response = await fetch("/backup/" + scope, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) throw Error((await response.json()).error);
    saveFile(
      await response.blob(),
      scope === "database" ? "gestao.db" : "anexos.zip",
    );
  }
  return (
    <article className="localSettings">
      <fieldset disabled={busy}>
        <RequiredNote />
        {page === sections[0] && (
          <>
            <Company o={o} change={O} contact />
            <Company o={o} change={O} />
            <p>
              A moeda altera a identificação dos valores, sem conversão cambial.
              Pesos são armazenados em gramas. Ajuste impressoras, custos e
              regras nos respectivos menus.
            </p>
            <button
              className="primary"
              onClick={() =>
                run(async () => {
                  await api("options", o);
                  location.reload();
                })
              }
            >
              Salvar configurações
            </button>
          </>
        )}
        {page === sections[1] && info && (
          <>
            <h2>Backup local protegido</h2>
            <p>Dados em {info.file}</p>
            <p>Destino • {info.directory}</p>
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  run(async () => {
                    I(await api("backup/save"));
                    M("Backup criado e verificado.");
                  })
                }
              >
                Criar backup
              </button>
              {native && (
                <button onClick={() => run(() => config(true))}>
                  Escolher pasta
                </button>
              )}
            </div>
            <Field>
              Backup automático
              <select
                value={String(info.auto)}
                onChange={(e) =>
                  I({ ...info, auto: e.target.value === "true" })
                }
              >
                <option value="true">Diário com o aplicativo aberto</option>
                <option value="false">Desativado</option>
              </select>
            </Field>
            <Field>
              Hora local
              <input
                type="number"
                min="0"
                max="23"
                step="1"
                value={info.hour}
                onChange={(e) => I({ ...info, hour: e.target.value })}
              />
            </Field>
            <button onClick={() => run(() => config())}>
              Salvar agendamento
            </button>
            <h3>Chave e exportação</h3>
            <p>
              Guarde a chave fora deste computador para abrir os backups em
              outra instalação. As exportações avulsas são arquivos sem
              criptografia.
            </p>
            <ValidatedSection>
              {passwordField}
              <div className="row">
                <button
                  onClick={() =>
                    run(async () =>
                      K((await api("backup/key", { password })).key),
                    )
                  }
                >
                  Mostrar chave de backup
                </button>
                <button onClick={() => run(() => download("database"))}>
                  Exportar banco
                </button>
                <button onClick={() => run(() => download("attachments"))}>
                  Exportar anexos
                </button>
              </div>
            </ValidatedSection>
            {secret && <code>{secret}</code>}
            <Restore native={native} file={file} api={api} />
            <h3>Histórico de backups</h3>
            {info.history.length === 0 && <p>Nenhum backup registrado.</p>}
            {info.history.map((h) => (
              <div className="line" key={h.id}>
                {new Date(h.created).toLocaleString("pt-BR")} · {h.kind}
                <small>{h.path}</small>
              </div>
            ))}
          </>
        )}
        {page === sections[2] && (
          <>
            <h2>Recuperação de acesso</h2>
            <p>
              Gere um código pessoal para redefinir a senha sem internet.
              Guarde-o em local seguro.
            </p>
            <ValidatedSection>
              {passwordField}
              <button
                onClick={() =>
                  run(async () =>
                    K((await api("access-code", { password })).code),
                  )
                }
              >
                Gerar novo código
              </button>
            </ValidatedSection>
            {secret && <Code value={secret} />}
          </>
        )}
        {page === sections[3] && (
          <>
            <h2>{program.name}</h2>
            <p>
              Versão {program.version} · {program.date} · Armazenamento local
              SQLite
            </p>
            {native && <Updates api={api} admin={admin} />}
            <h3>Histórico de alterações</h3>
            {program.changes.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </>
        )}
      </fieldset>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
