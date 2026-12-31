import { useState } from "react";
import { Trash2, ChevronDown } from "lucide-react";
import { Button, Field } from "../../components/Forms.tsx";
import { catalog, description, lineCost } from "../../domain/catalog.ts";
import { gram, legacy, norm } from "../../domain/filaments.ts";
import { sum } from "../../domain/model.ts";
import { money } from "../../domain/reports.ts";
import { Spool } from "./Spools.tsx";

export const grams = { type: "number", min: 0, step: 0.001, required: true };
const empty = () => ({ Filamento: "", Peso: "", Perda: 0 });
const format = (v: number) => gram(v).toLocaleString("pt-BR") + " g";
function Choice({ type }) {
  return (
    <>
      <Spool r={type} compact />
      <span>
        <b>
          {[
            type.Material,
            type.Marca,
            type.Cor,
            type.Efeito !== "Sólido" && type.Efeito,
          ]
            .filter(Boolean)
            .join(" · ")}
        </b>
        <small>
          {format(type.saldo)} disponíveis · {money(type.kg)}/kg
        </small>
      </span>
    </>
  );
}
function Picker({ types, selected, select, create }) {
  const [open, toggle] = useState(false),
    [q, search] = useState("");
  const results = types.filter(
    (t) =>
      !t.Inativo &&
      norm(q)
        .split(/\s+/)
        .every((term) =>
          norm([t.Material, t.Marca, t.Cor, t.Efeito].join(" ")).includes(term),
        ),
  );
  return (
    <>
      <div className="pickRow">
        <div>
          {selected ? (
            <>
              <span className="pickLabel">
                Filamento cadastrado
                <span className="requiredMark" />
              </span>
              <Button
                className="pickChoice"
                aria-label="Alterar filamento"
                aria-expanded={open}
                onClick={() => toggle(!open)}
              >
                <Choice type={selected} />
                <ChevronDown />
              </Button>
            </>
          ) : (
            <Field>
              Filamento cadastrado
              <input
                required
                value={q}
                title="Selecione um filamento da lista."
                ref={(input) => {
                  input?.setCustomValidity(
                    q ? "Selecione um filamento da lista." : "",
                  );
                }}
                onChange={(e) => {
                  search(e.target.value);
                  toggle(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    toggle(false);
                  }
                }}
                placeholder="Pesquisar material, marca ou cor"
                aria-expanded={open}
                onFocus={() => toggle(true)}
                onClick={() => toggle(true)}
              />
            </Field>
          )}
        </div>
        <Button onClick={create}>Cadastrar novo filamento</Button>
      </div>
      {open && (
        <div className="pickList">
          {selected && (
            <input
              autoFocus
              aria-label="Pesquisar filamento"
              placeholder="Material, marca ou cor"
              value={q}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
                if (e.key === "Escape") {
                  e.stopPropagation();
                  toggle(false);
                }
              }}
            />
          )}
          {results.map((t) => (
            <Button
              className="pickChoice"
              key={t.Filamento}
              onClick={() => {
                select(t);
                toggle(false);
                search("");
              }}
            >
              <Choice type={t} />
            </Button>
          ))}
          {!results.length && <small>Nenhum filamento ativo encontrado.</small>}
        </div>
      )}
    </>
  );
}
export function Composition({ d, x, set, create }) {
  const rows = x.Composição ?? (x.Revisar ? [legacy(x)] : []);
  const types = catalog(d.Filamentos);
  const update = (parts) => set({ ...x, Composição: parts });
  const add = () => update([...rows, empty()]);
  const parts = rows.map((l) => {
    const type = types.find((t) => t.Filamento === l.Filamento);
    const total = gram(+l.Peso + +l.Perda);
    return { l, type, total, cost: type ? lineCost(type, l) : null };
  });
  const weight = gram(sum(rows, (l) => +l.Peso)),
    loss = gram(sum(rows, (l) => +l.Perda));
  return (
    <section className="composition">
      <div className="bar">
        <h3>Composição de filamentos</h3>
        <Button onClick={add}>Adicionar filamento</Button>
      </div>
      {!rows.length && (
        <Button onClick={() => create(x, -1)}>Cadastrar novo filamento</Button>
      )}
      {parts.map(({ l, type, total, cost }, i) => {
        const change = (patch) =>
          update(rows.map((r, j) => (i === j ? { ...r, ...patch } : r)));
        return (
          <div className="filamentLine" key={i + "-" + (l.Filamento || "")}>
            <div className="bar">
              <b>Filamento {i + 1}</b>
              <Button
                aria-label="Remover filamento"
                onClick={() => update(rows.filter((_, j) => i !== j))}
              >
                <Trash2 />
              </Button>
            </div>
            {!type && l.Material && (
              <small role="alert">
                Confirme o cadastro anterior • {l.Material} {l.Marca} {l.Cor}
              </small>
            )}
            <Picker
              types={types}
              selected={type}
              select={(t) => change(description(t))}
              create={() => create({ ...x, Composição: rows }, i)}
            />
            {type &&
              (type.Inativo ||
                type.saldo <
                  sum(
                    parts.filter((p) => p.type === type),
                    "total",
                  ) ||
                !type.saldo) && (
                <small role="alert">
                  {type.Inativo
                    ? "Filamento inativo"
                    : !type.saldo
                      ? "Sem estoque"
                      : "Saldo insuficiente"}{" "}
                  · confira antes de produzir.
                </small>
              )}
            <div className="partWeights">
              <Field>
                Peso (g)
                <input
                  {...grams}
                  min={0.001}
                  value={l.Peso}
                  onChange={(e) =>
                    change({
                      Peso: e.target.value,
                      ...(l.percent != null
                        ? { Perda: gram((+e.target.value * l.percent) / 100) }
                        : {}),
                    })
                  }
                />
              </Field>
              <Field>
                Perda (g)
                <input
                  {...grams}
                  required={false}
                  value={l.Perda}
                  onChange={(e) =>
                    change({ Perda: e.target.value, percent: null })
                  }
                />
              </Field>
              <Field>
                Perda (%)
                <input
                  {...grams}
                  required={false}
                  disabled={!+l.Peso}
                  value={
                    l.percent ?? (+l.Peso ? gram((100 * l.Perda) / l.Peso) : 0)
                  }
                  onChange={(e) =>
                    change({
                      percent: e.target.value,
                      Perda: gram((+e.target.value * l.Peso) / 100),
                    })
                  }
                />
              </Field>
              <span>
                Consumo total<b>{format(total)}</b>
              </span>
              <span>
                Custo estimado<b>{cost == null ? "—" : money(cost)}</b>
              </span>
            </div>
          </div>
        );
      })}
      {!!rows.length && (
        <div className="partWeights totals">
          <span>
            Peças<b>{format(weight)}</b>
          </span>
          <span>
            Desperdício<b>{format(loss)}</b>
          </span>
          <span>
            Consumo total<b>{format(weight + loss)}</b>
          </span>
          <span>
            Custo total
            <b>
              {parts.some((p) => p.cost == null)
                ? "—"
                : money(sum(parts, "cost"))}
            </b>
          </span>
        </div>
      )}
    </section>
  );
}
