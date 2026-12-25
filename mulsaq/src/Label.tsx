import { memo, type CSSProperties, type ReactElement } from "react";
import { encode, type Bars } from "./barcode";
import { barWidth, modulesOf, roomFor, tooLong, type Paper, type Product } from "./sheet";

export interface Look { shop: string; ar: boolean; en: boolean; price: boolean; code: boolean; vat: string; currency: string; decimals: number }

function Barcode({ bars, room }: { bars: Bars; room: number }): ReactElement {
  const total = modulesOf(bars);
  const path = [...bars.modules.matchAll(/1+/g)].map((m) => `M${bars.quiet[0] + m.index} 0h${m[0].length}v1h-${m[0].length}z`).join("");
  return (
    <div className="bars" style={{ "--w": barWidth(total, room) * total } as CSSProperties}>
      <svg viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" shapeRendering="crispEdges"><path d={path} /></svg>
      <span dir="ltr">{bars.text}</span>
    </div>
  );
}

/** One printed label. Every size is a multiple of --mm, so the preview and the print are the same drawing. */
export const Label = memo(function Label({ item, look, paper }: { item: Product; look: Look; paper: Paper }): ReactElement {
  const result = look.code && item.code.trim() ? encode(item.code) : null;
  const bars = result?.ok && !tooLong(item.code, paper) ? result.bars : null;
  const money = (v: number): string => new Intl.NumberFormat("en", { minimumFractionDigits: Number.isInteger(v) ? 0 : look.decimals, maximumFractionDigits: look.decimals }).format(v);
  const scale = Math.min(paper.label[1] / 38, paper.label[0] / 58);
  return (
    <div className="label" style={{ "--k": scale } as CSSProperties}>
      {look.shop && <p className="l-shop">{look.shop}</p>}
      {look.ar && item.ar && <p className="l-name" lang="ar" dir="rtl">{item.ar}</p>}
      {look.en && item.en && <p className={look.ar && item.ar ? "l-name l-second" : "l-name"} lang="en" dir="ltr">{item.en}</p>}
      {look.price && item.price > 0 && (
        <p className="l-price">
          <b dir="ltr">{money(item.price)}</b> <span>{look.currency}</span>
          {item.was > item.price && <s dir="ltr">{money(item.was)}</s>}
          {look.vat && <small>{look.vat}</small>}
        </p>)}
      {bars && <Barcode bars={bars} room={roomFor(paper)} />}
    </div>
  );
});
