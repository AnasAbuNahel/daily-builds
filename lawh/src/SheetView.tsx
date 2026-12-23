import type { CSSProperties, ReactElement } from "react";
import type { Rect, Sheet, Stock } from "./cut";

const TICK = 100;
const LABEL_EVERY = 500;
const pct = (v: number, of: number): string => `${(v / of) * 100}%`;
const box = (r: Rect, s: Stock): CSSProperties => ({ left: pct(r.x, s.l), top: pct(r.y, s.w), width: pct(r.l, s.l), height: pct(r.w, s.w) });
const marks = (length: number): number[] => Array.from({ length: Math.floor(length / LABEL_EVERY) + 1 }, (_, i) => i * LABEL_EVERY).filter((v) => v < length - LABEL_EVERY / 3);

interface Props {
  sheet: Sheet; stock: Stock; label: string;
  mark: (part: number) => string; name: (part: number) => string; size: (v: number) => string;
  /** Number of cuts made so far; null shows the finished sheet. */
  step?: number | null; active?: number | null; onActive?: (part: number | null) => void;
}

/** A sheet drawn to scale with a ruler on two sides. Measurements always start at the left, in both languages. */
export function SheetView({ sheet, stock, label, mark, name, size, step = null, active = null, onActive }: Props): ReactElement {
  const guiding = step !== null;
  const cuts = guiding ? sheet.cuts.slice(0, step) : sheet.cuts;
  const now = guiding ? cuts[cuts.length - 1] : undefined;
  const ready = new Set(cuts.flatMap((c) => (c.done === null ? [] : [c.done])));
  const ticks = { "--tx": pct(TICK, stock.l), "--ty": pct(TICK, stock.w) } as CSSProperties;
  return (
    <figure dir="ltr" className="stage" style={ticks} role="group" aria-label={label}>
      <div className="ruler top" aria-hidden>{marks(stock.l).map((v) => <span key={v} style={{ left: pct(v, stock.l) }}>{size(v)}</span>)}</div>
      <div className="ruler side" aria-hidden>{marks(stock.w).map((v) => <span key={v} style={{ top: pct(v, stock.w) }}>{size(v)}</span>)}</div>
      <div className="sheet" style={{ aspectRatio: `${stock.l} / ${stock.w}` }}>
        {sheet.offcuts.map((r, i) => <div key={i} className="offcut" style={box(r, stock)} />)}
        {sheet.pieces.map((p, i) => (
          <div key={i} style={box(p, stock)} onPointerEnter={() => onActive?.(p.part)} onPointerLeave={() => onActive?.(null)}
            className={`piece ${active === p.part ? "on" : ""} ${guiding && !ready.has(i) ? "waiting" : ""} ${now?.done === i ? "fresh" : ""}`}>
            <div className="tag"><b>{mark(p.part)}</b><span className="who" dir="auto">{name(p.part)}</span><span className="dims">{size(p.l)}×{size(p.w)}</span></div>
          </div>
        ))}
        {now && <div className="panel" style={box(now.panel, stock)} />}
        {guiding && cuts.map((c, i) => (
          <i key={i} className={`saw ${c === now ? "now" : ""} ${c.across ? "across" : "along"}`}
            style={c.across ? { left: pct(c.at, stock.l), top: pct(c.panel.y, stock.w), height: pct(c.span, stock.w) } : { top: pct(c.at, stock.w), left: pct(c.panel.x, stock.l), width: pct(c.span, stock.l) }} />
        ))}
      </div>
    </figure>
  );
}
