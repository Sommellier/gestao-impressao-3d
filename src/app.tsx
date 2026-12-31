import { Updates } from "./modules/configuracoes/Updates.tsx";
import {
  ProductPricing,
  Impact,
} from "./modules/precificacao/ProductPricing.tsx";
import { currentMargin, percent } from "./domain/product-pricing.ts";
import { description } from "./domain/catalog.ts";
import { userFields } from "./modules/auth/credentials.ts";
import {
  Field,
  Button,
  Upload,
  Modal,
  RequiredNote,
  validateFields,
} from "./components/Forms.tsx";
import { DataTable } from "./components/DataTable.tsx";
import { Spools, SpoolFields } from "./modules/filamentos/Spools.tsx";
import { Order, prepare, transition } from "./modules/filamentos/Order.tsx";
import { Composition } from "./modules/filamentos/Composition.tsx";
import { estimate, gram } from "./domain/filaments.ts";
import { file, saveFile } from "./utils/files.ts";
import { title, label } from "./utils/labels.ts";
import { Access } from "./modules/auth/Access.tsx";
import {
  LocalSettings,
  sections,
} from "./modules/configuracoes/LocalSettings.tsx";
import { Cards, Empty } from "./components/Summary.tsx";
import { options, program, roleNames } from "./config/program.ts";

let native = false,
  preferences = options;
import {
  Appearance,
  Brand,
  ThemeRoot,
  readTheme,
  settings,
} from "./modules/configuracoes/Appearance.tsx";
import { PrintField } from "./modules/produtos/PrintField.tsx";
import { Collections, Picker } from "./modules/colecoes/collections.tsx";

import React, { useState as state } from "react";
import { createRoot } from "react-dom/client";
import {
  FolderOpen,
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  Printer,
  ShoppingBag,
  Wallet,
  Calculator,
  ChartColumn,
  Users,
  Truck,
  ShieldCheck,
  Settings,
  History,
  Moon,
  Sun,
  Menu,
  Bell,
  Plus,
  X,
  LogOut,
  ChevronRight,
  Factory,
  Store,
  Wrench,
  UserCog,
} from "lucide-react";
import {
  schemas,
  details,
  available,
  finished,
  today,
  sum,
} from "./domain/model.ts";
import {
  useCurrency,
  currencySymbol,
  alerts,
  reports,
  money,
} from "./domain/reports.ts";
import { calculate, defaults, formulas } from "./modules/precificacao/price.ts";
const icons: any = {
  Painel: LayoutDashboard,
  Vendas: ShoppingBag,
  Produção: Factory,
  Produtos: Package,
  Coleções: FolderOpen,
  Filamentos: Layers,
  Estoque: Boxes,
  Precificação: Calculator,
  Financeiro: Wallet,
  Relatórios: ChartColumn,
  Clientes: Users,
  Fornecedores: Truck,
  Licenças: ShieldCheck,
  Impressoras: Printer,
  Manutenções: Wrench,
  Canais: Store,
  Alertas: Bell,
  Usuários: UserCog,
  Auditoria: History,
};
let d: any,
  u: any,
  revision: number,
  setup = false;
