import { useState } from "react";
import { flushSync } from "react-dom";
import { Search } from "lucide-react";
import { saveFile } from "../utils/files.ts";
import { label } from "../utils/labels.ts";
import { Empty } from "./Summary.tsx";
import { Button } from "./Forms.tsx";
function Pagination({ total, size, page, pages, setPage, setSize, name }) {
  return (
    <footer className="pagination">
      <span aria-live="polite">
        Exibindo {total ? page * size + 1 : 0}–
        {Math.min(total, (page + 1) * size)} de {total}{" "}
        {name?.toLowerCase() || "registros"}.
      </span>
      <label>
        Por página
        <select
          aria-label="Registros por página"
          value={size}
          onChange={(e) => {
            setPage(0);
            setSize(+e.target.value);
          }}
        >
          {[10, 25, 50, 100].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="row">
        <Button disabled={!page} onClick={() => setPage(page - 1)}>
          Anterior
        </Button>
        <span>
          Página {page + 1} de {pages}
        </span>
        <Button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
          Próxima
        </Button>
      </div>
    </footer>
  );
}
export function DataTable({
  rows = [],
  open,
  cols,
  name,
  fmt,
  refs,
  loading,
  error,
}: any) {
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState(""),
    [direction, setDirection] = useState(1),
    [page, setPage] = useState(0);
  const keys =
    cols ||
    Object.keys(rows[0] || {}).filter(
      (k) => !["Fotos", "Comprovantes", "Preços", "Observações"].includes(k),
    );
  const [size, setSize] = useState(10),
    [filter, setFilter] = useState(""),
    [printing, setPrinting] = useState(false),
    [failure, setFailure] = useState(""),
    [working, setWorking] = useState(false);
  const status = keys.find((k) => k === "Estado" || k === "Situação");
  const options: string[] = status
    ? Array.from(new Set<string>(rows.map((x) => x[status]).filter(Boolean)))
    : [];
  const active = options.includes(filter) ? filter : "";
  const list = rows.filter(
    (x: any) =>
      (!active || x[status] === active) &&
      (!query ||
        keys.some((k: string) =>
          fmt(k, x[k]).toLowerCase().includes(query.toLowerCase()),
        )),
  );
  if (sort)
    list.sort(
      (a: any, b: any) =>
        direction *
        (typeof a[sort] === "number" && !refs[sort]
          ? a[sort] - b[sort]
          : fmt(sort, a[sort]).localeCompare(fmt(sort, b[sort]), "pt-BR", {
              numeric: true,
            })),
    );
  const pages = Math.max(1, Math.ceil(list.length / size)),
    currentPage = Math.min(page, pages - 1);
  async function run(kind: string) {
    setFailure("");
    setWorking(true);
    try {
      if (kind === "PDF") {
        flushSync(() => setPrinting(true));
        window.print();
      } else await download(kind === "Excel");
    } catch {
      setFailure("Não foi possível exportar em " + kind + ". Tente novamente.");
    } finally {
      setPrinting(false);
      setWorking(false);
    }
  }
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
  if (loading)
    return (
      <article role="status" aria-busy="true">
        Carregando registros…
      </article>
    );
  if (error) return <article role="alert">{error}</article>;
  return (
    <article
      className={printing ? "dataTable printing" : "dataTable"}
      aria-busy={!!loading || working}
    >
      <div className="bar tools">
        <label className="search">
          <Search />
          <input
            aria-label="Pesquisar"
            placeholder="Pesquisar..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        {options.length > 0 && (
          <select
            aria-label={"Filtrar por " + status.toLowerCase()}
            value={active}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">Todos • {label(status)}</option>
            {options.map((o) => (
              <option key={o} value={o}>
                {label(status)} • {o}
              </option>
            ))}
          </select>
        )}
        <span>{list.length} registros</span>
        {name &&
          !!list.length &&
          ["CSV", "Excel", "PDF"].map((k) => (
            <Button key={k} disabled={working} onClick={() => run(k)}>
              {k}
            </Button>
          ))}
      </div>
      {failure && <p role="alert">{failure}</p>}
      {name && !!list.length && (
        <small>
          Exportação de todos os registros filtrados, em todas as páginas.
        </small>
      )}
      {!list.length ? (
        <Empty
          text={
            query || active
              ? "Nenhum resultado"
              : "Nenhum registro em " + (name || "exibição")
          }
        />
      ) : (
        <div
          className="scroll"
          key={[query, active, currentPage, size].join("|")}
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {keys.map((k: string) => (
                  <th
                    key={k}
                    aria-sort={
                      sort === k
                        ? direction > 0
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <Button
                      onClick={(e) => {
                        e.currentTarget.closest(".scroll").scrollTop = 0;
                        setPage(0);
                        setSort(k);
                        setDirection(sort === k ? -direction : 1);
                      }}
                    >
                      {label(k)} {sort === k ? (direction > 0 ? "↑" : "↓") : ""}
                    </Button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(printing
                ? list
                : list.slice(currentPage * size, (currentPage + 1) * size)
              ).map((x: any, i: number) => (
                <tr key={x.id ?? i} onClick={() => open?.(x)}>
                  {keys.map((k: string, j: number) => (
                    <td key={k}>
                      {!j && x.Fotos?.[0] && <img src={x.Fotos[0]} alt="" />}
                      {!j && open ? (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            open(x);
                          }}
                        >
                          {fmt(k, x[k])}
                        </Button>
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
      <Pagination
        total={list.length}
        page={currentPage}
        pages={pages}
        size={size}
        setSize={setSize}
        setPage={setPage}
        name={name}
      />
    </article>
  );
}
