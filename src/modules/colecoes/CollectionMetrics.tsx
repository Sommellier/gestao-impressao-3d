import { Field } from "../../components/Forms.tsx";
import { estimate } from "../../domain/filaments.ts";
import { useState } from "react";
import { simulateCollection } from "./simulation.ts";
import { money, currencySymbol } from "../../domain/reports.ts";
const num = (v: number, maximumFractionDigits = 3) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits });
const mass = (g: number) => num(g) + " g · " + num(g / 1000, 6) + " kg";
const cash = (v: number | null) => (v == null ? "—" : money(v / 100));
const percent = (v: number | null) => (v == null ? "—" : num(v, 2) + "%");
const sign = (v: number | null) =>
  v == null || !v ? "" : v > 0 ? "gain" : "loss";
function time(duration: number | null) {
  if (!duration) return "—";
  const m = Math.round((duration * 60) / 1000);
  return m
    ? Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"
    : "< 1 min";
}
function Metric({
  label,
  value,
  tone = "",
}: {
  label: string;
  value: string | number;
  tone?: string;
}) {
  return (
    <article>
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
    </article>
  );
}
function Details({ items }: { items: Record<string, string | number> }) {
  return (
    <div className="metricDetails">
      {Object.entries(items).map(([label, value]) => (
        <div className="line" key={label}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}
    </div>
  );
}
export function CollectionMetrics({ data, r, product }: any) {
  const [quantity, Q] = useState("1"),
    [offer, O] = useState(""),
    [channel, C] = useState("");
  const fee =
    data.Canais.find((a) => a.id === Number(channel))?.Percentual ?? 0;
  const n = Number(quantity);
  const valid = Number.isInteger(n) && n >= 1 && n <= 100000;
  const price = offer === "" ? null : Number(offer);
  const quote = estimate(
    data.Filamentos,
    r.products.flatMap((p) => p.Composição ?? [p]),
  );
  const s = simulateCollection(r.products, data.Filamentos, n, price, fee);
  const name = (p) => (p ? p.Nome + " · " + p.SKU : "—");
  const units = (p) => (p ? name(p) + " (" + r.sold.get(p.id) + " un.)" : "—");
  if (!r.products.length)
    return (
      <article>
        <h2>Coleção vazia</h2>
        <p>Adicione produtos para calcular a produção e a rentabilidade.</p>
      </article>
    );
  return (
    <section className="metrics">
      <h2>Produção e rentabilidade estimadas</h2>
      <p>
        Uma unidade de cada produto por coleção, em sequência na mesma
        impressora. O estoque atual não reduz essa estimativa.
      </p>
      {s && (
        <>
          <div className="cards" aria-live="polite">
            <Metric label="Total de peças" value={s.pieces} />
            <Metric label="Custo de produção" value={cash(s.cost)} />
            <Metric
              label="Cotação dos filamentos (sem somar ao custo)"
              value={quote == null || !s.materials ? "—" : money(quote * n)}
            />
            <Metric label="Preço total de venda" value={cash(s.sales)} />
            <Metric
              label="Lucro estimado"
              value={cash(s.profit)}
              tone={sign(s.profit)}
            />
          </div>
          <article>
            <Details
              items={{
                "Peso dos produtos":
                  s.weight == null ? "—" : mass(s.weight / 1000),
                "Tempo de impressão": time(s.duration),
                Desperdício: s.waste == null ? "—" : mass(s.waste / 1000),
                "Lucro por hora": cash(s.perHour),
                "Filamento total":
                  s.consumed == null ? "—" : mass(s.consumed / 1000),
                "Margem estimada": percent(s.margin),
                "Percentual de desperdício": percent(s.wastePercent),
              }}
            />
            {s.issues.length > 0 && (
              <p className="warning">
                Confira os cadastros incompletos ou zerados.{" "}
                {s.issues.join(" / ")}
              </p>
            )}
          </article>
        </>
      )}
      <article>
        <h2>Simulador de produção e venda</h2>
        <p>
          A quantidade altera o lote acima. Os valores da oferta abaixo são por
          kit completo. A simulação não altera preços nem estoque.
        </p>
        <div className="grid">
          <Field>
            Quantidade de coleções
            <input
              type="number"
              min="1"
              max="100000"
              step="1"
              value={quantity}
              onChange={(e) => Q(e.target.value)}
            />
          </Field>
          <Field>
            Preço promocional por kit ({currencySymbol()})
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder={s ? cash(s.original) : ""}
              value={offer}
              onChange={(e) => O(e.target.value)}
            />
          </Field>
          <Field>
            Canal de venda
            <select
              aria-label="Canal de venda"
              value={channel}
              onChange={(e) => C(e.target.value)}
            >
              <option value="">Sem taxa de canal</option>
              {data.Canais.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.Nome} · {percent(c.Percentual)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!valid && (
          <p role="alert">Informe de 1 a 100.000 coleções inteiras.</p>
        )}
        {s && (
          <>
            <Details
              items={{
                "Preço original": cash(s.original),
                "Preço da oferta": cash(s.kit),
                [s.discount != null && s.discount < 0
                  ? "Acréscimo"
                  : "Desconto"]:
                  s.discount == null
                    ? "—"
                    : cash(Math.abs(s.discount)) +
                      " · " +
                      percent(
                        s.discountPercent == null
                          ? null
                          : Math.abs(s.discountPercent),
                      ),
                "Taxa do canal": cash(s.feeCents),
                "Lucro após desconto e taxa": cash(s.after),
                "Margem após desconto": percent(s.afterMargin),
                "Preço de equilíbrio": cash(s.equilibrium),
                "Lucro da oferta no lote": cash(
                  s.after == null ? null : s.after * n,
                ),
              }}
            />
            {s.kit == null && price != null && (
              <p role="alert">
                Informe um preço não negativo com até duas casas decimais.
              </p>
            )}
            {s.after != null && s.after < 0 && (
              <p role="alert" className="warning">
                Venda com prejuízo de {cash(-s.after)} por kit.
              </p>
            )}
          </>
        )}
      </article>
      <article>
        <h2>Disponibilidade de materiais</h2>
        {s?.materials ? (
          <>
            <p>
              Capacidade com o filamento disponível •{" "}
              <b>{s.materials.capacity} coleções completas</b>
            </p>
            {s.materials.capacity < n && (
              <p className="warning" role="status">
                Material insuficiente para produzir o lote.
              </p>
            )}
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Material e cor",
                      "Marca",
                      "Necessário",
                      "Disponível",
                      "Faltante",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.materials.rows.map((m, i) => (
                    <tr key={i}>
                      <td>
                        {m.material} · {m.color}
                      </td>
                      <td>{m.brand || "Qualquer"}</td>
                      <td>{mass(m.required)}</td>
                      <td>{mass(m.stock)}</td>
                      <td className={m.missing ? "loss" : ""}>
                        {mass(m.missing)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              As marcas exigidas têm prioridade. Para itens sem marca definida,
              o disponível é o saldo após essa alocação.
            </p>
          </>
        ) : (
          <p>
            {valid
              ? "Informe material, cor, peso e desperdício em todos os produtos."
              : "Corrija a quantidade do lote."}
          </p>
        )}
      </article>
      <h2>Resultados reais das vendas</h2>
      <p>
        Histórico dos produtos atuais. O lucro usa custos registrados na venda e
        a margem considera a receita líquida.
      </p>
      <div className="cards realized">
        <Metric label="Peças vendidas" value={r.quantity} />
        <Metric label="Margem realizada" value={percent(r.realizedMargin)} />
        <Metric label="Faturamento bruto realizado" value={money(r.gross)} />
        <Metric
          label="Lucro realizado"
          value={r.profit == null ? "—" : money(r.profit)}
          tone={sign(r.profit)}
        />
      </div>
      <article>
        {r.incomplete && (
          <p className="warning">
            Há vendas sem custo ou receita confiável. Rentabilidade
            indisponível.
          </p>
        )}
        <Details
          items={{
            "Mais vendido": units(r.ranking[0]),
            "Menos vendido entre os vendidos": units(r.ranking.at(-1)),
            "Mais lucrativo": r.best
              ? name(r.best) + " · " + cash(r.profits.get(r.best.id))
              : "—",
            "Nunca vendidos": r.never.map(name).join(", ") || "Nenhum",
            "Produtos disponíveis": r.inStock + " de " + r.products.length,
            ["Estoque disponível · " + r.units + " un."]: r.products.some(
              (p) => !p.Preço && p.Total > p.Reservado,
            )
              ? "—"
              : money(r.value),
          }}
        />
        {r.ranking.length > 0 && (
          <details>
            <summary>Mais vendidos</summary>
            {r.ranking.slice(0, 5).map((p) => (
              <div className="line" key={p.id}>
                <button onClick={() => product(p)}>{name(p)}</button>
                <b>{r.sold.get(p.id)} un.</b>
              </div>
            ))}
          </details>
        )}
      </article>
    </section>
  );
}