async function api(url: string, b: any = {}, upload?: File) {
  const form = new FormData();
  if (upload) {
    form.append("data", JSON.stringify(b));
    form.append("file", upload);
  }

  let res = await fetch("/" + url, {
      method: "POST",
      headers: upload
        ? { "X-Gestao": "upload" }
        : { "Content-Type": "application/json" },
      body: upload ? form : JSON.stringify(b),
    }),
    v = await res.json();
  if (v.error) throw Error(v.error);
  if (res.status === 401) {
    setup = v.setup;
    native = v.native;
    u = null;
    if (url !== "state") location.reload();
  }
  if (v.d) {
    d = v.d;
    native = v.native;
    preferences = v.options;
    useCurrency(preferences.currency);
    u = v.u;
    revision = v.revision;
  }
  return v;
}
function blank(schema: any) {
  return Object.fromEntries(
    Object.entries<any>(schema).map(([k, t]) => [
      k,
      Array.isArray(t)
        ? t[0]
        : t === "image" || t === "prices"
          ? []
          : details[t]
            ? [blank(details[t])]
            : ["Data", "Aquisição"].includes(k)
              ? today()
              : k === "Quantidade"
                ? 1
                : k === "Modelo" && schema === schemas.Impressoras
                  ? "Bambu Lab A1 Combo"
                  : ["g", "#", "$", "n"].includes(t)
                    ? 0
                    : "",
    ]),
  );
}
function Fields({ schema, x, set, locked = [], canal, only }: any) {
  if (schema === schemas.Produtos && !only) {
    const groups = [
      [
        "Identificação do produto",
        [
          "Nome",
          "SKU",
          "Categoria",
          "Modelo",
          "Subcategoria",
          "Estado",
          "Variação",
          "Descrição",
        ],
      ],
      ["Preços e custos", ["Embalagem", "Acessórios", "Horas"]],
      ["Características e licença", ["Dimensões", "Licença"]],
      ["Fotografias e preços por canal", ["Fotos", "Preços"]],
    ] as const;
    return (
      <>
        {groups.map(([heading, keys]) => (
          <fieldset className="fieldGroup" key={heading}>
            <legend>{heading}</legend>
            {heading === "Preços e custos" && (
              <ProductPricing d={d} x={x} set={set} />
            )}
            <Fields
              schema={schema}
              only={keys}
              x={x}
              set={set}
              locked={locked}
            />
          </fieldset>
        ))}
      </>
    );
  }
  return (
    <div className="grid">
      {(only
        ? only.map((k) => [k, schema[k]])
        : Object.entries<any>(schema)
      ).map(([k, t]) => {
        if (
          schema === schemas.Filamentos &&
          ["Hexadecimal", "Secundária", "Efeito", "Material"].includes(k)
        )
          return null;
        if (
          t === "materials" ||
          (x._prepare && !["Impressora", "Quantidade"].includes(k))
        )
          return null;
        let v = x[k],
          change = (value: any) => {
            let next = { ...x, [k]: value };
            if (schema === schemas.Produção) {
              if (k === "Estado")
                return set(
                  transition(
                    {
                      ...x,
                      original: d.Produção.find((o) => o.id === x.id)
                        ?.Materiais,
                    },
                    value,
                  ),
                );
              if (k === "Produto" || k === "Quantidade") {
                const p = d.Produtos.find((a) => a.id == next.Produto);
                if (
                  k === "Quantidade" &&
                  +value > 0 &&
                  x.Quantidade > 0 &&
                  x.Materiais.some((m) => m.Carretel)
                ) {
                  const ratio = +value / +x.Quantidade;
                  next.Materiais = x.Materiais.map((m) => ({
                    ...m,
                    Previsto: gram(m.Previsto * ratio),
                    PerdaPrevista: gram((m.PerdaPrevista || 0) * ratio),
                  }));
                } else next.Materiais = prepare(d, p, +next.Quantidade);
                next.Estimativa = +(p?.Horas || 0) * next.Quantidade;
                if (finished.includes(x.Estado))
                  return set(transition(next, x.Estado));
              }
            }
            if (
              schema === schemas.Filamentos &&
              k === "Original" &&
              (!+x.Restante || +x.Restante === +x.Original)
            )
              next.Restante = value;
            if (
              schema === schemas.Filamentos &&
              k === "Restante" &&
              +value < +x.Original
            )
              next.Situação = "Aberto";
            if (t === "!Produtos") {
              let a = d.Produtos.find((a: any) => a.id == value);
              if (a && schema === details.lines)
                next.Unitário =
                  a.Preços.find((p: any) => p.Canal == canal)?.Preço ?? a.Preço;
            }
            if (k === "Canal" && x.Itens)
              next.Itens = x.Itens.map((m: any) => {
                let a = d.Produtos.find((a: any) => a.id == m.Produto);
                return a
                  ? {
                      ...m,
                      Unitário:
                        a.Preços.find((p: any) => p.Canal == value)?.Preço ??
                        a.Preço,
                    }
                  : m;
              });
            set(next);
          };
        if (k === "Licença" && schema === schemas.Produtos) {
          const licenses = [...d.Licenças].sort((a, b) =>
            a.Nome.localeCompare(b.Nome, "pt-BR"),
          );
          return (
            <div className="licenseField" key={k}>
              <Field>
                Licença comercial
                <select
                  aria-label="Licença comercial"
                  value={v || ""}
                  onChange={(e) =>
                    change(e.target.value ? Number(e.target.value) : "")
                  }
                >
                  <option value="">Sem licença associada</option>
                  {licenses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.Nome} · {a.Tipo} · #{a.id}
                      {a.Autorização !== "Sim"
                        ? " · sem autorização"
                        : a.Vencimento && a.Vencimento < today()
                          ? " · vencida"
                          : ""}
                    </option>
                  ))}
                </select>
              </Field>
              {!licenses.length && <small>Nenhuma licença cadastrada.</small>}
              <button
                type="button"
                onClick={() => set({ ...blank(schemas.Licenças), _produto: x })}
              >
                Cadastrar licença
              </button>
            </div>
          );
        }
        if (details[t])
          return (
            <fieldset key={k} disabled={locked.includes(k)}>
              <legend>{label(k)}</legend>
              {v.map((m: any, i: number) => (
                <div key={i} className="row">
                  <Fields
                    schema={details[t]}
                    x={m}
                    canal={x.Canal}
                    set={(a: any) =>
                      change(v.map((b: any, j: number) => (i === j ? a : b)))
                    }
                  />
                  <button
                    type="button"
                    aria-label="Remover"
                    onClick={() =>
                      change(v.filter((_: any, j: number) => j !== i))
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => change([...v, blank(details[t])])}
              >
                <Plus />
                Adicionar
              </button>
            </fieldset>
          );
        let choices = Array.isArray(t)
          ? t
          : t === "item"
            ? [...d.Produtos, ...d.Filamentos]
            : t.length > 1 && "@!".includes(t[0])
              ? d[t.slice(1)]
              : null;
        let props = {
          disabled: locked.includes(k),
          value: v ?? "",
          required:
            Array.isArray(t) ||
            t.startsWith?.("!") ||
            ["item", "password", "n", "g", "$", "#"].includes(t) ||
            ["Data", "Aquisição"].includes(k),
          onChange: (e: any) => change(e.target.value),
        };
        return (
          <Field key={k}>
            {schema === schemas.Licenças && k === "Original"
              ? "Link original"
              : label(k).replace("R$", currencySymbol())}{" "}
            {t === "g" ? "(g)" : t === "$" ? "(" + currencySymbol() + ")" : ""}
            {choices ? (
              <select
                aria-label={k === "Estado" ? "Estado" : undefined}
                {...props}
              >
                {!Array.isArray(t) && <option value="">Selecione</option>}
                {choices.map((a: any) => (
                  <option key={a.id || a} value={a.id || a}>
                    {a.id ? title(a) : k === "Perfil" ? roleNames[a] : a}
                  </option>
                ))}
              </select>
            ) : t === "image" ? (
              <>
                <Upload
                  accept="image/png,image/jpeg,image/webp"
                  multiple={k !== "Capa"}
                  onChange={async (e) =>
                    change(
                      await Promise.all(Array.from(e.target.files).map(file)),
                    )
                  }
                />
                {v.map((s: string, i: number) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      saveFile(
                        s.startsWith("data:")
                          ? Uint8Array.from(atob(s.split(",")[1]), (c) =>
                              c.charCodeAt(0),
                            )
                          : s,
                        "anexo.webp",
                      )
                    }
                  >
                    <img src={s} alt="Baixar anexo" />
                  </button>
                ))}
              </>
            ) : ["g", "n", "$", "#"].includes(t) ? (
              <input
                {...props}
                type="number"
                min="0"
                max={
                  !Object.values(schemas).includes(schema)
                    ? undefined
                    : 10000000
                }
                step={t === "#" ? 1 : t === "$" ? 0.01 : 0.001}
              />
            ) : (
              <input
                {...props}
                type={t === "!" ? "text" : t || "text"}
                name={schema === schemas.Usuários ? k : undefined}
                maxLength={2000}
                pattern={
                  t === "!"
                    ? ".*\\S.*"
                    : t === "url"
                      ? "https?://.*"
                      : undefined
                }
                {...(t === "password"
                  ? userFields.Senha
                  : schema === schemas.Usuários
                    ? userFields[k]
                    : {})}
                list={k === "Tipo" ? "tipos" : undefined}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
const refs: any = {
  Produto: "Produtos",
  Licença: "Licenças",
  Impressora: "Impressoras",
  Cliente: "Clientes",
  Fornecedor: "Fornecedores",
  Canal: "Canais",
  Item: "item",
  Variação: "Produtos",
};
function fmt(k: string, v: any) {
  if (k === "Perfil") return roleNames[v] || v;
  if (
    [
      "Restante",
      "Original",
      "Peso",
      "Perda",
      "Consumo",
      "Desperdício",
    ].includes(k) &&
    typeof v === "number"
  )
    return preferences.unit === "kg" ? v / 1000 + " kg" : v + " g";
  if (v == null || v === "") return "—";
  if (refs[k] && Number(v)) {
    let a = (k === "Item" ? [...d.Produtos, ...d.Filamentos] : d[refs[k]]).find(
      (a: any) => a.id == v,
    );
    if (a) return title(a);
  }
  if (Array.isArray(v)) return v.length + " itens";
  if (
    typeof v === "number" &&
    [
      "Valor",
      "PrevistoMaterial",
      "CustoMaterial",
      "Custo",
      "Preço",
      "Bruto",
      "Receita",
      "Lucro",
      "Cobrança",
      "PorKg",
      "PorGrama",
      "Unitário",
      "Desconto",
      "Taxas",
      "Frete",
    ].includes(k)
  )
    return k === "PorGrama" ? v.toFixed(5) : money(v);
  return /^\d{4}-\d\d-\d\d$/.test(v)
    ? v.split("-").reverse().join("/")
    : String(v);
}
function Table(props: any) {
  return <DataTable {...props} fmt={fmt} refs={refs} />;
}
function Pricing({ save }: any) {
  let [p, P] = state<any>(d.Regras[0].p),
    [f, F] = state<any>(d.Regras[0].f),
    [error, E] = state("");
  let out: any;
  try {
    out = calculate(p, f);
  } catch {}
  return (
    <div className="split">
      <article>
        <h2>Simulador de preços</h2>
        <RequiredNote />
        <Field>
          Carregar composição
          <select
            value=""
            onChange={(e) => {
              const product = d.Produtos.find((a) => a.id == e.target.value);
              if (!product) return;
              const value = estimate(d.Filamentos, product.Composição);
              P({
                ...p,
                peso: product.Peso,
                perda: product.Perda,
                kg: (value * 1000) / (product.Peso + product.Perda),
                horas: product.Horas,
              });
            }}
          >
            <option value="">Usar média ponderada por kg</option>
            {d.Produtos.filter((p) => p.Composição?.length).map((a) => (
              <option
                key={a.id}
                value={a.id}
                disabled={estimate(d.Filamentos, a.Composição) == null}
              >
                {a.Nome} · {a.SKU}
              </option>
            ))}
          </select>
        </Field>
        <p>
          Confira os parâmetros do simulador antes de publicar. Use zero para
          desativar um custo.
        </p>
        <Fields
          schema={{
            pintura: ["Sem pintura", "Pintura simples", "Pintura complexa"],
            ...Object.fromEntries(
              Object.keys(defaults)
                .filter((k) => k !== "pintura")
                .map((k) => [
                  k,
                  ["minima", "premium"].includes(k) ? "number" : "n",
                ]),
            ),
          }}
          x={p}
          set={P}
        />
        <details>
          <summary>Fórmulas e versões</summary>
          <p>
            Use + − * / e parênteses. Referencie parâmetros e linhas anteriores.
            O fator desconta taxas, impostos e desconto.
          </p>
          {d.Regras.map((a: any) => (
            <button
              key={a.id}
              onClick={() => {
                P(a.p);
                F(a.f);
              }}
            >
              Carregar #{a.id} · {a.Usuário}
            </button>
          ))}
          {Object.keys(formulas).map((k) => (
            <Field key={k}>
              {k}
              <input
                required
                value={f[k]}
                disabled={u.Perfil !== "Admin"}
                onChange={(e) => F({ ...f, [k]: e.target.value })}
              />
            </Field>
          ))}
          {u.Perfil === "Admin" && (
            <>
              <Field>
                Importar parâmetros do modelo original
                <Upload
                  accept=".xlsx"
                  onChange={async (e) => {
                    try {
                      P({
                        ...p,
                        ...(await api("import", {
                          file: (await file(e.target.files[0])).split(",")[1],
                        })),
                      });
                      E("");
                    } catch (e) {
                      E(e.message);
                    }
                  }}
                />
              </Field>
              <button
                disabled={!out}
                className="primary"
                onClick={(e) => {
                  if (validateFields(e.currentTarget.closest("article")))
                    save({ p, f }, "Regras");
                }}
              >
                Publicar nova versão
              </button>
            </>
          )}
          <button
            onClick={() =>
              saveFile(JSON.stringify({ p, f }, null, 2), "regras.json")
            }
          >
            Exportar JSON
          </button>
          {error}
        </details>
      </article>
      <article>
        <h2>Resultado da simulação</h2>
        {out ? (
          Object.entries<any>(out).map(([k, v]) => (
            <div className="line" key={k}>
              {label(k)}
              <b>
                {v === null
                  ? "—"
                  : k.includes("%") || k === "unidades"
                    ? v.toFixed(2)
                    : money(v)}
              </b>
            </div>
          ))
        ) : (
          <p role="alert">Verifique as fórmulas, divisores e percentuais.</p>
        )}
      </article>
    </div>
  );
}
function Dashboard({ go, notes }: any) {
  let [n, N] = state(30);
  let dates = Array.from({ length: n }, (_, i) =>
    new Date(Date.parse(today()) - (n - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
  let r = reports(d, { De: dates[0], Até: today() }),
    l = r.tables.Diário,
    max = Math.max(1, ...l.flatMap((x) => [x.Bruto, Math.abs(x.Lucro)])),
    zero = l.some((x) => x.Lucro < 0) ? 50 : 10,
    scale = zero === 50 ? 45 : 85;
  return (
    <>
      <Cards
        values={{
          "Faturamento bruto": r.metrics["Faturamento bruto"],
          "Lucro líquido": r.metrics["Lucro líquido"],
          Vendas: String(
            d.Vendas.filter(
              (a: any) => a.Estado === "Venda" && dates.includes(a.Data),
            ).length,
          ),
          "Em produção": String(
            d.Produção.filter((a: any) => a.Estado === "Em produção").length,
          ),
        }}
      />
      <div className="split">
        <article>
          <div className="bar">
            <h2>Desempenho de vendas</h2>
            <select
              aria-label="Período"
              value={n}
              onChange={(e) => N(+e.target.value)}
            >
              {[7, 30, 90].map((a) => (
                <option key={a} value={a}>
                  Últimos {a} dias
                </option>
              ))}
            </select>
          </div>
          <p>
            <b className="red">●</b> Faturamento　● Lucro das vendas
          </p>
          <div className="chart">
            {dates.map((t) => {
              let a = l.find((x) => x.Data === t);
              return (
                <div
                  key={t}
                  title={
                    fmt("", t) +
                    " • " +
                    money(a?.Bruto || 0) +
                    " / " +
                    money(a?.Lucro || 0)
                  }
                >
                  {["Bruto", "Lucro"].map((k) => (
                    <i
                      key={k}
                      style={{
                        height: (Math.abs(a?.[k] || 0) / max) * scale + "%",
                        bottom:
                          (a?.[k] < 0
                            ? zero - (Math.abs(a[k]) / max) * scale
                            : zero) + "%",
                        alignSelf: "end",
                      }}
                    />
                  ))}
                </div>
              );
            })}
            {!l.length && <span>Sem vendas no período</span>}
          </div>
          <div className="bar">
            <small>{fmt("", dates[0])}</small>
            <small>Hoje</small>
          </div>
        </article>
        <article>
          <div className="bar">
            <h2>Alertas</h2>
            <button onClick={() => go("Alertas")}>
              {notes.length}
              <ChevronRight />
            </button>
          </div>
          {notes.length ? (
            notes.slice(0, 5).map((a: string, i: number) => (
              <div key={i} className="line">
                {a}
              </div>
            ))
          ) : (
            <Empty text="Nenhum alerta no momento" />
          )}
        </article>
      </div>
      <article>
        <div className="bar">
          <h2>Últimos pedidos</h2>
          <button onClick={() => go("Vendas")}>
            Ver vendas <ChevronRight />
          </button>
        </div>
        {d.Vendas.slice(0, 5).map((v: any) => (
          <div className="line" key={v.id}>
            #{v.id}　{fmt("Cliente", v.Cliente)}
            <mark>{v.Estado}</mark>
            {money(v.Cobrança)}
          </div>
        ))}
        {!d.Vendas.length && <Empty text="Nenhum pedido registrado" />}
      </article>
    </>
  );
}
function Reports() {
  let [f, F] = state<any>({}),
    [key, K] = state("Produtos");
  let r = reports(d, f),
    tables: any = r.tables;
  return (
    <>
      <article>
        <h2>Filtros</h2>
        <Fields
          schema={{
            De: "date",
            Até: "date",
            Produto: "@Produtos",
            Categoria: "",
            Marca: "",
            Material: "",
            Cor: "",
            Canal: "@Canais",
          }}
          x={f}
          set={F}
        />
        <p>
          Filtros por atributo usam texto exato. Cada relatório considera os
          campos aplicáveis.
        </p>
        <select
          aria-label="Relatório"
          value={key}
          onChange={(e) => K(e.target.value)}
        >
          {Object.keys(tables).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </article>
      <Table key={key} name={key} rows={tables[key]} />
    </>
  );
}
const columns: any = {
  Produtos: [
    "Nome",
    "SKU",
    "Disponível",
    "Reservado",
    "Total",
    "Preço",
    "Custo",
    "Margem",
    "Estado",
  ],
  Filamentos: [
    "Código",
    "Material",
    "Marca",
    "Cor",
    "Restante",
    "Original",
    "Situação",
    "PorKg",
    "PorGrama",
  ],
  Produção: [
    "id",
    "Produto",
    "Quantidade",
    "Estado",
    "Impressora",
    "PrevistoMaterial",
    "CustoMaterial",
    "Custo",
    "Início",
  ],
  Vendas: [
    "id",
    "Cliente",
    "Data",
    "Estado",
    "Cobrança",
    "Lucro",
    "Financeiro",
    "Entrega",
    "Canal",
  ],
  Estoque: [
    "Item",
    "Data",
    "Motivo",
    "Quantidade",
    "Reserva",
    "Disponível",
    "Origem",
    "Usuário",
    "Observações",
  ],
};
function App({ theme, published, update, dark, toggle }: any) {
  const [hash, H] = state(location.hash);
  let [k, K] = state(hash.startsWith("#colecoes") ? "Coleções" : "Painel"),
    [x, X] = state<any>(null),
    [error, E] = state(""),
    [menu, M] = state(false),
    [busy, B] = state(false),
    [notice, A] = state(""),
    [version, V] = state(0);
  const current =
    k === "Coleções"
      ? d.Coleções.find((c) => hash === "#colecoes/" + c.id)
      : undefined;
  const formKind = x?._type
    ? "Tipos"
    : x?._prepare
      ? "Produção"
      : x?._line != null
        ? "Filamentos"
        : x?._produto
          ? "Licenças"
          : k === "Coleções" && x?.SKU !== undefined
            ? "Produtos"
            : k;
  React.useEffect(() => {
    function route() {
      H(location.hash);
      K(location.hash.startsWith("#colecoes") ? "Coleções" : "Painel");
      M(false);
      X(null);
      E("");
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  let admin = u.Perfil === "Admin",
    edit =
      admin ||
      (u.Perfil === "Operação" &&
        !["Alertas", "Canais", "Usuários"].includes(k));
  let r = reports(d),
    notes = alerts(d, r),
    schema = schemas[k],
    rows = d[k]?.map?.((a: any) =>
      k === "Produtos"
        ? {
            ...a,
            Disponível: available(a),
            Margem: percent(currentMargin(d, a)),
          }
        : k === "Impressoras"
          ? {
              ...a,
              Horas:
                +a.HorasIniciais +
                sum(
                  d.Produção.filter((o) => o.Impressora === a.id),
                  "Horas",
                ),
            }
          : k === "Filamentos"
            ? {
                ...a,
                PorKg: (a.Valor * 1000) / a.Original,
                PorGrama: a.Valor / a.Original,
              }
            : a,
    );
  function go(s: string) {
    const target = s === "Coleções" ? "#colecoes" : "";
    history.replaceState(null, "", location.pathname + target);
    H(target);
    K(s);
    M(false);
    X(null);
    E("");
    A("");
    window.scrollTo(0, 0);
  }
  function create(s: string) {
    go(s);
    X(
      s === "Coleções"
        ? { ...blank(schemas[s]), Produtos: [] }
        : s === "Produtos"
          ? {
              ...blank(schemas[s]),
              Embalagem: +d.Regras[0].p.embalagem,
              Acessórios: +d.Regras[0].p.acessorios,
            }
          : blank(schemas[s]),
    );
  }
  async function save(row: any, kind = formKind, action?: string) {
    B(true);
    E("");
    try {
      const { upload, removeFile, _produto, _line, ...fields } = row;
      if (kind === "Produção") {
        if (!row.Materiais.length)
          throw Error("Confirme a composição antes de imprimir");
        fields.Materiais = row.Materiais.reduce((arr, m) => {
          const a = arr.find((l) => l.Carretel == m.Carretel);
          if (a) {
            for (const key of [
              "Previsto",
              "PerdaPrevista",
              "Consumo",
              "Desperdício",
            ])
              a[key] = gram(+a[key] + +m[key]);
          } else arr.push({ ...m });
          return arr;
        }, []);
      }
      await api(
        "save",
        {
          kind,
          removeFile: kind === "Produtos" && !!removeFile,
          row: fields,
          id: row.id,
          action,
          revision,
          token: crypto.randomUUID(),
        },
        kind === "Produtos" && !action ? upload : undefined,
      );
      if (_line != null) {
        const selected = description(d.Filamentos[0]);
        const parts =
          _line === -1
            ? [{ ...selected, Peso: "", Perda: 0 }]
            : _produto.Composição.map((l, i) =>
                i === _line ? { ...l, ...selected } : l,
              );
        X({ ..._produto, Composição: parts });
      } else X(_produto ? { ..._produto, Licença: d.Licenças[0].id } : null);
      if (kind === "Coleções" && (action === "delete" || !row.id))
        go("Coleções");
      if (row._prepare) go("Produção");
      A("Registro salvo");
      V(version + 1);
      setTimeout(() => A(""), 3000);
      if (row._prepare) {
        try {
          await api("imprimir", {
            id: row.Produto,
            revision,
            ordem: d.Produção[0].id,
          });
          A("Abertura solicitada. Confira a impressão no Bambu Studio.");
        } catch (e) {
          E(
            "Ordem reservada. " +
              e.message +
              " Reabra pela ordem ou cancele para liberar o saldo.",
          );
        }
      }
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  const closed =
    formKind === "Produção" &&
    x?.id &&
    finished.includes(d.Produção.find((o) => o.id === x.id)?.Estado);
  let related: any = x?.id
    ? (
        {
          Clientes: ["Vendas", "Cliente"],
          Fornecedores: ["Filamentos", "Fornecedor"],
          Licenças: ["Produtos", "Licença"],
          Impressoras: ["Produção", "Impressora"],
          Produtos: ["Estoque", "Item"],
          Filamentos: ["Estoque", "Item"],
        } as any
      )[formKind]
    : null;
  let locked = x?.id
    ? formKind === "Produção"
      ? ["Produto", "Impressora", "Quantidade"]
      : k === "Vendas"
        ? Object.keys(schema).filter(
            (t) => !["Estado", "Financeiro", "Entrega", "Prazo"].includes(t),
          )
        : k === "Filamentos"
          ? ["Restante", "Original"]
          : k === "Financeiro"
            ? ["Descrição", "Tipo", "Valor", "Data", "Grupo", "Referência"]
            : []
    : [];
  return (
    <div className="workspace">
      <aside className={menu ? "show" : ""}>
        <Brand theme={theme} />
        <nav>
          {Object.entries<any>(icons).map(([s, Icon], i) =>
            !admin && ["Auditoria", "Usuários"].includes(s) ? null : (
              <React.Fragment key={s}>
                {[0, 7, 10, 15].includes(i) && (
                  <small>
                    {
                      {
                        0: "Operação",
                        7: "Gestão",
                        10: "Cadastros",
                        15: "Sistema",
                      }[i]
                    }
                  </small>
                )}
                <button
                  className={k === s ? "active" : ""}
                  onClick={() => go(s)}
                >
                  <Icon />
                  {s}
                </button>
              </React.Fragment>
            ),
          )}
          <small>Configurações</small>
          {admin && (
            <>
              <button
                className={k === settings ? "active" : ""}
                onClick={() => go(settings)}
              >
                <Settings />
                {settings}
              </button>
            </>
          )}
          {sections.map((s, i) =>
            admin || i >= 2 ? (
              <button
                key={s}
                className={k === s ? "active" : ""}
                onClick={() => go(s)}
              >
                <Settings />
                {s}
              </button>
            ) : null,
          )}
        </nav>
        <div className="account">
          <b>{u.Login[0].toUpperCase()}</b>
          <div>
            {u.Login}
            <small>{roleNames[u.Perfil]}</small>
          </div>
          <button
            aria-label="Sair"
            onClick={async () => {
              await api("logout");
              location.reload();
            }}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      {menu && <div className="shade" onClick={() => M(false)} />}
      <main>
        <header>
          <button aria-label="Menu" className="mobile" onClick={() => M(true)}>
            <Menu />
          </button>
          <span className="company">
            {theme.icon && <img src={theme.icon} alt="Ícone da empresa" />}
            {theme.name}
          </span>
          <ChevronRight />
          {k}
          <div />
          <button
            aria-label="Trocar tema"
            onClick={toggle}
            title="Alternar tema nesta sessão"
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button aria-label="Alertas" onClick={() => go("Alertas")}>
            <Bell />
            {notes.length || ""}
          </button>
        </header>
        <section className="body">
          {native && admin && k === "Painel" && !x && !busy && (
            <Updates banner admin={admin} api={api} />
          )}
          <div className="bar heading">
            <div>
              <h1>{k === "Painel" ? "Visão geral" : (current?.Nome ?? k)}</h1>
              {k === "Painel" && (
                <p>
                  {new Date().toLocaleDateString("pt-BR", {
                    dateStyle: "full",
                  })}
                </p>
              )}
            </div>
            {edit && !current && (schema || k === "Painel") && (
              <button
                className="primary"
                onClick={() => create(k === "Painel" ? "Vendas" : k)}
              >
                <Plus />
                {k === "Painel" || k === "Vendas"
                  ? "Nova venda"
                  : k === "Coleções"
                    ? "Nova coleção"
                    : k === "Estoque"
                      ? "Movimentar"
                      : "Adicionar"}
              </button>
            )}
          </div>
          {notice && <p role="status">{notice}</p>}
          {!x && error && <p role="alert">{error}</p>}
          {sections.includes(k) ? (
            <LocalSettings
              key={k}
              page={k}
              preferences={preferences}
              native={native}
              admin={admin}
              api={api}
              file={file}
              saveFile={saveFile}
            />
          ) : admin && k === settings ? (
            <Appearance
              published={published}
              update={update}
              api={api}
              file={file}
            />
          ) : k === "Painel" ? (
            <Dashboard go={go} notes={notes} />
          ) : k === "Coleções" ? (
            <Collections
              data={d}
              lines={r.lines}
              current={current}
              edit={edit ? X : null}
              product={X}
            />
          ) : k === "Relatórios" ? (
            <Reports />
          ) : k === "Precificação" ? (
            <Pricing key={version} save={save} />
          ) : (
            <>
              {k === "Financeiro" && <Cards values={r.metrics} />}
              {k === "Filamentos" && (
                <>
                  <Spools d={d} open={X} edit={edit} />
                  <details>
                    <summary>Consultar e exportar carretéis</summary>
                    <Table
                      name="Filamentos"
                      cols={columns.Filamentos}
                      rows={rows}
                      open={X}
                    />
                  </details>
                  <details>
                    <summary>Totais por marca e cor</summary>
                    <Table name="Saldos" rows={r.tables.Filamentos} />
                  </details>
                </>
              )}
              {k === "Alertas" && (
                <article>
                  <h2>Notificações</h2>
                  {notes.map((a, i) => (
                    <p key={i}>{a}</p>
                  ))}
                  {!notes.length && <p>Nenhuma pendência</p>}
                </article>
              )}
              {k !== "Filamentos" && (
                <Table
                  key={k}
                  rows={rows}
                  name={k}
                  cols={columns[k]}
                  open={
                    schema && !["Estoque", "Usuários"].includes(k)
                      ? (a: any) => {
                          E("");
                          X(a);
                        }
                      : null
                  }
                />
              )}
            </>
          )}
        </section>
      </main>
      {x && (
        <Modal
          key={formKind}
          title={x._prepare ? "Preparar impressão" : formKind}
          id={x.id}
          close={() => {
            X(x._produto ?? null);
            E("");
          }}
          error={error}
          onSubmit={(e) => {
            e.preventDefault();
            if (edit && !closed && !busy) save(x);
          }}
          actions={
            <>
              {formKind === "Coleções" && x.id && edit && (
                <>
                  <Button
                    type="button"
                    onClick={() =>
                      X({
                        ...x,
                        Nome: x.Nome + " (cópia)",
                        id: undefined,
                        Estado: "Inativa",
                      })
                    }
                  >
                    Duplicar
                  </Button>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      save({
                        ...x,
                        Estado:
                          x.Estado === "Arquivada" ? "Ativa" : "Arquivada",
                      })
                    }
                  >
                    {x.Estado === "Arquivada" ? "Reativar" : "Arquivar"}
                  </Button>
                  {admin && (
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        confirm(
                          "Excluir esta coleção? Os produtos serão mantidos.",
                        ) && save(x, formKind, "delete")
                      }
                    >
                      Excluir
                    </Button>
                  )}
                </>
              )}
              {formKind === "Produtos" && x.id && edit && (
                <>
                  <Button
                    type="button"
                    onClick={() => X({ ...x, id: undefined, SKU: "" })}
                  >
                    Duplicar
                  </Button>
                  <Button
                    type="button"
                    onClick={() =>
                      X({ ...x, id: undefined, SKU: "", Variação: x.id })
                    }
                  >
                    Criar variação
                  </Button>
                  {admin && (
                    <Button
                      type="button"
                      onClick={() =>
                        confirm("Excluir produto?") &&
                        save(x, formKind, "delete")
                      }
                    >
                      Excluir
                    </Button>
                  )}
                </>
              )}
              {edit && !closed && (
                <Button type="submit" className="primary" disabled={busy}>
                  {x._prepare
                    ? "Reservar e abrir no Bambu Studio"
                    : formKind === "Produção" && finished.includes(x.Estado)
                      ? "Confirmar encerramento"
                      : "Salvar"}
                </Button>
              )}
            </>
          }
        >
          {" "}
          <p>
            {
              (
                {
                  Produção:
                    "Consumo e desperdício são acumulados e separados. Outros custos excluem filamento. A conclusão é definitiva.",
                  Vendas:
                    "Frete pago pela loja. O percentual progressivo soma-se ao desconto fixo. Reservas separam peças sem faturar. Confira o custo cadastrado.",
                  Estoque:
                    "Unidades inteiras para produtos e gramas para carretéis. Libere reservas manuais aqui.",
                  Filamentos:
                    "Informe o peso líquido e o valor de aquisição por carretel.",
                  Produtos:
                    "Registre o saldo inicial em Estoque. Simule os valores e salve para confirmar.",
                  Alertas:
                    "Limite em dias para datas e em % para margem. Perda excessiva e divergência usam gramas por ordem. Mínimos físicos ficam nos cadastros.",
                  Financeiro:
                    "Lance compras e investimentos manualmente. Vendas, manutenção e falhas já entram no resumo.",
                } as any
              )[formKind]
            }
          </p>
          {x._prepare && !d.Impressoras.length && (
            <p role="alert">
              Cadastre uma impressora no menu Impressoras para continuar.
            </p>
          )}
          <fieldset disabled={!edit || !!closed}>
            <Fields schema={schemas[formKind]} x={x} set={X} locked={locked} />
            {formKind === "Filamentos" && (
              <>
                <SpoolFields d={d} x={x} set={X} />
                <Impact d={d} x={x} set={X} />
              </>
            )}
            {formKind === "Produtos" && (
              <Composition
                d={d}
                x={x}
                set={X}
                create={(product, index) => {
                  E("");
                  X({
                    ...blank(schemas.Filamentos),
                    _produto: product,
                    _line: index,
                  });
                }}
              />
            )}
            {formKind === "Produção" && <Order d={d} x={x} set={X} />}
            {formKind === "Coleções" && (
              <Picker products={d.Produtos} x={x} set={X} />
            )}
          </fieldset>
          {formKind === "Produtos" && (
            <PrintField
              product={x}
              set={X}
              edit={edit}
              open={() => {
                const p = d.Produtos.find((a) => a.id === x.id);
                if (p.Revisar || !p.Composição?.length)
                  throw Error(
                    "Confirme e salve a composição do produto antes de imprimir.",
                  );
                if (
                  JSON.stringify(x.Composição) !== JSON.stringify(p.Composição)
                )
                  throw Error("Salve a composição antes de imprimir.");
                X({
                  ...blank(schemas.Produção),
                  _prepare: true,
                  Produto: p.id,
                  Impressora: d.Impressoras[0]?.id || "",
                  Materiais: prepare(d, p, 1),
                  Estimativa: p.Horas,
                });
              }}
            />
          )}
          <datalist id="tipos">
            {[
              "Vitalícia",
              "Mensal",
              "Anual",
              "Creative Commons",
              "Domínio público",
              "Autorização personalizada",
              "Uso exclusivamente pessoal",
            ].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </datalist>
          {formKind === "Produtos" &&
            x.id &&
            d.Coleções.some((c) => c.Produtos.includes(x.id)) && (
              <section>
                <h3>Coleções deste produto</h3>
                {d.Coleções.filter((c) => c.Produtos.includes(x.id)).map(
                  (c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        X(null);
                        location.hash = "colecoes/" + c.id;
                      }}
                    >
                      {c.Nome} · {c.Estado}
                    </button>
                  ),
                )}
              </section>
            )}
          {related && (
            <details>
              <summary>{related[0]} relacionados</summary>
              {d[related[0]]
                .filter((a) => a[related[1]] === x.id)
                .map((a) => (
                  <p key={a.id}>
                    #{a.id} · {fmt("", a.Data || a.Aquisição || a.Início)} ·{" "}
                    {a.Motivo || a.Estado || a.Código} ·{" "}
                    {a.Itens?.map((m) => m.Quantidade + " × " + m.SKU).join(
                      ", ",
                    ) ||
                      a.Nome ||
                      a.Material ||
                      a.Quantidade}{" "}
                    · {money(a.Cobrança ?? a.Preço ?? a.Valor ?? a.Custo ?? 0)}
                  </p>
                ))}
            </details>
          )}
          {formKind === "Produção" &&
            x.id &&
            !closed &&
            edit &&
            d.Produtos.find((p) => p.id == x.Produto)?.Arquivo && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api("imprimir", {
                      id: x.Produto,
                      revision,
                      ordem: x.id,
                    });
                    X(null);
                    A("Abertura solicitada.");
                  } catch (e) {
                    E(e.message);
                  }
                }}
              >
                Reabrir no Bambu Studio
              </button>
            )}
        </Modal>
      )}
    </div>
  );
}

document.title = program.name;
const root = createRoot(document.getElementById("root")!);
api("state")
  .then(async () => {
    if (u) {
      const start = await readTheme();
      root.render(
        <ThemeRoot start={start}>{(props) => <App {...props} />}</ThemeRoot>,
      );
    } else
      root.render(
        <Access setup={setup} native={native} api={api} file={file} />,
      );
  })
  .catch(() =>
    root.render(
      <p role="alert">
        Não foi possível abrir os dados locais. Confira a instalação e o banco
        de dados.
      </p>,
    ),
  );
