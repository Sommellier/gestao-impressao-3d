import React, { useState, useEffect } from "react";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { program, options, currencies } from "./program.ts";
import { initial, presets, colorNames, warnings, themeStyle } from "./theme.ts";
import { defaults } from "./price.ts";
export const sections = [
  "Empresa e operação",
  "Backup e restauração",
  "Meu acesso",
  "Sobre o programa",
];

function Password({ name = "Senha", title = "Senha", newUser = false }: any) {
  const [show, S] = useState(false);
  return (
    <div className="secret">
      <label>
        {title}
        <input
          required
          minLength={12}
          maxLength={128}
          type={show ? "text" : "password"}
          name={name}
          autoComplete={newUser ? "new-password" : "current-password"}
        />
      </label>
      <button
        type="button"
        aria-label={(show ? "Ocultar " : "Mostrar ") + title}
        onClick={() => S(!show)}
      >
        {show ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
function Code({ value }: any) {
  return (
    <>
      <p>
        Guarde este código de recuperação em local privado fora do computador.
        Ele substitui qualquer código anterior e só pode ser usado uma vez.
      </p>
      <code>{value}</code>
    </>
  );
}
function Company({ o, change, contact }: any) {
  return contact ? (
    <>
      <label>
        CNPJ (opcional)
        <input
          maxLength={30}
          value={o.cnpj}
          onChange={(e) => change({ ...o, cnpj: e.target.value })}
        />
      </label>
      <label>
        Contato (opcional)
        <input
          maxLength={150}
          value={o.contact}
          onChange={(e) => change({ ...o, contact: e.target.value })}
        />
      </label>
    </>
  ) : (
    <>
      <label>
        Moeda
        <select
          value={o.currency}
          onChange={(e) => change({ ...o, currency: e.target.value })}
        >
          {currencies.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label>
        Unidade de massa preferida
        <select
          value={o.unit}
          onChange={(e) => change({ ...o, unit: e.target.value })}
        >
          <option value="g">Gramas</option>
          <option value="kg">Quilogramas</option>
        </select>
      </label>
    </>
  );
}
function Restore({ native, file, api, first = false }: any) {
  const [key, K] = useState(""),
    [password, P] = useState(""),
    [backup, F] = useState<File>(),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  return (
    <details>
      <summary>
        {first
          ? "Migrar instalação ou restaurar backup"
          : "Restaurar backup completo"}
      </summary>
      <p>
        Use apenas um arquivo próprio .db ou .g3backup.{" "}
        {first
          ? "Sua conta original será mantida."
          : "Uma cópia de segurança será criada antes da substituição. Depois, entre com os dados da conta restaurada."}
      </p>
      {!native && (
        <label>
          Arquivo de backup
          <input
            type="file"
            accept=".db,.g3backup"
            onChange={(e) => F(e.target.files?.[0])}
          />
        </label>
      )}
      <label>
        Chave do backup (se necessário)
        <input
          type="password"
          value={key}
          onChange={(e) => K(e.target.value)}
        />
      </label>
      {!first && (
        <label>
          Senha atual
          <input
            type="password"
            value={password}
            onChange={(e) => P(e.target.value)}
          />
        </label>
      )}
      <button
        type="button"
        disabled={busy || (!native && !backup)}
        onClick={async () => {
          if (
            !first &&
            !confirm("Substituir os registros desta instalação pelos da cópia?")
          )
            return;
          B(true);
          try {
            await api("restore", {
              password,
              key,
              file: backup ? (await file(backup)).split(",")[1] : "",
            });
            location.reload();
          } catch (e) {
            E(e.message);
          } finally {
            B(false);
          }
        }}
      >
        {native ? "Escolher arquivo e restaurar" : "Restaurar"}
      </button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
export function Access({ api, setup, native, file }: any) {
  const [step, S] = useState(setup ? 1 : 0),
    [error, E] = useState(""),
    [code, C] = useState(""),
    [busy, B] = useState(false);
  const [account, A] = useState<Record<string, string>>({}),
    [o, O] = useState(options),
    [t, T] = useState(initial),
    [logo, L] = useState(""),
    [printer, P] = useState(""),
    [pricing, R] = useState({
      kg: defaults.kg,
      tarifa: defaults.tarifa,
      markup: defaults.markup,
    });
  const creating = step === 1 || step === -1;
  function next(n: number) {
    E("");
    S(n);
  }
  async function submit(e: any) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    B(true);
    E("");
    try {
      if (creating && values.Senha !== values.Confirmação)
        throw Error("A confirmação de senha não confere.");
      if (step === 0) {
        await api("login", values);
        location.reload();
      }
      if (step === -1) C((await api("recover", values)).code);
      if (step === 1) {
        A(values as Record<string, string>);
        next(2);
      }
      if (step === 2) next(3);
      if (step === 3) {
        if (warnings(t.colors).length) throw Error(warnings(t.colors)[0]);
        next(4);
      }
      if (step === 4)
        C(
          (
            await api("setup", {
              ...account,
              company: t,
              logo,
              options: o,
              printer,
              pricing,
            })
          ).code,
        );
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <section
      className="access"
      style={themeStyle(presets.Claro) as React.CSSProperties}
    >
      <form key={step} onSubmit={submit}>
        <div className="program">
          <img alt="" src="/brand.svg" />
          <b>{program.name}</b>
        </div>
        {code ? (
          <>
            <h1>Guarde seu código</h1>
            <Code value={code} />
            <button
              type="button"
              className="primary"
              onClick={() => location.reload()}
            >
              Ir para o login
            </button>
          </>
        ) : (
          <>
            {step > 0 && (
              <div className="steps">
                Configuração inicial · {step} de 4
                <progress value={step} max={4} />
              </div>
            )}
            <h1>
              {step === -1
                ? "Recuperar acesso local"
                : [
                    "Entrar",
                    "Conta administrativa",
                    "Sua empresa",
                    "Aparência",
                    "Operação",
                  ][step]}
            </h1>
            {step === 1 && (
              <label>
                Nome completo
                <input
                  name="Nome"
                  required
                  minLength={2}
                  maxLength={100}
                  defaultValue={account.Nome}
                />
              </label>
            )}
            {step <= 1 && (
              <>
                <label>
                  Nome de usuário
                  <input
                    required
                    name="Login"
                    autoComplete="username"
                    minLength={3}
                    maxLength={50}
                    defaultValue={account.Login}
                  />
                </label>
                {step === -1 && (
                  <label>
                    Código de recuperação
                    <input required name="code" autoComplete="off" />
                  </label>
                )}
                <Password
                  newUser={creating}
                  title={step === -1 ? "Nova senha" : "Senha"}
                />
                {creating && (
                  <>
                    <Password
                      name="Confirmação"
                      title="Confirme a senha"
                      newUser
                    />
                    <p>Use pelo menos 12 caracteres.</p>
                  </>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <label>
                  Nome da empresa
                  <input
                    value={t.name}
                    maxLength={80}
                    onChange={(e) => T({ ...t, name: e.target.value })}
                  />
                </label>
                <label>
                  Slogan
                  <input
                    value={t.slogan}
                    maxLength={80}
                    onChange={(e) => T({ ...t, slogan: e.target.value })}
                  />
                </label>
                <label>
                  Logotipo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      L("");
                      if (!f) return;
                      if (f.size > 2097152)
                        return E("Use uma imagem de até 2 MB.");
                      B(true);
                      try {
                        L(await file(f));
                        E("");
                      } finally {
                        B(false);
                      }
                    }}
                  />
                </label>
                {logo && (
                  <button type="button" onClick={() => L("")}>
                    Remover logotipo
                  </button>
                )}
                <Company o={o} change={O} contact />
              </>
            )}
            {step === 3 && (
              <>
                <label>
                  Tema
                  <select
                    value={t.preset}
                    onChange={(e) =>
                      T({
                        ...t,
                        preset: e.target.value,
                        colors: presets[e.target.value],
                      })
                    }
                  >
                    {Object.keys(presets).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <div className="colors">
                  {["primary", "secondary", "accent"].map((key) => (
                    <label key={key}>
                      {colorNames[key]}
                      <input
                        type="color"
                        value={t.colors[key]}
                        onChange={(e) =>
                          T({
                            ...t,
                            colors: { ...t.colors, [key]: e.target.value },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <article
                  style={{
                    background: t.colors.bg,
                    color: t.colors.ink,
                    borderLeft: "6px solid " + t.colors.primary,
                  }}
                >
                  {t.name}
                  <p style={{ color: t.colors.secondary }}>
                    {t.slogan || "Texto secundário"}
                  </p>
                </article>
              </>
            )}
            {step === 4 && (
              <>
                <Company o={o} change={O} />
                <label>
                  Impressora 3D (opcional)
                  <input
                    placeholder="Modelo"
                    maxLength={100}
                    value={printer}
                    onChange={(e) => P(e.target.value)}
                  />
                </label>
                <p>
                  Parâmetros iniciais do simulador. Confira os valores para sua
                  operação.
                </p>
                {Object.entries({
                  kg: "Preço por kg",
                  tarifa: "Tarifa por kWh",
                  markup: "Markup (%)",
                }).map(([k, label]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      value={pricing[k]}
                      onChange={(e) => R({ ...pricing, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {step === 0
                ? "Entrar"
                : step === -1
                  ? "Redefinir senha"
                  : step === 4
                    ? "Criar conta local"
                    : "Continuar"}
              <ArrowRight />
            </button>
            {step === 0 && (
              <button type="button" onClick={() => next(-1)}>
                Recuperar acesso local
              </button>
            )}
            {step === -1 && (
              <button type="button" onClick={() => next(0)}>
                Voltar
              </button>
            )}
            {step > 1 && (
              <button type="button" onClick={() => next(step - 1)}>
                Voltar
              </button>
            )}
            {step === 1 && (
              <Restore first native={native} file={file} api={api} />
            )}
          </>
        )}
        <small>
          <ShieldCheck size={15} /> Acesso local · Versão {program.version}
        </small>
        {native && step === 0 && <Updates api={api} login />}
      </form>
    </section>
  );
}
export function LocalSettings({
  page,
  api,
  preferences,
  native,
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
    <label>
      Senha atual
      <input
        type="password"
        value={password}
        onChange={(e) => P(e.target.value)}
      />
    </label>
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
            <label>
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
            </label>
            <label>
              Hora local
              <input
                type="number"
                min="0"
                max="23"
                step="1"
                value={info.hour}
                onChange={(e) => I({ ...info, hour: e.target.value })}
              />
            </label>
            <button onClick={() => run(() => config())}>
              Salvar agendamento
            </button>
            <h3>Chave e exportação</h3>
            <p>
              Guarde a chave fora deste computador para abrir os backups em
              outra instalação. As exportações avulsas são arquivos sem
              criptografia.
            </p>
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
            {native && <Updates api={api} />}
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

function Updates({ api, login = false }: any) {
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
      <label>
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
      </label>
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
