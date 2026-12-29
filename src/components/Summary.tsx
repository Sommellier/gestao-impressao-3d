import { Inbox, Wallet, ChartColumn, ShoppingBag, Factory } from "lucide-react";
import { money } from "../domain/reports.ts";
export function Empty({ text }: any) {
  return (
    <div className="empty">
      <Inbox />
      {text}
    </div>
  );
}
export function Cards({ values }: any) {
  return (
    <div className="cards">
      {Object.entries<any>(values).map(([k, v], i) => {
        let Icon = [Wallet, ChartColumn, ShoppingBag, Factory][i % 4];
        return (
          <article key={k}>
            <div className="bar">
              {k}
              <Icon />
            </div>
            <strong>{typeof v === "number" ? money(v) : v}</strong>
          </article>
        );
      })}
    </div>
  );
}
