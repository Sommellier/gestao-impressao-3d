import { refresh, savePricing } from "./product-pricing.ts";
import { catalog, registerReel } from "./catalog.ts";
import {
  schemas,
  details,
  finished,
  ensure,
  sum,
  cents,
  available,
  today,
} from "./model.ts";
import {
  calculate,
  defaults,
  formulas,
} from "../modules/precificacao/price.ts";
import {
  plan,
  composition,
  types,
  norm,
  effects,
  gram,
  pending,
} from "./filaments.ts";
export function apply(
  d: any,
  { kind: k, row: input, id, action }: any,
  user: string,
) {
  let seq = () => ++d.seq,
    find = (t: string, i: number) => d[t].find((a: any) => a.id === i);
  function clean(schema: any, data: any) {
    let r: any = {};
    for (let [key, type] of Object.entries<any>(schema)) {
      let v = data[key] ?? "";
      if (Array.isArray(type)) ensure(type.includes(v), key);
      else if (Object.hasOwn(details, type)) {
        ensure(
          Array.isArray(v) &&
            (type === "materials" || v.length <= 100) &&
            (type === "prices" || v.length > 0),
          key,
        );
        v = v.map((a: any) => clean(details[type], a));
      } else if (["n", "#", "$", "g"].includes(type)) {
        ensure(
          (typeof v === "number" || typeof v === "string") &&
            +v >= 0 &&
            +v <= 1e7 &&
            Number.isFinite(+v),
          key,
        );
        v = +v;
        ensure(v === +v.toFixed(type === "#" ? 0 : type === "$" ? 2 : 3), key);
      } else if (
        type === "item" ||
        (type.length > 1 && "!@".includes(type[0]))
      ) {
        if (v || type[0] !== "@") {
          v = +v;
          ensure(
            type === "item"
              ? find("Produtos", v) || find("Filamentos", v)
              : find(type.slice(1), v),
            key,
          );
        }
      } else if (type === "image") {
        ensure(
          Array.isArray(v) &&
            v.length <= 5 &&
            v.every(
              (s: any) =>
                typeof s === "string" &&
                s.startsWith("data:image/webp;base64,"),
            ),
        );
      } else {
        ensure(typeof v === "string" && v.length <= 2000, key);
        v = v.trim();
        if (
          type === "!" ||
          (type === "date" && ["Data", "Aquisição"].includes(key))
        )
          ensure(v, "Informe " + key);
        if (type === "date" && v)
          ensure(
            /^\d{4}-\d\d-\d\d$/.test(v) &&
              new Date(v).toISOString().startsWith(v),
            key,
          );
        if (type === "url" && v) ensure(/^https?:\/\//.test(v), key);
      }
      r[key] = v;
    }
    return r;
  }
  d.Tipos ??= [];
  let old = id ? find(k, id) : null;
  ensure(!id || old, "Registro ausente");
  let ref = id || seq(),
    audit = {
      id: seq(),
      Data: today(),
      Hora: new Date().toISOString(),
      Usuário: user,
      Módulo: k,
      Registro: ref,
      Ação: action || (id ? "Edição" : "Inclusão"),
    };
  d.Auditoria.unshift(audit);
  if (k === "Regras") {
    ensure(!id);
    let { p, f } = input;
    ensure(
      ["Sem pintura", "Pintura simples", "Pintura complexa"].includes(
        p.pintura,
      ),
    );
    for (let field of Object.keys(defaults))
      if (field !== "pintura")
        ensure(
          ["string", "number"].includes(typeof p[field]) &&
            (p[field] !== "" || ["minima", "premium"].includes(field)),
          "Parâmetro inválido",
        );
    calculate(p, f);
    d.Regras.unshift({
      id: ref,
      Data: today(),
      Usuário: user,
      p: Object.fromEntries(Object.keys(defaults).map((a) => [a, p[a]])),
      f: Object.fromEntries(Object.keys(formulas).map((a) => [a, f[a]])),
    });
    refresh(d);
    return;
  }
  if (action === "delete") {
    ensure(k !== "Filamentos", "Filamento com histórico. Inative o cadastro.");
    if (k === "Coleções") {
      ensure(old, "Coleção inexistente");
      d.Coleções = d.Coleções.filter((c) => c !== old);
      return;
    }
    ensure(
      old &&
        k === "Produtos" &&
        !d.Estoque.some((m: any) => m.Item === id) &&
        !d.Produção.some((m: any) => m.Produto === id) &&
        !d.Produtos.some((m: any) => m.Variação === id),
      "Produto com histórico. Use Arquivado.",
    );
    for (const c of d.Coleções ?? [])
      if (c.Produtos.includes(id)) {
        c.Produtos = c.Produtos.filter((i) => i !== id);
        c.Atualização = audit.Hora;
      }
    d.Produtos = d.Produtos.filter((x: any) => x !== old);
    return;
  }
  ensure(Object.hasOwn(schemas, k) && k !== "Usuários");
  let x = { ...clean(schemas[k], input), id: ref };
  if (k === "Coleções") {
    const ids = input.Produtos;
    ensure(
      Array.isArray(ids) && new Set(ids).size === ids.length,
      "Produtos repetidos na coleção",
    );
    const catalog = new Set(d.Produtos.map((p) => p.id));
    ensure(
      ids.every((i) => catalog.has(i)),
      "Produto inexistente",
    );
    ensure(x.Capa.length <= 1, "Selecione uma única capa");
    x.Produtos = [...ids];
    x.Criação = old?.Criação ?? audit.Hora;
    x.Atualização = audit.Hora;
  }
  const averageBefore =
    k === "Produção" || k === "Estoque" ? catalog(d.Filamentos) : [];
  function refreshWeightedCosts() {
    if (!averageBefore.length) return;
    const after = catalog(d.Filamentos);
    for (const t of averageBefore) {
      const updated = after.find((n) => n.Filamento === t.Filamento);
      if (updated && Math.abs(t.kg - updated.kg) > 1e-8)
        refresh(d, t.Filamento);
    }
  }
  function move(i: number, q: number, reason: string, reserve = 0) {
    let a = find("Filamentos", i),
      b = a || find("Produtos", i);
    ensure(b && Number.isFinite(q));
    if (a) {
      ensure(!reserve);
      a.Restante = +(a.Restante + q).toFixed(3);
      ensure(a.Restante <= a.Original, "Acima do peso original");
      if (q < 0) a.Situação = "Aberto";
    } else {
      ensure(
        Number.isInteger(q) && Number.isInteger(reserve),
        "Use unidades inteiras",
      );
      b.Total += q;
      b.Reservado += reserve;
      ensure(b.Reservado >= 0, "Reserva insuficiente");
    }
    ensure(available(b) >= 0, "Estoque insuficiente");
    d.Estoque.unshift({
      id: seq(),
      Data: today(),
      Item: i,
      Motivo: reason,
      Quantidade: q,
      Reserva: reserve,
      Disponível: available(b),
      Origem: k + " #" + ref,
      Usuário: user,
      Observações: x.Observações || "",
    });
  }
  for (let field of ["SKU", "Código", "Nome", "Tipo"]) {
    if (
      (field === "Nome" && k !== "Canais") ||
      (field === "Tipo" && k !== "Alertas")
    )
      continue;
    if (x[field])
      ensure(
        !d[k].some(
          (a: any) =>
            a.id !== id && a[field].toLowerCase() === x[field].toLowerCase(),
        ),
        field + " duplicado",
      );
  }
  if (k === "Produtos") {
    ensure(
      new Set(x.Preços.map((a) => a.Canal)).size === x.Preços.length,
      "Preço duplicado por canal",
    );
    ensure(
      !x.Variação || !d.Produtos.some((a) => a.Variação === id),
      "Produto base já tem variações",
    );
    ensure(x.Variação !== id || !id);
    ensure(
      !x.Variação || !find(k, x.Variação).Variação,
      "Escolha o produto base",
    );
    composition(x, input.Composição, clean, d.Filamentos, old);
    savePricing(d, x, input, old);
    x.Total = old?.Total || 0;
    x.Reservado = old?.Reservado || 0;
  }
  if (k === "Licenças")
    ensure(
      x.Autorização !== "Sim" ||
        !x.Tipo.toLowerCase().includes("exclusivamente pessoal"),
      "Licença pessoal não autoriza comércio",
    );
  if (k === "Tipos") {
    ensure(
      !types.some((t) => norm(t) === norm(x.Nome)) &&
        !d.Tipos.some((t) => t.id !== id && norm(t.Nome) === norm(x.Nome)),
      "Material já cadastrado",
    );
    if (old && old.Nome !== x.Nome)
      ensure(
        !d.Filamentos.some((r) => r.Material === old.Nome) &&
          !d.Produtos.some((p) =>
            p.Composição?.some((m) => m.Material === old.Nome),
          ),
        "Material em uso. Arquive em vez de renomear.",
      );
  }
  if (k === "Filamentos") {
    for (const c of [x.Hexadecimal, x.Secundária])
      ensure(!c || /^#[0-9a-f]{6}$/i.test(c), "Cor inválida • use #RRGGBB");
    ensure(!x.Efeito || effects.includes(x.Efeito), "Acabamento inválido");
    if (old?.Reservado)
      ensure(
        ["Material", "Marca", "Cor", "Código"].every((t) => old[t] === x[t]),
        "Carretel reservado",
      );
    const count = Number(input.Unidades ?? 1);
    ensure(
      Number.isInteger(count) &&
        count >= 1 &&
        count <= 100 &&
        (!id || count === 1),
      "Use de 1 a 100 carretéis",
    );
    if (count > 1) {
      for (let i = 1; i <= count; i++)
        apply(
          d,
          {
            kind: k,
            row: { ...input, Unidades: 1, Código: x.Código + "-" + i },
          },
          user,
        );
      return;
    }
    ensure(
      x.Original > 0 &&
        x.Restante <= x.Original &&
        (x.Situação === "Aberto" || x.Original === x.Restante),
      "Peso ou situação inválida",
    );
    ensure(
      input.Valor !== "" && input.Valor != null,
      "Informe o valor do carretel ou zero.",
    );
    registerReel(d, x, old, input);
    if (old)
      ensure(
        ["Original", "Restante"].every((t) => x[t] === old[t]),
        "Use Estoque para ajustes",
      );
    else {
      let q = x.Restante;
      x.Restante = 0;
      d[k].unshift(x);
      move(ref, q, "Aquisição");
      refresh(d, x.Filamento, input.Atualizar);
      return;
    }
  }
  if (k === "Estoque") {
    ensure(!id && x.Quantidade > 0);
    if (x.Motivo.startsWith("Ajuste"))
      ensure(x.Observações, "Justifique o ajuste");
    let r = ["Reserva", "Liberação"].includes(x.Motivo);
    ensure(!r || find("Produtos", x.Item));
    let q =
      x.Quantidade *
      (["Entrada", "Reserva", "Devolução", "Ajuste positivo"].includes(x.Motivo)
        ? 1
        : -1);
    move(x.Item, r ? 0 : q, x.Motivo, r ? q : 0);
    refreshWeightedCosts();
    return;
  }
  if (k === "Produção") {
    ensure(
      !finished.includes(old?.Estado) && x.Quantidade > 0,
      "Ordem encerrada ou quantidade inválida",
    );
    if (old)
      ensure(
        old.Quantidade === x.Quantidade &&
          old.Produto === x.Produto &&
          old.Impressora === x.Impressora &&
          old.Horas <= x.Horas,
      );
    if (!old) {
      const parts = find("Produtos", x.Produto).Composição || [];
      if (parts.length) {
        const ids = new Set(
          x.Materiais.map((m) => find("Filamentos", m.Carretel)?.Filamento),
        );
        ensure(
          parts.every((l) => l.Filamento && ids.has(l.Filamento)) &&
            [...ids].every((id) => parts.some((l) => l.Filamento === id)),
          "Confira os filamentos da composição",
        );
      }
    }
    const { prior, changes } = plan(d, x, old);
    if (old?.ConflitoReserva) x.ConflitoReserva = false;
    if (!finished.includes(x.Estado)) {
      const product = find("Produtos", x.Produto);
      if (product.Revisar)
        ensure(
          !product.Material || !/[;|/,]/.test(product.Material),
          "Confirme o material ambíguo no produto antes de reservar.",
        );
    }
    for (const [i, m] of prior) {
      const r = find("Filamentos", i);
      r.Reservado = gram((r.Reservado || 0) - pending(m));
    }
    for (const { r, reserve, debit } of changes) {
      r.Reservado = gram((r.Reservado || 0) + reserve);
      if (debit) move(r.id, -debit, "Consumo • " + x.Estado);
    }
    refreshWeightedCosts();
    if (x.Estado !== "Aguardando") x.Início ||= today();
    if (finished.includes(x.Estado)) {
      x.Conclusão ||= today();
      ensure(x.Conclusão >= x.Início);
      let n = x.Aprovadas;
      ensure(
        n + x.Defeituosas <= x.Quantidade &&
          (x.Estado === "Concluída"
            ? n === x.Quantidade
            : x.Estado === "Parcialmente concluída"
              ? n > 0 && n < x.Quantidade
              : n === 0),
        "Confira peças aprovadas e defeituosas",
      );
      if (n) {
        ensure(sum(x.Materiais, "Consumo") > 0, "Informe o consumo real");
        move(x.Produto, n, x.Estado);
      }
    } else ensure(!x.Conclusão && !x.Aprovadas, "Finalize para aprovar peças");
  }
  if (k === "Vendas") {
    let state = x.Estado;
    if (old) {
      ensure(
        ["Venda", "Reserva"].includes(old.Estado) &&
          (old.Estado === "Reserva"
            ? state !== "Devolvida"
            : state !== "Reserva"),
        "Transição inválida",
      );
      x = {
        ...old,
        Estado: state,
        Entrega: x.Entrega,
        Financeiro: x.Financeiro,
        Prazo: x.Prazo,
      };
      if (old.Estado !== state) {
        for (let m of old.Itens)
          if (old.Estado === "Reserva")
            move(
              m.Produto,
              state === "Venda" ? -m.Quantidade : 0,
              state,
              -m.Quantidade,
            );
          else move(m.Produto, m.Quantidade, state);
        if (state === "Venda") x.Data = today();
        else x.Estorno = today();
      }
    } else {
      ensure(["Venda", "Reserva"].includes(state) && x.Percentual <= 100);
      let gross = 0,
        cost = 0;
      for (let m of x.Itens) {
        let a = find("Produtos", m.Produto);
        ensure(
          m.Quantidade > 0 && ["Ativo", "Sob encomenda"].includes(a.Estado),
          "Produto indisponível",
        );
        Object.assign(m, {
          Custo: a.Custo,
          CustoConfirmado: !!a.Precificação,
          SKU: a.SKU,
          Categoria: a.Categoria,
          Licença: a.Licença,
          Marca: a.Marca,
          Cor: a.Cor,
          Material: a.Material,
        });
        gross += cents(m.Unitário) * m.Quantidade;
        cost += cents(a.Custo) * m.Quantidade;
        move(
          a.id,
          state === "Venda" ? -m.Quantidade : 0,
          state,
          state === "Reserva" ? m.Quantidade : 0,
        );
      }
      let discount =
        cents(x.Desconto) +
        (sum(x.Itens, "Quantidade") >= x.A_partir_de
          ? Math.round((gross * x.Percentual) / 100)
          : 0);
      ensure(
        Number.isSafeInteger(gross) &&
          Number.isSafeInteger(cost) &&
          gross >= discount &&
          gross > 0,
        "Confira preços e desconto",
      );
      let fee =
        cents(x.Taxas) +
        Math.round(
          ((gross - discount) * find("Canais", x.Canal).Percentual) / 100,
        );
      x.TaxaCanal = find("Canais", x.Canal).Percentual;
      x.Bruto = gross / 100;
      x.Receita = (gross - discount - fee - cents(x.Frete)) / 100;
      x.Custo = cost / 100;
      x.Lucro = (cents(x.Receita) - cost) / 100;
      x.Cobrança = (gross - discount) / 100;
      x.Versão = d.Regras[0].id;
      let acc = 0,
        last = 0;
      for (let m of x.Itens) {
        acc += cents(m.Unitário) * m.Quantidade;
        let next = Math.round((acc / gross) * cents(x.Receita));
        m.Receita = (next - last) / 100;
        last = next;
      }
    }
  }
  if (k === "Canais") ensure(x.Percentual <= 100);
  if (k === "Manutenções" && old)
    ensure(
      old.Valor === x.Valor && old.Data === x.Data,
      "Valor e data já registrados",
    );
  if (k === "Financeiro" && old) x = { ...old, Situação: x.Situação };
  const changed = k === "Filamentos" && old?.Valor !== x.Valor;
  if (old) Object.assign(old, x);
  else d[k].unshift(x);
  if (changed) refresh(d, x.Filamento, input.Atualizar);
  if (old && ["Impressoras", "Canais", "Licenças"].includes(k))
    refresh(d, undefined, undefined, (p) =>
      k === "Licenças"
        ? p.Licença === id
        : k === "Canais"
          ? p.Precificação?.canal === id
          : p.Precificação?.impressora === id,
    );
}
