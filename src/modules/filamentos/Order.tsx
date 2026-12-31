import { Field } from "../../components/Forms.tsx";
import { available, finished, sum } from "../../domain/model.ts";
import {
  gram,
  cost,
  options,
  pending,
  total,
  compatible,
} from "../../domain/filaments.ts";
import { money } from "../../domain/reports.ts";
import { grams } from "./Composition.tsx";
export function prepare(d: any, p: any, count: number) {
  const rows: any[] = [];
  for (const l of p?.Composição || []) {
    const reels = options(d.Filamentos, l);
    const qty = gram((l.Peso + l.Perda) * count);
    const r =
      reels.find(
        (s) =>
          available(s) -
            sum(
              rows.filter((m) => m.Carretel === s.id),
              "Previsto",
            ) >=
          qty,
      ) || reels[0];
    rows.push({
      Carretel: r?.id || "",
      Previsto: qty,
      PerdaPrevista: gram(l.Perda * count),
      Consumo: 0,
      Desperdício: 0,
      source: l,
    });
  }
  return rows;
}
export function transition(x: any, Estado: string) {
  const end = finished.includes(Estado);
  return {
    ...x,
    Estado,
    Aprovadas: Estado === "Concluída" ? x.Quantidade : 0,
    Defeituosas: Estado === "Falhou" ? x.Quantidade : 0,
    Materiais: x.Materiais.map((m) => {
      const source = x.original?.find((a) => a.Carretel == m.Carretel);
      const actual = end && Estado !== "Cancelada" && Estado !== "Falhou";
      return {
        ...m,
        Consumo: actual
          ? gram(m.Previsto - (m.PerdaPrevista || 0))
          : source?.Consumo || 0,
        Desperdício: actual ? m.PerdaPrevista || 0 : source?.Desperdício || 0,
        inclusive: false,
      };
    }),
  };
}
export function Order({ d, x, set }) {
  const p = d.Produtos.find((a) => a.id == x.Produto);
  const end = finished.includes(x.Estado);
  const rows = x.Materiais;
  const previous = d.Produção.find((o) => o.id === x.id);
  const update = (Materiais) => set({ ...x, Materiais });
  const qty = (m) => (end ? total(m) : +m.Previsto);
  const waste = (m) => (end ? +m.Desperdício : +m.PerdaPrevista || 0);
  const price = (m) => {
    if (finished.includes(previous?.Estado) && m.Custo != null) return m.Custo;
    const r = d.Filamentos.find((a) => a.id == m.Carretel);
    return r ? cost(r, qty(m)) : 0;
  };
  const enough = rows.length > 0 && rows.every((m) => m.Carretel);
  const amount = gram(sum(rows, qty)),
    loss = gram(sum(rows, waste));
  let valid = enough;
  return (
    <section>
      {p && (
        <div className="filamentLine bar">
          {p.Fotos?.[0] && <img alt={p.Nome} src={p.Fotos[0]} />}
          <strong>
            {p.Nome} · {x.Quantidade} un.
          </strong>
          <span>{d.Impressoras.find((a) => a.id == x.Impressora)?.Modelo}</span>
        </div>
      )}
      <h3>
        {finished.includes(previous?.Estado)
          ? "Consumo registrado"
          : end
            ? "Confirmar materiais utilizados"
            : "Previsão por carretel"}
      </h3>
      <p>
        {finished.includes(previous?.Estado)
          ? "Histórico da ordem. Ajustes devem ser feitos pelo menu Estoque."
          : end
            ? "Informe o consumo real do lote inteiro. Para cancelar sem uso, mantenha os valores em zero."
            : "A previsão reserva material. A baixa só acontece ao encerrar a ordem."}
      </p>
      {!rows.length && (
        <p role="alert">
          Confirme a composição do produto ou adicione um carretel.
        </p>
      )}
      {rows.map((m, i) => {
        const change = (patch) =>
          update(rows.map((v, j) => (i === j ? { ...v, ...patch } : v)));
        const r = d.Filamentos.find((a) => a.id == m.Carretel);
        const prev = previous?.Materiais.find((a) => a.Carretel == m.Carretel);
        const free = r
          ? gram(
              available(r) +
                (prev && !finished.includes(previous.Estado)
                  ? pending(prev)
                  : 0),
            )
          : 0;
        const after = finished.includes(previous?.Estado)
          ? free
          : gram(
              free -
                sum(
                  rows.filter((a) => a.Carretel == m.Carretel),
                  qty,
                ) +
                (prev ? total(prev) : 0),
            );
        const value = m.inclusive ? qty(m) : gram(qty(m) - waste(m));
        if (after < 0 || value < 0 || qty(m) < waste(m)) valid = false;
        return (
          <div className="filamentLine" key={i}>
            <div className="bar">
              <strong>
                {r
                  ? r.Material + " · " + r.Cor + " · " + r.Marca
                  : (m.source?.Material || "Selecione") +
                    " " +
                    (m.source?.Cor || "")}
              </strong>
              {!end && (
                <button
                  type="button"
                  onClick={() => update(rows.filter((_, j) => i !== j))}
                >
                  Remover
                </button>
              )}
            </div>
            <div className="grid">
              <Field>
                Carretel
                <select
                  required
                  value={m.Carretel}
                  onChange={(e) => change({ Carretel: +e.target.value })}
                >
                  <option value="">Selecione</option>
                  {d.Filamentos.filter(
                    (a) =>
                      (!a.Inativo &&
                        !m.source &&
                        !m.Material &&
                        (!p?.Composição?.length ||
                          p.Composição.some((l) => compatible(a, l)))) ||
                      compatible(a, m.source || m) ||
                      a.id == m.Carretel,
                  ).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.Código} · {a.Material} {a.Cor} · {a.Marca} ·{" "}
                      {available(a)} g livres
                    </option>
                  ))}
                </select>
              </Field>
              <Field>
                {m.inclusive ? "Total do fatiador (g)" : "Peso das peças (g)"}
                <input
                  {...grams}
                  value={value}
                  onChange={(e) => {
                    const w = +e.target.value;
                    change(
                      end
                        ? { Consumo: gram(w - (m.inclusive ? waste(m) : 0)) }
                        : { Previsto: gram(w + (m.inclusive ? 0 : waste(m))) },
                    );
                  }}
                />
              </Field>
              <Field>
                Desperdício (g)
                <input
                  {...grams}
                  value={waste(m)}
                  onChange={(e) => {
                    const w = +e.target.value;
                    change(
                      end
                        ? {
                            Desperdício: w,
                            Consumo: m.inclusive ? gram(value - w) : m.Consumo,
                          }
                        : {
                            PerdaPrevista: w,
                            Previsto: m.inclusive ? value : gram(value + w),
                          },
                    );
                  }}
                />
              </Field>
            </div>
            <Field>
              <input
                type="checkbox"
                checked={!!m.inclusive}
                onChange={(e) => change({ inclusive: e.target.checked })}
              />{" "}
              Total do fatiador já inclui desperdício
            </Field>
            {r && (
              <>
                <p>
                  Estoque atual {r.Restante} g · Disponível {free} g · Consumo{" "}
                  {qty(m)} g · {money(price(m))}
                </p>
                {!finished.includes(previous?.Estado) && (
                  <b>Saldo previsto {after} g</b>
                )}
                {after < 0 && (
                  <p role="alert">Faltam {gram(-after)} g neste carretel.</p>
                )}
                {end && (
                  <p>
                    Previsão {m.Previsto} g · Diferença{" "}
                    {gram(qty(m) - m.Previsto)} g
                  </p>
                )}
              </>
            )}
            {waste(m) > qty(m) && <p role="alert">Perda maior que o total.</p>}
          </div>
        );
      })}
      {!finished.includes(previous?.Estado) && (
        <button
          type="button"
          onClick={() =>
            update([
              ...rows,
              {
                Carretel: "",
                Previsto: 0,
                PerdaPrevista: 0,
                Consumo: 0,
                Desperdício: 0,
              },
            ])
          }
        >
          Adicionar carretel
        </button>
      )}
      <p>
        <b>
          Desperdício total {loss} g · Consumo total {amount} g ·{" "}
          {enough ? money(sum(rows, price)) : "Selecione os carretéis"}
        </b>
      </p>
      {valid && amount > 0 && !finished.includes(previous?.Estado) && (
        <p>Material suficiente para produção</p>
      )}
      {end && !finished.includes(previous?.Estado) && (
        <p>
          Entrada de {x.Aprovadas} peça(s) no estoque. Confirme antes de salvar.
          O encerramento é definitivo.
        </p>
      )}
    </section>
  );
}
