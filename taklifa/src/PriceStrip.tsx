import type { ReactElement } from "react";
import type { Split } from "./cost";
import type { T } from "./i18n";

const PARTS = ["food", "packaging", "tax", "fee", "left"] as const;

/** One portion's price as a bar, cut into the parts it pays for. */
export function PriceStrip({ t, title, note, split, money }: { t: (typeof T)["en"]; title: string; note?: string; split: Split; money: (n: number) => string }): ReactElement {
  const whole = Math.max(split.price, split.food + split.packaging + split.tax + split.fee, 0.0001);
  const shown = PARTS.filter((p) => Math.abs(split[p]) > 0.0004 || p === "left");
  return (
    <section className="strip">
      <h2><span>{title}</span><b>{money(split.price)}</b></h2>
      <div className="bar" aria-hidden>{shown.filter((p) => split[p] > 0).map((p) => <i key={p} className={p} style={{ width: `${(split[p] / whole) * 100}%` }} />)}</div>
      <dl>{shown.map((p) => <div key={p} className={p === "left" && split.left < 0 ? "loss" : ""}><dt><i className={p} />{p === "left" && split.left < 0 ? t.loses : t.parts[p]}</dt><dd>{money(Math.abs(split[p]))}</dd></div>)}</dl>
      {note && <p className="muted">{note}</p>}
    </section>
  );
}
