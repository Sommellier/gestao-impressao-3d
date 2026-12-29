import type { DatabaseSync } from "node:sqlite";
import { options, currencies } from "../config/program.ts";
import { ensure } from "../domain/model.ts";
export function preferences(db: DatabaseSync) {
  const readOptions = () => ({
    ...options,
    ...JSON.parse(
      String(db.prepare("select body from preferences where id=1").get()?.body),
    ),
  });
  function saveOptions(input: any) {
    ensure(
      currencies.includes(input.currency) && ["g", "kg"].includes(input.unit),
      "Confira moeda e unidade.",
    );
    const next = {
      currency: input.currency,
      unit: input.unit,
      contact: String(input.contact || "").slice(0, 150),
      cnpj: String(input.cnpj || "").slice(0, 30),
    };
    db.prepare("update preferences set body=? where id=1").run(
      JSON.stringify(next),
    );
  }
  return { readOptions, saveOptions };
}
