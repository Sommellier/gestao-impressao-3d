import { currentMargin, percent } from "../../domain/product-pricing.ts";
import { Field } from "../../components/Forms.tsx";
import { CollectionMetrics } from "./CollectionMetrics.tsx";
import { useState } from "react";
import {
  FolderOpen,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Pencil,
  X,
  Package,
} from "lucide-react";
import { available } from "../../domain/model.ts";
import { collectionSummary, money } from "../../domain/reports.ts";

type Collection = {
  id: number;
  Nome: string;
  Descrição: string;
  Capa: string[];
  Produtos: number[];
  Estado: string;
  Criação: string;
  Atualização: string;
};
type Product = {
  id: number;
  Nome: string;
  SKU: string;
  Categoria: string;
  Fotos: string[];
  Preço: number;
  Custo: number;
};
const formatDate = (s: string) => new Date(s).toLocaleString("pt-BR");
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function Picker({
  products,
  x,
  set,
}: {
  products: Product[];
  x: Collection;
  set: (c: Collection) => void;
}) {
  const [q, Q] = useState(""),
    [category, C] = useState("");
  const ids = x.Produtos;
  const selected = new Set(ids);
  const index = new Map(products.map((p) => [p.id, p]));
  const filtered = products.filter(
    (p) =>
      (!category || p.Categoria === category) &&
      normalize(p.Nome + " " + p.SKU).includes(normalize(q.trim())),
  );
  function update(order: number[]) {
    set({ ...x, Produtos: order });
  }
  function toggle(id: number) {
    update(selected.has(id) ? ids.filter((i) => i !== id) : [...ids, id]);
  }
  function move(i: number, delta: number) {
    let order = [...ids];
    order.splice(i + delta, 0, ...order.splice(i, 1));
    update(order);
  }
  return (
    <section className="picker">
      {x.Capa.length > 0 && (
        <button type="button" onClick={() => set({ ...x, Capa: [] })}>
          Remover capa
        </button>
      )}
      <h2>Produtos da coleção ({ids.length})</h2>
      <div className="grid">
        <Field>
          Nome ou SKU
          <input type="search" value={q} onChange={(e) => Q(e.target.value)} />
        </Field>
        <Field>
          Filtrar categoria
          <select value={category} onChange={(e) => C(e.target.value)}>
            <option value="">Todas</option>
            {[...new Set(products.map((p) => p.Categoria))].sort().map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="choices">
        {filtered.map((p) => (
          <Field key={p.id}>
            <input
              type="checkbox"
              checked={selected.has(p.id)}
              onChange={() => toggle(p.id)}
            />
            {p.Nome} · {p.SKU}
          </Field>
        ))}
        {!filtered.length && (
          <p>
            {products.length
              ? "Nenhum produto encontrado."
              : "Cadastre os produtos em Produtos para selecioná-los aqui."}
          </p>
        )}
      </div>
      {ids.length > 0 && <h3>Ordem de exibição</h3>}
      {ids.map((id, i) => {
        const p = index.get(id)!;
        return (
          <div className="line" key={id}>
            <span>
              {i + 1}. {p.Nome} · {p.SKU}
            </span>
            <button
              type="button"
              aria-label={"Subir " + p.SKU}
              disabled={!i}
              onClick={() => move(i, -1)}
            >
              <ArrowUp />
            </button>
            <button
              type="button"
              aria-label={"Descer " + p.SKU}
              disabled={i === ids.length - 1}
              onClick={() => move(i, 1)}
            >
              <ArrowDown />
            </button>
            <button
              type="button"
              aria-label={"Remover " + p.SKU}
              onClick={() => toggle(id)}
            >
              <X />
            </button>
          </div>
        );
      })}
    </section>
  );
}
function Cover({ c }: { c: Collection }) {
  return (
    <div className="cover">
      {c.Capa[0] ? (
        <img alt={"Capa de " + c.Nome} src={c.Capa[0]} />
      ) : (
        <FolderOpen />
      )}
    </div>
  );
}
export function Collections({ data, lines, current, edit, product }: any) {
  const [status, S] = useState("");
  const list: Collection[] = data.Coleções.filter(
    (c) => !status || c.Estado === status,
  );
  const c: Collection = current;
  if (!c)
    return (
      <>
        <div className="bar collectionFilter">
          <span>{list.length} coleções</span>
          <select
            aria-label="Status das coleções"
            value={status}
            onChange={(e) => S(e.target.value)}
          >
            <option value="">Todos os status</option>
            {["Ativa", "Inativa", "Arquivada"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="gallery">
          {list.map((item) => (
            <article key={item.id}>
              <a href={"#colecoes/" + item.id}>
                <Cover c={item} />
                <h2>{item.Nome}</h2>
              </a>
              <div className="bar">
                <span>
                  {item.Produtos.length}{" "}
                  {item.Produtos.length === 1 ? "produto" : "produtos"}
                </span>
                <mark>{item.Estado}</mark>
                {edit && (
                  <button
                    aria-label={"Editar " + item.Nome}
                    onClick={() => edit(item)}
                  >
                    <Pencil />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        {!list.length && (
          <article className="empty">
            <FolderOpen />
            Nenhuma coleção encontrada
          </article>
        )}
      </>
    );
  const r = collectionSummary(c.Produtos, data.Produtos, lines);
  return (
    <>
      <div className="bar collectionFilter">
        <a href="#colecoes">
          <ArrowLeft size={17} /> Todas as coleções
        </a>
        {edit && (
          <button onClick={() => edit(c)}>
            <Pencil />
            Editar coleção
          </button>
        )}
      </div>
      <article className="collectionHero">
        <Cover c={c} />
        <div>
          <mark>{c.Estado}</mark>
          <p>{c.Descrição}</p>
          <small>Criação • {formatDate(c.Criação)}</small>
          <small>Atualização • {formatDate(c.Atualização)}</small>
        </div>
      </article>
      <CollectionMetrics key={c.id} data={data} r={r} product={product} />
      <h2>Produtos ({r.products.length})</h2>
      <div className="gallery">
        {r.products.map((p: Product) => (
          <button key={p.id} className="productCard" onClick={() => product(p)}>
            <div className="cover">
              {p.Fotos[0] ? <img src={p.Fotos[0]} alt="" /> : <Package />}
            </div>
            <b>
              {p.Nome} · {p.SKU}
            </b>
            <span>
              Venda {p.Preço ? money(p.Preço) : "—"} · Custo{" "}
              {p.Custo != null ? money(p.Custo) : "—"}
            </span>
            <span>
              Margem {percent(currentMargin(data, p))} · Disponível{" "}
              {available(p)} un.
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
