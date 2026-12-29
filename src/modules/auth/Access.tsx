import React, { useState } from "react";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { program, options } from "../../config/program.ts";
import {
  initial,
  presets,
  colorNames,
  warnings,
  themeStyle,
} from "../configuracoes/theme.ts";
import { defaults } from "../precificacao/price.ts";
import { Code, Company, Restore } from "../../components/AccountFields.tsx";
import { Updates } from "../configuracoes/Updates.tsx";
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
