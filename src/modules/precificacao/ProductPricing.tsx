import { useState } from "react";
import { Field, Button } from "../../components/Forms.tsx";
import { money, currencySymbol } from "../../domain/reports.ts";
import {
  earnings,
  percent,
  policy,
  resolvePricing,
  impact,
} from "../../domain/product-pricing.ts";
import { equivalent } from "../../domain/catalog.ts";

const numeric = { type: "number", required: true, min: 0, step: 0.01 };
function Metric({ name, value, tone = "" }) {
  return (
    <div className={tone}>
      <small>{name}</small>
      <b>{value}</b>
    </div>
  );
}
function Results({ q, registered }) {
  const { out, params } = q;
  const [trial, change] = useState("");
  const simulated =
    trial !== ""
      ? earnings(
          q.cost,
          +trial,
          +params.taxa,
          +params.imposto,
          +params.desconto,
        )
      : null;
  const gap =
    registered != null
      ? Math.round((q.calculated - registered) * 100) / 100
      : 0;
  return (
    <>
      <div className="costMetrics">
        <Metric name="Custo total calculado" value={money(q.calculated)} />
        <Metric name="Ponto de equilíbrio" value={money(q.minimum)} />
        <Metric name="Preço sugerido" value={money(q.suggested)} />
        <Metric
          name="Lucro por unidade"
          value={money(q.profit)}
          tone={q.profit < 0 ? "loss" : "gain"}
        />
        <Metric
          name="Margem real"
          value={percent(q.margin)}
          tone={q.profit < 0 ? "loss" : "gain"}
        />
        <Metric name="Markup" value={percent(q.markup)} />
      </div>
      {gap !== 0 && (
        <p className="priceNotice">
          Custo registrado {money(registered)} · Diferença {money(gap)}
        </p>
      )}
      {q.s.manual && q.cost !== q.calculated && (
        <p className="priceNotice">
          O lucro usa o custo manual.
          {q.cost !== registered && (
            <> Diferença para o cálculo {money(q.calculated - q.cost)}.</>
          )}
        </p>
      )}
      {q.price < q.calculated && (
        <p className="priceNotice">Preço abaixo do custo calculado.</p>
      )}
      {q.profit < 0 && (
        <p role="alert">
          Prejuízo por unidade de {money(-q.profit)}.{" "}
          {q.margin != null ? "Margem negativa." : ""}
        </p>
      )}
      {q.price < q.suggested && (
        <p className="priceNotice">Preço abaixo da margem desejada.</p>
      )}
      <details>
        <summary>Detalhamento de custos e taxas</summary>
        <div className="costMetrics">
          {Object.entries({
            "Filamentos com perda": out.material,
            "Perda já incluída": q.waste,
            Energia: out.energia,
            "Desgaste e manutenção": out.indiretos,
            Embalagem: +params.embalagem,
            Acessórios: +params.acessorios,
            Licenciamento: +params.licenca,
            "Mão de obra": out.trabalho,
            Pintura: out.tinta,
            Falhas: out.falhas,
            ["Marketplace (" + percent(+params.taxa) + ")"]: q.fees,
            Impostos: q.tax,
            Desconto: (q.price * params.desconto) / 100,
          }).map(([name, v]) => (
            <Metric key={name} name={name} value={money(v)} />
          ))}
        </div>
      </details>
      <details>
        <summary>Simular outro preço sem salvar</summary>
        <Field>
          Preço de teste ({currencySymbol()})
          <input
            type="number"
            min={0}
            step="0.01"
            value={trial}
            onChange={(e) => change(e.target.value)}
          />
        </Field>
        {simulated && (
          <p aria-live="polite">
            Lucro {money(simulated.profit)} · Margem {percent(simulated.margin)}
          </p>
        )}
      </details>
    </>
  );
}
export function ProductPricing({ d, x, set }) {
  const s = policy(d, x);
  const { quote: q, error } = resolvePricing(d, x);
  const old = d.Produtos.find((a) => a.id === x.id);
  const [notice, notify] = useState(null);
  const message = notice?.product === x ? notice.text : "";
  const configure = (patch, fields = {}) =>
    set({ ...x, ...fields, Precificação: { ...s, ...patch } });
  const auto = s.modo === "Automático";
  const cost = s.manual ? x.Custo : (q?.calculated ?? "");
  const price = s.seguir ? (q?.suggested ?? "") : x.Preço;
  return (
    <div className="productPricing">
      <div className="grid">
        <Field>
          Modo de precificação
          <select
            required
            value={s.modo}
            onChange={(e) =>
              configure(
                { modo: e.target.value, manual: false, seguir: false },
                { Preço: price },
              )
            }
          >
            <option>Automático</option>
            <option>Manual</option>
          </select>
        </Field>
        <Field>
          Margem desejada (%)
          <input
            {...numeric}
            max={99.99}
            value={s.margem}
            onChange={(e) => configure({ margem: e.target.value })}
          />
        </Field>
        <Field>
          Mínimo
          <input
            {...numeric}
            step={1}
            value={x.Mínimo}
            onChange={(e) => set({ ...x, Mínimo: e.target.value })}
          />
        </Field>
        <Field>
          Preço ({currencySymbol()})
          <input
            {...numeric}
            readOnly={s.seguir}
            value={price}
            onChange={(e) => set({ ...x, Preço: e.target.value })}
          />
        </Field>
        <Field>
          Custo ({currencySymbol()})
          <input
            {...numeric}
            readOnly={!s.manual}
            value={cost}
            onChange={(e) => set({ ...x, Custo: e.target.value })}
          />
        </Field>
        <Field>
          {auto ? "Preço de venda" : "Custo de produção"}
          <select
            value={auto ? +s.seguir : +s.manual}
            onChange={(e) =>
              auto
                ? configure(
                    { seguir: e.target.value === "1" },
                    { Preço: price },
                  )
                : configure({ manual: e.target.value === "1" }, { Custo: cost })
            }
          >
            <option value="0">{auto ? "Ajustável" : "Automático"}</option>
            <option value="1">
              {auto ? "Seguir sugestão" : "Ajustar manualmente"}
            </option>
          </select>
        </Field>
        <Field>
          Impressora de referência
          <select
            value={s.impressora}
            onChange={(e) => configure({ impressora: e.target.value })}
          >
            <option value="">Regras de precificação</option>
            {d.Impressoras.map((a) => (
              <option key={a.id} value={a.id}>
                {a.Modelo}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          Taxa de marketplace
          <select
            value={s.canal}
            onChange={(e) => configure({ canal: e.target.value })}
          >
            <option value="">Taxa das regras</option>
            {d.Canais.map((a) => (
              <option key={a.id} value={a.id}>
                {a.Nome} · {percent(a.Percentual)}
              </option>
            ))}
          </select>
        </Field>
        {x.Licença && (
          <Field>
            Peças por licença
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Usar custo das regras"
              value={s.unidades}
              onChange={(e) => configure({ unidades: e.target.value })}
            />
          </Field>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!x.Composição?.length && !s.manual && (
        <p className="priceNotice">
          Adicione a composição de filamentos ou escolha um custo manual.
        </p>
      )}
      {old && q && q.price !== old.Preço && (
        <p className="priceNotice">
          Preço registrado {money(old.Preço)} · Ao salvar {money(q.price)}
        </p>
      )}
      {x.RevisarPreço && (
        <p className="priceNotice">
          Preço desatualizado. Confira os valores antes de salvar.
        </p>
      )}
      {q && <Results q={q} registered={old?.Custo} />}
      <div className="row">
        <Button
          disabled={!q || !s.manual}
          onClick={() => set({ ...x, Custo: q.calculated })}
        >
          Aplicar custo calculado
        </Button>
        <Button
          disabled={!q || s.seguir}
          onClick={() => set({ ...x, Preço: q.suggested })}
        >
          Aplicar preço sugerido
        </Button>
        <Button
          onClick={() => {
            const result = resolvePricing(d, x);
            const product = { ...x };
            notify({
              product,
              text:
                result.error ||
                "Cálculo atualizado · " + money(result.quote.calculated),
            });
            set(product);
          }}
        >
          Recalcular precificação
        </Button>
        <Button
          onClick={() =>
            configure(
              { modo: "Automático", manual: false, seguir: false },
              { Preço: price },
            )
          }
        >
          Restaurar cálculo automático
        </Button>
      </div>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
export function Impact({ d, x, set }) {
  const original = d.Filamentos.find((r) => r.id === x.id);
  const match = original ?? d.Filamentos.find((r) => equivalent(r, x));
  if (
    !match?.Filamento ||
    !+x.Original ||
    x.Valor === "" ||
    original?.Valor === +x.Valor
  )
    return null;
  const reels = original
    ? d.Filamentos.map((r) => (r === original ? { ...r, Valor: +x.Valor } : r))
    : [
        ...d.Filamentos,
        {
          ...x,
          Filamento: match.Filamento,
          Restante: +x.Restante * (+x.Unidades || 1),
        },
      ];
  const rows = impact({ ...d, Filamentos: reels }, match.Filamento);
  if (!rows.length) return null;
  const all = rows
    .filter((r) => r.quote && !r.quote.s.manual)
    .map((r) => r.product.id);
  const { ids = all, precos = true } = x.Atualizar ?? {};
  const update = (ids, precos) => set({ ...x, Atualizar: { ids, precos } });
  return (
    <section className="priceImpact">
      <h3>Impacto nos produtos ({rows.length})</h3>
      <p>
        Ao salvar, apenas os produtos selecionados serão recalculados. Ajustes
        manuais serão preservados.
      </p>
      <div className="row">
        <Button onClick={() => update(all, precos)}>Selecionar todos</Button>
        <Button onClick={() => update([], precos)}>Desmarcar todos</Button>
        <Field>
          Preços de venda
          <select
            value={String(precos)}
            onChange={(e) => update(ids, e.target.value === "true")}
          >
            <option value="true">Respeitar o modo de cada produto</option>
            <option value="false">Manter preços atuais</option>
          </select>
        </Field>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Produto",
                "Custo atual",
                "Calculado",
                "Preço atual",
                "Novo preço",
                "Lucro previsto",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product: p, quote: q, error }) => {
              const active = ids.includes(p.id) && !q?.s.manual;
              const price = active && precos && q ? q.price : p.Preço;
              const cost = active && q ? q.cost : p.Custo;
              return (
                <tr key={p.id}>
                  <td>
                    <label>
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={!q || q.s.manual}
                        onChange={(e) =>
                          update(
                            e.target.checked
                              ? [...ids, p.id]
                              : ids.filter((i) => i !== p.id),
                            precos,
                          )
                        }
                      />
                      {p.Nome} · {p.SKU} {q?.s.manual && " (manual)"}
                    </label>
                  </td>
                  <td>{money(p.Custo)}</td>
                  <td>{q ? money(q.calculated) : error}</td>
                  <td>{money(p.Preço)}</td>
                  <td>{money(price)}</td>
                  <td>
                    {q
                      ? money(
                          earnings(
                            cost,
                            price,
                            +q.params.taxa,
                            +q.params.imposto,
                            +q.params.desconto,
                          ).profit,
                        )
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
