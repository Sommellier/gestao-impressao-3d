import { Access, LocalSettings, sections } from "./Desktop.tsx";
import { options, program, roleNames } from "./program.ts";
import { useCurrency, currencySymbol } from "./reports.ts";
let native = false,
  preferences = options;
import {
  Appearance,
  Brand,
  ThemeRoot,
  readTheme,
  settings,
} from "./Appearance.tsx";
import { PrintField } from "./PrintField.tsx";
import { Collections, Picker } from "./collections.tsx";
import { FolderOpen } from "lucide-react";
import React, { useState as state } from "react";
import { createRoot } from "react-dom/client";
import {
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
  Search,
  ChevronRight,
  Factory,
  Store,
  Wrench,
  UserCog,
  ArrowUpRight,
  Inbox,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";
import { schemas, details, available, simulate, today, sum } from "./model.ts";
import { alerts, reports, money } from "./reports.ts";
import { calculate, defaults, formulas } from "./price.ts";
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
function saveFile(data: any, name: string) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let title = (x: any) =>
  x?.SKU
    ? x.Nome + " · " + x.SKU
    : x?.Código
      ? x.Código + " · " + x.Material + " " + x.Cor
      : x?.Nome || x?.Modelo || "#" + x?.id;
let labels: any = {
  SKU: "SKU",
  id: "Nº",
  Variação: "Produto base",
  Taxas: "Taxas adicionais (R$)",
  Frete: "Frete pago pela loja",
  OutrosCustos: "Outros custos da ordem",
  Estimativa: "Horas previstas",
  Consumo: "Consumo útil (g)",
  Percentual: "Percentual (%)",
  A_partir_de: "Desconto a partir de (un.)",
  Hexadecimal: "Código da cor",
  Preços: "Preços por canal",
  Marca: "Marca do filamento",
  Original: "Peso original",
  Quantidade: "Quantidade",
  pos: "Pós-processamento (h)",
  kg: "Preço por kg",
  minima: "Margem mínima (%)",
  premium: "Margem premium (%)",
  falha: "Falha (%)",
  maquina: "Impressora (R$)",
  markup: "Markup (%)",
  taxa: "Canal (%)",
  imposto: "Imposto (%)",
  desconto: "Desconto (%)",
  horaTrabalho: "Mão de obra (R$/h)",
  reserva: "Manutenção",
  unidades: "Equilíbrio (un.)",
  totalComTaxas: "Custo com taxas",
  Venda: "Preço de venda",
};
const label = (k: string) =>
  labels[k] ||
  k[0].toUpperCase() +
    k
      .slice(1)
      .replace(/([A-Z])/g, " $1")
      .replaceAll("_", " ");
let file = (f: File) =>
  new Promise<string>((resolve, reject) => {
    let r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(f);
  });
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
function Fields({ schema, x, set, locked = [], canal }: any) {
  return (
    <div className="grid">
      {Object.entries<any>(schema).map(([k, t]) => {
        let v = x[k],
          change = (value: any) => {
            let next = { ...x, [k]: value };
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
              <label>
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
              </label>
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
            t.startsWith?.("!") ||
            ["item", "password", "n", "g", "$", "#"].includes(t) ||
            ["Data", "Aquisição"].includes(k),
          onChange: (e: any) => change(e.target.value),
        };
        return (
          <label key={k}>
            {schema === schemas.Licenças && k === "Original"
              ? "Link original"
              : label(k).replace("R$", currencySymbol())}{" "}
            {t === "g" ? "(g)" : t === "$" ? "(" + currencySymbol() + ")" : ""}
            {choices ? (
              <select {...props}>
                {!Array.isArray(t) && <option value="">Selecione</option>}
                {choices.map((a: any) => (
                  <option key={a.id || a} value={a.id || a}>
                    {a.id ? title(a) : k === "Perfil" ? roleNames[a] : a}
                  </option>
                ))}
              </select>
            ) : t === "image" ? (
              <>
                <input
                  type="file"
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
                step={t === "#" ? 1 : t === "$" ? 0.01 : 0.001}
              />
            ) : (
              <input
                {...props}
                type={t || "text"}
                list={k === "Tipo" ? "tipos" : undefined}
              />
            )}
          </label>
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
function Table({ rows, open, cols, name }: any) {
  let [q, Q] = state(""),
    [sort, S] = state(""),
    [dir, D] = state(1),
    [page, P] = state(0);
  let keys =
    cols ||
    Object.keys(rows[0] || {}).filter(
      (k) => !["Fotos", "Comprovantes", "Preços", "Observações"].includes(k),
    );
  let list = rows.filter((x: any) =>
    keys.some((k: string) =>
      fmt(k, x[k]).toLowerCase().includes(q.toLowerCase()),
    ),
  );
  if (sort)
    list.sort(
      (a: any, b: any) =>
        dir *
        (typeof a[sort] === "number" && !refs[sort]
          ? a[sort] - b[sort]
          : fmt(sort, a[sort]).localeCompare(fmt(sort, b[sort]), "pt-BR", {
              numeric: true,
            })),
    );
  let p = Math.min(page, Math.max(0, Math.ceil(list.length / 12) - 1));
  async function download(excel: boolean) {
    let data = [
      keys,
      ...list.map((x: any) =>
        keys.map((k: string) =>
          typeof x[k] === "number" && !refs[k] ? x[k] : fmt(k, x[k]),
        ),
      ),
    ];
    if (excel) {
      let X = (await import("exceljs")).default,
        w = new X.Workbook(),
        s = w.addWorksheet("Relatório");
      s.addRows(data);
      s.columns.forEach((c) => (c.width = 24));
      s.getRow(1).font = { bold: true };
      saveFile(await w.xlsx.writeBuffer(), name + ".xlsx");
    } else
      saveFile(
        "\ufeff" +
          data
            .map((row) =>
              row
                .map(
                  (v: any) =>
                    '"' +
                    String(v)
                      .replace(/^[=+@\-\t\r]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(";"),
            )
            .join("\r\n"),
        name + ".csv",
      );
  }
  return (
    <article>
      <div className="bar tools">
        <label className="search">
          <Search />
          <input
            aria-label="Pesquisar"
            placeholder="Pesquisar..."
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              P(0);
            }}
          />
        </label>
        <span>{list.length} registros</span>
        {name && !!list.length && (
          <>
            <button onClick={() => download(false)}>CSV</button>
            <button onClick={() => download(true)}>Excel</button>
            <button onClick={() => print()}>PDF</button>
          </>
        )}
      </div>
      {!list.length ? (
        <Empty
          text={
            q
              ? "Nenhum resultado"
              : "Nenhum registro em " + (name || "exibição")
          }
        />
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {keys.map((k: string) => (
                  <th key={k}>
                    <button
                      onClick={() => {
                        S(k);
                        D(sort === k ? -dir : 1);
                      }}
                    >
                      {label(k)} {sort === k ? (dir > 0 ? "↑" : "↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((x: any, i: number) => (
                <tr
                  key={i}
                  className={Math.floor(i / 12) === p ? "" : "hidden"}
                  onClick={() => open?.(x)}
                >
                  {keys.map((k: string, j: number) => (
                    <td key={k}>
                      {!j && x.Fotos?.[0] && <img src={x.Fotos[0]} alt="" />}
                      {!j && open ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            open(x);
                          }}
                        >
                          {fmt(k, x[k])}
                        </button>
                      ) : k === "Estado" ? (
                        <mark>{x[k]}</mark>
                      ) : (
                        fmt(k, x[k])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.length > 12 && (
        <footer>
          <button disabled={!p} onClick={() => P(p - 1)}>
            Anterior
          </button>
          {p + 1} / {Math.ceil(list.length / 12)}
          <button
            disabled={(p + 1) * 12 >= list.length}
            onClick={() => P(p + 1)}
          >
            Próxima
          </button>
        </footer>
      )}
    </article>
  );
}
function Empty({ text }: any) {
  return (
    <div className="empty">
      <Inbox />
      {text}
    </div>
  );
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
            <label key={k}>
              {k}
              <input
                value={f[k]}
                disabled={u.Perfil !== "Admin"}
                onChange={(e) => F({ ...f, [k]: e.target.value })}
              />
            </label>
          ))}
          {u.Perfil === "Admin" && (
            <>
              <label>
                Importar parâmetros do modelo original
                <input
                  type="file"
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
              </label>
              <button
                disabled={!out}
                className="primary"
                onClick={() => save({ p, f }, "Regras")}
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
function Cards({ values }: any) {
  return (
    <div className="cards">
      {Object.entries<any>(values).map(([k, v], i) => {
        let Icon = [Wallet, ChartColumn, ShoppingBag, Factory][i % 4];
        return (
          <article key={k}>
            <div className="bar">
              {k}
              <Icon />
            </div>
            <strong>{typeof v === "number" ? money(v) : v}</strong>
          </article>
        );
      })}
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
  const formKind = x?._produto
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
            Margem: a.Preço
              ? ((1 - a.Custo / a.Preço) * 100).toFixed(1) + "%"
              : "—",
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
        : blank(schemas[s]),
    );
  }
  async function save(row: any, kind = formKind, action?: string) {
    B(true);
    E("");
    try {
      const { upload, removeFile, _produto, ...fields } = row;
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
      X(_produto ? { ..._produto, Licença: d.Licenças[0].id } : null);
      if (kind === "Coleções" && (action === "delete" || !row.id))
        go("Coleções");
      A("Registro salvo");
      V(version + 1);
      setTimeout(() => A(""), 3000);
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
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
    ? k === "Vendas"
      ? Object.keys(schema).filter(
          (t) => !["Estado", "Financeiro", "Entrega", "Prazo"].includes(t),
        )
      : k === "Filamentos"
        ? ["Restante", "Original", "Valor"]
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
                <Table name="Saldos" rows={r.tables.Filamentos} />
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
            </>
          )}
        </section>
      </main>
      {x && (
        <div
          className="overlay"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              X(x._produto ?? null);
              E("");
            }
          }}
        >
          <form
            role="dialog"
            aria-label={formKind}
            onSubmit={(e) => {
              e.preventDefault();
              save(x);
            }}
          >
            <div className="bar">
              <h2>
                {formKind} {x.id ? "#" + x.id : ""}
              </h2>
              <button
                aria-label="Fechar"
                type="button"
                onClick={() => {
                  X(x._produto ?? null);
                  E("");
                }}
              >
                <XIcon />
              </button>
            </div>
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
                      "Um cadastro por carretel. Informe o valor do rolo inteiro.",
                    Produtos:
                      "Registre o saldo inicial em Estoque. Custo unitário manual, incluindo embalagem e acessórios.",
                    Alertas:
                      "Limite em dias para datas e em % para margem. Mínimos físicos ficam nos cadastros.",
                    Financeiro:
                      "Lance compras e investimentos manualmente. Vendas, manutenção e falhas já entram no resumo.",
                  } as any
                )[formKind]
              }
            </p>
            <fieldset disabled={!edit}>
              <Fields
                schema={schemas[formKind]}
                x={x}
                set={X}
                locked={locked}
              />
              {formKind === "Coleções" && (
                <Picker products={d.Produtos} x={x} set={X} />
              )}
            </fieldset>
            {formKind === "Produtos" && (
              <PrintField
                product={x}
                set={X}
                edit={edit}
                open={() => api("imprimir", { id: x.id, revision })}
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
                      ·{" "}
                      {money(a.Cobrança ?? a.Preço ?? a.Valor ?? a.Custo ?? 0)}
                    </p>
                  ))}
              </details>
            )}
            {k === "Produção" && <p>{simulate(d, x)}</p>}
            {error && <p role="alert">{error}</p>}
            <footer>
              {formKind === "Coleções" && x.id && edit && (
                <>
                  <button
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
                  </button>
                  <button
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
                  </button>
                  {admin && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        confirm(
                          "Excluir esta coleção? Os produtos serão mantidos.",
                        ) && save(x, formKind, "delete")
                      }
                    >
                      Excluir
                    </button>
                  )}
                </>
              )}
              {formKind === "Produtos" && x.id && edit && (
                <>
                  <button
                    type="button"
                    onClick={() => X({ ...x, id: undefined, SKU: "" })}
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      X({ ...x, id: undefined, SKU: "", Variação: x.id })
                    }
                  >
                    Criar variação
                  </button>
                  {admin && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Excluir produto?") &&
                        save(x, formKind, "delete")
                      }
                    >
                      Excluir
                    </button>
                  )}
                </>
              )}
              {edit && (
                <button className="primary" disabled={busy}>
                  Salvar
                </button>
              )}
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
const XIcon = X;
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
