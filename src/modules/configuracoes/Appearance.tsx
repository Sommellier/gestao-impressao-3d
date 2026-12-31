import { Upload, Field, RequiredNote } from "../../components/Forms.tsx";
import React, { useState, useEffect } from "react";
import { LayoutDashboard, Package, Check, ImagePlus } from "lucide-react";
import {
  colorNames,
  hex,
  initial,
  presets,
  themeStyle,
  warnings,
} from "./theme.ts";
import type { Theme } from "./theme.ts";
export const settings = "Aparência e identidade visual";
type Snapshot = { revision: number; theme: Theme };
const assets = {
  logo: "Logotipo",
  icon: "Ícone da empresa",
  favicon: "Favicon",
};
export function Brand({ theme: t }: { theme: Theme }) {
  const classic = false;
  const src = t.logo || t.icon;
  return (
    <div className={"logo" + (classic ? " classic" : "")}>
      {src ? <img src={src} alt="Logotipo" /> : <img src="/brand.svg" alt="" />}
      <div>
        {classic ? t.name.split(" ")[0].toUpperCase() : t.name}
        {t.slogan && (
          <small>{classic ? t.slogan.toUpperCase() : t.slogan}</small>
        )}
      </div>
    </div>
  );
}
export async function readTheme(revision?: number) {
  const response = await fetch("/appearance", {
    headers:
      revision == null ? {} : { "If-None-Match": '"theme-' + revision + '"' },
  });
  if (response.status === 304) return null;
  if (!response.ok) throw Error("Não foi possível carregar o tema.");
  return response.json();
}
export function ThemeRoot({ start, children }: any) {
  const [published, set] = useState<Snapshot>(start);
  const [night, N] = useState(
    start.revision === 0 && localStorage.theme === "dark",
  );
  const update = (v: Snapshot) => {
    set((prev) => (prev.revision < v.revision ? v : prev));
    N(false);
    localStorage.removeItem("theme");
  };
  useEffect(() => {
    let live = true;
    const sync = async () => {
      try {
        const result = await readTheme(published.revision);
        if (live && result && result.revision > published.revision)
          update(result);
      } catch {}
    };
    const timer = setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
  }, [published.revision]);
  const theme = published.theme;
  useEffect(() => {
    (window as any).webkit?.messageHandlers?.companyIcon?.postMessage(
      theme.icon || theme.logo || "",
    );
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!;
    icon.href = theme.favicon || theme.icon || theme.logo || "/brand.svg";
  }, [theme]);
  const colors = night
    ? theme.preset === "Escuro"
      ? presets.Claro
      : presets.Escuro
    : theme.colors;
  return (
    <div
      className="themeRoot"
      style={themeStyle(colors) as React.CSSProperties}
    >
      {children({
        theme,
        published,
        update,
        dark: colors.bg === presets.Escuro.bg,
        toggle: () => N(!night),
      })}
    </div>
  );
}
function Preview({ theme: t }: { theme: Theme }) {
  return (
    <div
      className="themePreview"
      style={themeStyle(t.colors) as React.CSSProperties}
      aria-label="Pré-visualização"
    >
      <div className="previewTitle">
        {(t.favicon || t.icon) && <img alt="" src={t.favicon || t.icon} />}{" "}
        {t.title}
      </div>
      <div className="previewNav">
        <Brand theme={t} />
        <div>
          <LayoutDashboard />
          Painel
        </div>
        <div className="chosen">
          <Package />
          Produtos
        </div>
      </div>
      <div className="previewBody">
        <div className="previewHeader">
          {t.icon && <img alt="" src={t.icon} />}
          {t.name}
        </div>
        <article>
          <h2>Produtos</h2>
          <p>Catálogo da empresa</p>
          <input
            readOnly
            aria-label="Exemplo de campo"
            value="Pesquisar produtos"
          />
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Preço</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Exemplo</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
          <span className="primary example">
            <Check size={16} /> Salvar
          </span>
        </article>
      </div>
    </div>
  );
}
export function Appearance({ published, update, api, file }: any) {
  const [draft, D] = useState<Theme>(published.theme),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [message, M] = useState("");
  const issues = warnings(draft.colors);
  const dirty = JSON.stringify(draft) !== JSON.stringify(published.theme);
  const [baseRevision, base] = useState(published.revision);
  const changedElsewhere = baseRevision !== published.revision;
  const valid = !!draft.name.trim() && !!draft.title.trim() && !issues.length;
  const change = (patch: Partial<Theme>) => {
    M("");
    E("");
    D((prev) => ({ ...prev, ...patch }));
  };
  async function upload(k: string, f: File) {
    B(true);
    E("");
    M("");
    try {
      if (f.size > 2097152) throw Error("Use uma imagem de até 2 MB.");
      const { image } = await api("appearance/image", {
        key: k,
        image: await file(f),
      });
      change({ [k]: image });
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function save() {
    B(true);
    E("");
    M("");
    try {
      const result = await api("appearance", {
        revision: published.revision,
        theme: draft,
      });
      update(result);
      base(result.revision);
      D(result.theme);
      M("Aparência salva para todos os usuários.");
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <section className="appearance">
      <RequiredNote />
      <div className="brandLayout">
        <fieldset disabled={busy}>
          <article>
            <h2>Identidade da empresa</h2>
            {Object.entries({
              name: "Nome da empresa",
              slogan: "Subtítulo ou slogan",
              title: "Título da aplicação",
            }).map(([k, label]) => (
              <Field key={k}>
                {label}
                <input
                  maxLength={80}
                  required={k !== "slogan"}
                  value={draft[k]}
                  onChange={(e) => change({ [k]: e.target.value })}
                />
              </Field>
            ))}
            <p>PNG, JPG, WEBP ou SVG simples, até 2 MB por imagem.</p>
            {Object.entries(assets).map(([k, label]) => (
              <div className="assetRow" key={k}>
                {draft[k] ? (
                  <img alt={label + " atual"} src={draft[k]} />
                ) : (
                  <ImagePlus />
                )}
                <Field>
                  {label}
                  <Upload
                    aria-label={label}
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) upload(k, f);
                    }}
                  />
                </Field>
                {draft[k] && (
                  <button
                    aria-label={"Remover " + label}
                    onClick={() => change({ [k]: "" })}
                  >
                    Remover
                  </button>
                )}
              </div>
            ))}
          </article>
          <article>
            <h2>Paleta de cores</h2>
            <Field>
              Tema
              <select
                aria-label="Tema"
                value={draft.preset}
                onChange={(e) =>
                  change({
                    preset: e.target.value,
                    colors: presets[e.target.value] ?? draft.colors,
                  })
                }
              >
                {[...Object.keys(presets), "Personalizado"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <div className="swatches">
              {Object.entries(colorNames).map(([key, label]) => {
                const value = draft.colors[key];
                const color = (v) =>
                  change({
                    preset: "Personalizado",
                    colors: { ...draft.colors, [key]: v },
                  });
                return (
                  <div key={key}>
                    <Field htmlFor={"hex-" + key}>{label}</Field>
                    <div>
                      <input
                        type="color"
                        aria-label={label}
                        value={hex(value) ? value : initial.colors[key]}
                        onChange={(e) => color(e.target.value)}
                      />
                      <input
                        id={"hex-" + key}
                        aria-label={label + " HEX"}
                        maxLength={7}
                        aria-invalid={!hex(value)}
                        value={value}
                        onChange={(e) => color(e.target.value)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </fieldset>
        <div className="previewColumn">
          <h2>Pré-visualização</h2>
          <p>Somente você vê esta prévia até salvar.</p>
          <Preview
            theme={{
              ...draft,
              colors: Object.fromEntries(
                Object.entries(draft.colors).map(([k, v]) => [
                  k,
                  hex(v) ? v : initial.colors[k],
                ]),
              ) as Theme["colors"],
            }}
          />
          {changedElsewhere && (
            <p role="alert">
              O tema foi atualizado em outra sessão. Cancele as alterações para
              carregar a última versão.
            </p>
          )}
          {issues.map((v) => (
            <p key={v} role="alert">
              {v}
            </p>
          ))}
          {!draft.name.trim() || !draft.title.trim() ? (
            <p role="alert">Informe o nome e o título.</p>
          ) : null}
        </div>
      </div>
      <article className="saveBrand">
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <footer>
          <button disabled={busy} onClick={() => change(initial)}>
            Restaurar tema padrão
          </button>
          <button
            disabled={busy}
            onClick={() => {
              base(published.revision);
              change(published.theme);
            }}
          >
            Cancelar alterações
          </button>
          <button
            className="primary"
            disabled={busy || !valid || changedElsewhere || !dirty}
            onClick={save}
          >
            Salvar alterações
          </button>
        </footer>
      </article>
    </section>
  );
}
