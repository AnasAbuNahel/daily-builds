import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties, type ReactElement } from "react";
import { encode, shopCode } from "./barcode";
import { Num } from "./fields";
import { T, type Currency, type Lang } from "./i18n";
import { Label, type Look } from "./Label";
import { latin, MAX_LABELS, MAX_QTY, pages, PAPERS, parseProducts, spots, tooLong, type Paper, type Product } from "./sheet";

const KEY = "mulsaq";
const SITE = "https://anasabunahel.github.io/portfolio/";
const MAX_PRODUCTS = 200;
const MAX_PRICE = 9999999;
const MAX_SHIFT = 5;
const DECIMALS: Record<Currency, number> = { SAR: 2, AED: 2, QAR: 2, KWD: 3, BHD: 3, OMR: 3 };

interface Settings { paper: string; skip: number; dx: number; dy: number; shop: string; currency: Currency; showAr: boolean; showEn: boolean; showPrice: boolean; showCode: boolean; vat: boolean }
interface Saved extends Settings { products: Product[]; lang: Lang; dark: boolean }

const item = (id: number, ar: string, en: string, price: number, was: number, code: string, qty: number): Product => ({ id, ar, en, price, was, code, qty });
const SAMPLE: Product[] = [
  item(1, "قهوة عربية بالهيل 250 غ", "Arabic coffee with cardamom 250 g", 38.5, 0, "2000000000015", 6),
  item(2, "تمر سكري فاخر 1 كغ", "Sukkari dates 1 kg", 45, 59, "2000000000022", 5),
  item(3, "عسل سدر جبلي 500 غ", "Mountain sidr honey 500 g", 180, 0, "2000000000039", 4),
  item(4, "شمعة عود", "Oud candle", 64.95, 0, "OUD-CNDL-12", 4),
  item(5, "طقم فناجين 6 قطع", "Coffee cups, set of 6", 72, 90, "2000000000053", 3),
];
const read = (): Partial<Saved> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { return {}; }
};
function initial(): Saved {
  const s = read();
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  return {
    paper: "24", skip: 0, dx: 0, dy: 0, shop: T[lang].sampleShop, currency: "SAR", showAr: true, showEn: true, showPrice: true, showCode: true, vat: true,
    ...s, products: Array.isArray(s.products) ? s.products : SAMPLE, lang, dark: s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches,
  };
}

