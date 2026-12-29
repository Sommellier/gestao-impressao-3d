import Excel from "exceljs";
import { defaults } from "../tests/fixtures/price-fixture.ts";
import { calculate } from "../src/modules/precificacao/price.ts";
import assert from "node:assert/strict";
let w = await new Excel.Workbook().xlsx.readFile(process.argv[2]),
  s = w.getWorksheet("Calculadora")!,
  c = w.getWorksheet("Configurações")!;
let p = { ...defaults };
for (let [sheet, map] of [
  [s, { peso: 4, kg: 5, horas: 6, pos: 7, falha: 9, markup: 31, venda: 33 }],
  [
    c,
    {
      tarifa: 4,
      watts: 5,
      simples: 7,
      complexa: 8,
      maquina: 10,
      anos: 11,
      manutencao: 12,
      consumiveis: 13,
    },
  ],
] as const)
  for (let [k, n] of Object.entries(map)) p[k] = sheet.getCell("B" + n).value;
assert.equal(
  String(s.getCell("B8").value).toLowerCase(),
  p.pintura.toLowerCase(),
);
let x = calculate(p);
for (let [cell, key] of Object.entries({
  B13: "material",
  B14: "energia",
  B15: "tinta",
  B16: "falhas",
  B17: "diretos",
  B20: "depreciacao",
  B21: "reserva",
  B22: "desgaste",
  B23: "indiretos",
  B26: "diretos",
  B27: "indiretos",
  B28: "custo",
  B32: "recomendado",
  B34: "lucro",
  B35: "Retorno %",
  E4: "porHora",
  E5: "porGrama",
  E6: "unidades",
  E7: "Retorno %",
})) {
  let cached = String(s.getCell(cell).result).replace(/[^0-9.\-]/g, "");
  assert.equal(x[key].toFixed(cached.split(".")[1]?.length || 0), cached, cell);
}
console.log("19 resultados gravados no XLSX conferidos");
