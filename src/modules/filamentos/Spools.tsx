import { Field } from "../../components/Forms.tsx";
import { useState, useId } from "react";
import { available, sum } from "../../domain/model.ts";
import { cost, types, gram, effects, norm } from "../../domain/filaments.ts";
import { money } from "../../domain/reports.ts";
const colors = {
  preto: "#202125",
  branco: "#fafafa",
  vermelho: "#cf2435",
  azul: "#2165bd",
  amarelo: "#ffc400",
  verde: "#177d48",
};
const hex = (r) =>
  /^#[0-9a-f]{6}$/i.test(r.Hexadecimal)
    ? r.Hexadecimal
    : colors[norm(r.Cor)] || "#888d99";
export function Spool({ r, compact = false }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const color = hex(r),
    gradient = ["Degradê", "Multicolorido"].includes(r.Efeito);
  return (
    <svg
      className="spool"
      viewBox="0 0 190 124"
      role="img"
      aria-label={"Carretel " + r.Material + " " + r.Cor}
    >
      <defs>
        <linearGradient id={id + "c"}>
          <stop stopColor={color} />
          {r.Efeito === "Multicolorido" && (
            <stop offset=".5" stopColor="#ffc445" />
          )}
          <stop offset="1" stopColor={r.Secundária || "#5879dc"} />
        </linearGradient>
        <linearGradient id={id + "s"} x2="0" y2="1">
          <stop stopColor="#000" stopOpacity=".32" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".24" />
          <stop offset=".57" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".34" />
        </linearGradient>
        <pattern
          id={id + "p"}
          width="4"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0v6" stroke="#888" strokeOpacity=".5" />
        </pattern>
      </defs>
      <rect
        x="39"
        y="21"
        width="112"
        height="82"
        stroke="#848996"
        fill={gradient ? "url(#" + id + "c)" : color}
        fillOpacity={r.Efeito === "Translúcido" ? 0.48 : 1}
      />
      {["p", "s"].map((k) => (
        <rect
          key={k}
          x="39"
          y="21"
          width="112"
          height="82"
          fill={"url(#" + id + k + ")"}
        />
      ))}
      {r.Efeito === "Mármore" &&
        Array.from({ length: 65 }, (_, i) => (
          <circle
            key={i}
            cx={44 + ((i * 47) % 102)}
            cy={23 + ((i * i * 13) % 77)}
            r="1.2"
            fill="#848383"
          />
        ))}
      {[39, 151].map((x) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy="62"
            rx="21"
            ry="55"
            fill={x === 39 ? "#b4bbc6" : "#d4dae1"}
            stroke="#737f90"
          />
          <ellipse
            cx={x}
            cy="62"
            rx="9"
            ry="21"
            fill="#545e6c"
            stroke="#eceff4"
            strokeWidth="2"
          />
        </g>
      ))}
      {!compact && (
        <>
          <rect
            x="63"
            y="48"
            width="64"
            height="28"
            rx="5"
            fill="#fff"
            stroke="#86909a"
          />
          <text
            x="95"
            y="66"
            fontSize="12"
            fontWeight="bold"
            fill="#20252b"
            textAnchor="middle"
          >
            {r.Material?.slice(0, 8)}
          </text>
        </>
      )}
    </svg>
  );
}
export const materials = (d) => [
  ...new Set<string>([
    ...types,
    ...d.Tipos.filter((t) => t.Estado === "Ativo").map((t) => t.Nome),
    ...d.Filamentos.map((r) => r.Material).filter(
      (t) => !d.Tipos.some((a) => a.Nome === t && a.Estado === "Arquivado"),
    ),
  ]),
];
export function SpoolFields({ x, set, d }) {
  const color = hex(x);
  return (
    <section>
      <Spool r={x} />
      {x.id && (
        <>
          <Field>
            Status do filamento
            <select
              value={x.Inativo ? "Inativo" : "Ativo"}
              onChange={(e) =>
                set({ ...x, Inativo: e.target.value === "Inativo" })
              }
            >
              <option>Ativo</option>
              <option>Inativo</option>
            </select>
          </Field>
          <small>
            O status, a identificação e a cor são comuns aos carretéis
            equivalentes. O valor é individual.
          </small>
        </>
      )}
      <div className="grid">
        <Field>
          Tipo de material
          <input
            required
            list="materiais"
            value={x.Material}
            onChange={(e) => set({ ...x, Material: e.target.value })}
          />
        </Field>
        <datalist id="materiais">
          {materials(d).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </datalist>
        <Field>
          Selecionar cor
          <input
            type="color"
            value={color}
            onChange={(e) => set({ ...x, Hexadecimal: e.target.value })}
          />
        </Field>
        <Field>
          Código da cor
          <input
            pattern="#[a-fA-F0-9]{6}"
            placeholder={color}
            value={x.Hexadecimal || ""}
            onChange={(e) => set({ ...x, Hexadecimal: e.target.value })}
          />
        </Field>
        <Field>
          Acabamento
          <select
            value={x.Efeito || effects[0]}
            onChange={(e) => set({ ...x, Efeito: e.target.value })}
          >
            {effects.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        {["Degradê", "Multicolorido"].includes(x.Efeito) && (
          <Field>
            Cor secundária
            <input
              type="color"
              value={x.Secundária || "#5879dc"}
              onChange={(e) => set({ ...x, Secundária: e.target.value })}
            />
          </Field>
        )}
        {!x.id && (
          <Field>
            Quantidade de carretéis
            <input
              required
              type="number"
              min="1"
              max="100"
              value={x.Unidades ?? 1}
              onChange={(e) => set({ ...x, Unidades: e.target.value })}
            />
          </Field>
        )}
      </div>
      <p>
        Valores por carretel. Lotes recebem códigos numerados e saldos
        individuais.
      </p>
      {!!+x.Original && (
        <b>
          {money(cost(x, 1000))}/kg ·{" "}
          {cost(x, 1).toLocaleString("pt-BR", { maximumFractionDigits: 6 })}/g
        </b>
      )}
    </section>
  );
}
const status = (r) =>
  r.Inativo
    ? "Inativo"
    : !r.Restante
      ? "Esgotado"
      : available(r) <= 0
        ? "Reservado"
        : available(r) <= r.Mínimo
          ? "Baixo"
          : "Disponível";
export function Spools({ d, open, edit }) {
  const [filters, F] = useState<any>({});
  const list = d.Filamentos.filter((r) =>
    Object.entries(filters).every(
      ([k, v]) => !v || v === (k === "Disponibilidade" ? status(r) : r[k]),
    ),
  );
  const groups = Object.groupBy<string, any>(list, (r) => norm(r.Material));
  return (
    <>
      <div className="grid">
        {["Material", "Marca", "Cor", "Disponibilidade"].map((k) => (
          <Field key={k}>
            {k}
            <select
              aria-label={"Filtrar por " + k}
              value={filters[k] || ""}
              onChange={(e) => F({ ...filters, [k]: e.target.value })}
            >
              <option value="">Todos</option>
              {[
                ...new Set<string>(
                  d.Filamentos.map((r) =>
                    k === "Disponibilidade" ? status(r) : r[k],
                  ),
                ),
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        ))}
      </div>
      <details>
        <summary>Tipos de material</summary>
        <p>{types.join(" · ")}</p>
        <div className="bar">
          {d.Tipos.map((t) => (
            <button key={t.id} onClick={() => open({ ...t, _type: true })}>
              {t.Nome} · {t.Estado}
            </button>
          ))}
          {edit && (
            <button
              onClick={() => open({ _type: true, Nome: "", Estado: "Ativo" })}
            >
              Novo tipo
            </button>
          )}
        </div>
      </details>
      {!list.length && <p>Nenhum carretel encontrado.</p>}
      {Object.keys(groups)
        .sort()
        .map((k) => {
          const rows = groups[k];
          return (
            <article key={k}>
              <div className="bar">
                <h2>{rows[0].Material}</h2>
                <span>
                  {rows.length} {rows.length === 1 ? "carretel" : "carretéis"} ·{" "}
                  {gram(sum(rows, available)).toLocaleString("pt-BR")} g
                  disponíveis
                </span>
              </div>
              <div className="spools">
                {rows.map((r) => (
                  <button key={r.id} className="reel" onClick={() => open(r)}>
                    <Spool r={r} />
                    <strong>
                      {r.Cor} · {r.Marca}
                    </strong>
                    <small>
                      {r.Código} · {r.Nome || r.Material}
                    </small>
                    <b>
                      {r.Restante.toLocaleString("pt-BR")} /{" "}
                      {r.Original.toLocaleString("pt-BR")} g
                    </b>
                    <progress value={r.Restante} max={r.Original} />
                    <small>
                      {+((100 * r.Restante) / r.Original).toFixed(1)}% ·{" "}
                      {status(r)}
                    </small>
                    <span>
                      {available(r)} g livres · {r.Reservado || 0} g reservados
                    </span>
                    <small>1 carretel · {money(cost(r, 1000))}/kg</small>
                  </button>
                ))}
              </div>
            </article>
          );
        })}
    </>
  );
}