interface SheetProps { page: (number | null)[]; paper: Paper; products: Map<number, Product>; look: Look; dx?: number; dy?: number; onPick?: (i: number) => void; used?: number }
function Sheet({ page, paper, products, look, dx = 0, dy = 0, onPick, used = 0 }: SheetProps): ReactElement {
  return (
    <div className="sheet" dir="ltr" style={{ "--pw": paper.page[0], "--ph": paper.page[1] } as CSSProperties}>
      {spots(paper).map((s, i) => {
        const p = products.get(page[i] ?? -1);
        if (!p && !onPick) return null;
        return (
          <div key={i} className={i < used ? "spot used" : "spot"} onClick={onPick && (() => onPick(i))}
            style={{ "--x": s.x + dx, "--y": s.y + dy, "--lw": paper.label[0], "--lh": paper.label[1] } as CSSProperties}>
            {p && <Label item={p} look={look} paper={paper} />}
          </div>);
      })}
    </div>
  );
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const [at, setAt] = useState(0);
  const { products, lang, dark } = s;
  const t = T[lang];
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const paper = PAPERS.find((p) => p.id === s.paper) ?? PAPERS[2];
  const each = paper.cols * paper.rows;
  const skip = paper.roll ? 0 : Math.min(s.skip, each - 1);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: the list lasts for this visit */ } }, [s]);

  const look = useMemo((): Look => ({
    shop: s.shop.trim(), ar: s.showAr, en: s.showEn, price: s.showPrice, code: s.showCode, vat: s.vat ? t.vatText : "", currency: t.cur[s.currency], decimals: DECIMALS[s.currency],
  }), [s.shop, s.showAr, s.showEn, s.showPrice, s.showCode, s.vat, s.currency, t]);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const print = useDeferredValue(useMemo(() => pages(products, paper, skip), [products, paper, skip]));

  const wanted = products.reduce((n, p) => n + p.qty, 0);
  const total = Math.min(wanted, MAX_LABELS);
  const left = print.length > 0 ? each - print[print.length - 1].length : 0;
  const bad = s.showCode ? products.filter((p) => p.qty > 0 && p.code.trim() && (!encode(p.code).ok || tooLong(p.code, paper))).length : 0;
  const index = Math.min(at, Math.max(print.length - 1, 0));

  const edit = (id: number, change: Partial<Product>): void => set({ products: products.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const nextId = Math.max(0, ...products.map((p) => p.id)) + 1;
  const add = (): void => {
    if (products.length >= MAX_PRODUCTS) { setNote(t.full(MAX_PRODUCTS)); return; }
    set({ products: [...products, item(nextId, "", "", 0, 0, "", 1)] });
    setTimeout(() => document.querySelector<HTMLInputElement>(".products > li:last-child input")?.focus());
  };
  const takeList = (replace: boolean): void => {
    const { rows, skipped } = parseProducts(pasted);
    if (rows.length === 0) { setNote(t.pasteBad); return; }
    const keep = replace ? [] : products;
    const fits = rows.slice(0, MAX_PRODUCTS - keep.length);
    set({ products: [...keep, ...fits.map((r, i) => ({ ...r, id: nextId + i }))] });
    setNote([skipped > 0 && t.skipped(skipped), fits.length < rows.length && t.full(MAX_PRODUCTS)].filter(Boolean).join(" "));
    setPasted("");
    setPasting(false);
  };
  const problem = (p: Product): ReactElement | null => {
    if (!p.code.trim()) return null;
    const r = encode(p.code);
    if (r.ok) return tooLong(p.code, paper) ? <p className="warn">{t.small}</p> : null;
    const { fix, why } = r;
    return <p className="warn">{t[why]} {fix && <button type="button" className="link" onClick={() => edit(p.id, { code: fix })}>{t.useFix(fix)}</button>}</p>;
  };
  const check = (key: "showAr" | "showEn" | "showPrice" | "showCode" | "vat"): ReactElement => (
    <label className="check"><input type="checkbox" checked={s[key]} onChange={(e) => set({ [key]: e.target.checked })} />{t[key]}</label>);

  return (
    <>
      <style>{`@media print { @page { size: ${paper.page[0]}mm ${paper.page[1]}mm; margin: 0; } }`}</style>
      <div className="screen">
        <header className="bar">
          <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
          <div className="bar-tools">
            <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.shop === t.sampleShop ? { shop: T[to].sampleShop } : {}) }); setNote(""); }}>{t.lang}</button>
            <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
          </div>
        </header>

        <main>
          <div className="counter">
            <div className="answer">
              <div aria-live="polite">
                <h1>{total === 0 ? t.none : paper.roll ? t.readyRoll(total) : t.ready(total, print.length)}</h1>
                {total === 0 ? <p>{products.length === 0 ? t.noneText : t.noQty}</p>
                  : <p>{bad > 0 && <strong>{t.fix(bad)} </strong>}{wanted > MAX_LABELS && `${t.limit(MAX_LABELS)} `}{!paper.roll && `${t.left(left)} `}{t.how}</p>}
              </div>
              <button type="button" className="solid" disabled={total === 0} onClick={() => window.print()}>{t.print}</button>
            </div>
            <section className="preview" aria-label={t.preview}>
              {print.length > 1 && (
                <div className="pager">
                  <button type="button" className="step" disabled={index === 0} onClick={() => setAt(index - 1)}>{t.back}</button>
                  <p>{(paper.roll ? t.labelOf : t.pageOf)(index + 1, print.length)}</p>
                  <button type="button" className="step" disabled={index === print.length - 1} onClick={() => setAt(index + 1)}>{t.next}</button>
                </div>)}
              <div className={paper.roll ? "desk roll" : "desk"} style={{ "--pw": paper.page[0] } as CSSProperties} aria-hidden="true">
                <Sheet page={print[index] ?? []} paper={paper} products={byId} look={look} used={index === 0 ? skip : 0} onPick={paper.roll || index > 0 ? undefined : (i) => set({ skip: i })} />
              </div>
              {!paper.roll && <p className="hint">{t.skipHint}</p>}
            </section>
          </div>

          <div className="inputs">
            <section aria-labelledby="h-products">
              <div className="head">
                <h2 id="h-products">{t.products}</h2>
                <button type="button" className="quiet" aria-expanded={pasting} onClick={() => { setPasting(!pasting); setNote(""); }}>{t.paste}</button>
              </div>
              {pasting && (
                <div className="paste">
                  <label htmlFor="paste">{t.pasteLabel}</label>
                  <textarea id="paste" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} />
                  <p className="muted">{t.pasteHint}</p>
                  <div className="actions">
                    <button type="button" className="solid" onClick={() => takeList(false)}>{t.pasteAdd}</button>
                    <button type="button" className="line" onClick={() => takeList(true)}>{t.pasteReplace}</button>
                    <button type="button" className="quiet" onClick={() => { setPasting(false); setNote(""); }}>{t.cancel}</button>
                  </div>
                </div>)}
              <p className="note" role="status">{note}</p>
              <ul className="products">
                {products.map((p) => (
                  <li key={p.id}>
                    <label className="field half"><span>{t.ar}</span><input dir="rtl" lang="ar" maxLength={80} value={p.ar} onChange={(e) => edit(p.id, { ar: e.target.value })} /></label>
                    <label className="field half"><span>{t.en}</span><input dir="ltr" lang="en" maxLength={80} value={p.en} onChange={(e) => edit(p.id, { en: e.target.value })} /></label>
                    <Num label={t.price} value={p.price} max={MAX_PRICE} empty onChange={(price) => edit(p.id, { price })} />
                    <Num label={t.was} value={p.was} max={MAX_PRICE} empty onChange={(was) => edit(p.id, { was })} />
                    <Num label={t.qty} value={p.qty} max={MAX_QTY} whole onChange={(qty) => edit(p.id, { qty })} />
                    <label className="field code"><span>{t.code}</span><input dir="ltr" spellCheck={false} value={p.code} onChange={(e) => edit(p.id, { code: latin(e.target.value) })} /></label>
                    <div className="row-tools">
                      {!p.code.trim() && <button type="button" className="line" onClick={() => edit(p.id, { code: shopCode(products.map((x) => x.code)) })}>{t.make}</button>}
                      <button type="button" className="icon" aria-label={t.remove(p.ar || p.en || t.unnamed)} onClick={() => set({ products: products.filter((x) => x.id !== p.id) })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                    </div>
                    {problem(p)}
                  </li>))}
              </ul>
              <div className="actions">
                <button type="button" className="solid" onClick={add}>{t.add}</button>
                {products.length > 0 ? <button type="button" className="quiet" onClick={() => { set({ products: [] }); setNote(""); }}>{t.clear}</button>
                  : <button type="button" className="line" onClick={() => { set({ products: SAMPLE }); setNote(""); }}>{t.example}</button>}
              </div>
              <p className="hint">{t.shopNote}</p>
            </section>

            <section aria-labelledby="h-show">
              <h2 id="h-show">{t.show}</h2>
              <div className="grid">
                <label className="field"><span>{t.shop}</span><input maxLength={40} value={s.shop} onChange={(e) => set({ shop: e.target.value })} /></label>
                <label className="field"><span>{t.currency}</span>
                  <select value={s.currency} onChange={(e) => set({ currency: e.target.value as Currency })}>{(Object.keys(t.cur) as Currency[]).map((c) => <option key={c} value={c}>{t.cur[c]}</option>)}</select></label>
              </div>
              <div className="checks">{check("showAr")}{check("showEn")}{check("showPrice")}{check("vat")}{check("showCode")}</div>
            </section>

            <section aria-labelledby="h-paper">
              <h2 id="h-paper">{t.paper}</h2>
              <div className="grid">
                <label className="field wide"><span>{t.labelSize}</span>
                  <select value={paper.id} onChange={(e) => { set({ paper: e.target.value, skip: 0 }); setAt(0); }}>
                    <optgroup label={t.a4}>{PAPERS.filter((p) => !p.roll).map((p) => <option key={p.id} value={p.id}>{t.per(p.cols * p.rows, p.label[0], p.label[1])}</option>)}</optgroup>
                    <optgroup label={t.rollName}>{PAPERS.filter((p) => p.roll).map((p) => <option key={p.id} value={p.id}>{t.size(p.label[0], p.label[1])}</option>)}</optgroup>
                  </select></label>
              </div>
              <div className="grid three">
                {!paper.roll && <Num label={t.skip} value={skip + 1} min={1} max={each} whole onChange={(n) => set({ skip: n - 1 })} />}
                <Num label={t.shiftX} value={s.dx} min={-MAX_SHIFT} max={MAX_SHIFT} onChange={(dx) => set({ dx })} />
                <Num label={t.shiftY} value={s.dy} min={-MAX_SHIFT} max={MAX_SHIFT} onChange={(dy) => set({ dy })} />
              </div>
              <p className="hint">{t.shiftHint}</p>
            </section>
          </div>
        </main>
        <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
      </div>
      <div className="paper" aria-hidden="true">{print.map((page, i) => <Sheet key={i} page={page} paper={paper} products={byId} look={look} dx={s.dx} dy={s.dy} />)}</div>
    </>
  );
}
