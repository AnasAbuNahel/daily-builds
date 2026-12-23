import { useDeferredValue, useEffect, useMemo, useState, type ReactElement } from "react";
import { makePlan, MAX_PIECES, parseList, type Part, type Stock } from "./cut";
import { Num } from "./fields";
import { T, type Lang, type Unit } from "./i18n";
import { SheetView } from "./SheetView";

const KEY = "lawh";
const SITE = "https://anasabunahel.github.io/portfolio/";
const SIZES = [[2440, 1220], [2800, 2070], [3050, 1220], [3660, 1830]];
const MIN_SHEET = 100;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = ["SAR", "AED", "KWD", "QAR", "BHD", "OMR"] as const;
type Currency = (typeof CURRENCIES)[number];

interface Saved { parts: Part[]; stock: Stock; price: number; currency: Currency; unit: Unit; lang: Lang; dark: boolean }

const letter = (i: number): string => (i < LETTERS.length ? LETTERS[i] : LETTERS[Math.floor(i / LETTERS.length) - 1] + LETTERS[i % LETTERS.length]);
const sample = (lang: Lang): Part[] => {
  const n = T[lang].sample;
  const row = (id: number, l: number, w: number, qty: number, lock = false): Part => ({ id, name: n[id - 1], l, w, qty, lock });
  return [row(1, 720, 560, 6, true), row(2, 764, 540, 5), row(3, 716, 396, 6, true), row(4, 796, 180, 3), row(5, 2400, 100, 1), row(6, 764, 100, 6)];
};
const read = (): Partial<Saved> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { return {}; }
};
function initial(): Saved {
  const s = read();
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  return {
    lang,
    parts: Array.isArray(s.parts) ? s.parts : sample(lang),
    stock: s.stock ?? { l: 2440, w: 1220, kerf: 3, trim: 10 },
    price: s.price ?? 135,
    currency: s.currency ?? "SAR",
    unit: s.unit ?? "mm",
    dark: s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches,
  };
}
const isSample = (parts: Part[], lang: Lang): boolean => JSON.stringify(parts) === JSON.stringify(sample(lang));

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [version, setVersion] = useState(0); // remounts the number boxes when the list is replaced
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const [chosen, setChosen] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const { lang, parts, stock, unit, dark } = s;
  const t = T[lang];
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: the list lasts for this visit */ } }, [s]);

  const job = useMemo(() => JSON.stringify([parts.map((p) => ({ ...p, name: "" })), stock]), [parts, stock]);
  const settled = useDeferredValue(job);
  const plan = useMemo(() => {
    const [list, st] = JSON.parse(settled) as [Part[], Stock];
    const usable = st.l - 2 * st.trim >= MIN_SHEET && st.w - 2 * st.trim >= MIN_SHEET;
    return makePlan(usable ? list : [], st);
  }, [settled]);
  const drawn = useMemo(() => (JSON.parse(settled) as [Part[], Stock])[1], [settled]);
  useEffect(() => { setStep(null); }, [settled]);

  const index = Math.min(chosen, Math.max(plan.sheets.length - 1, 0));
  const sheet = plan.sheets.at(index);
  const per = unit === "cm" ? 10 : 1;
  const nf = useMemo(() => new Intl.NumberFormat("en", { maximumFractionDigits: 1 }), []);
  const money = useMemo(() => new Intl.NumberFormat("en", { maximumFractionDigits: 3 }), []);
  const num = (v: number): string => nf.format(v / per);
  const bare = (v: number): string => num(v).replace(/,/g, "");
  const len = (v: number): string => `${num(v)} ${t.units[unit]}`;
  const dims = (l: number, w: number): string => `\u2066${num(l)} × ${num(w)}\u2069 ${t.units[unit]}`;
  const mark = (id: number): string => letter(parts.findIndex((p) => p.id === id));
  const nameOf = (id: number): string => parts.find((p) => p.id === id)?.name ?? "";
  const total = parts.reduce((n, p) => n + (p.l > 0 && p.w > 0 ? p.qty : 0), 0);

  const edit = (id: number, change: Partial<Part>): void => set({ parts: parts.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const nextId = Math.max(0, ...parts.map((p) => p.id)) + 1;
  const replaceParts = (list: Part[]): void => { set({ parts: list }); setVersion((v) => v + 1); setChosen(0); };
  const switchLang = (): void => {
    const to: Lang = lang === "ar" ? "en" : "ar";
    set({ lang: to, ...(isSample(parts, lang) ? { parts: sample(to) } : {}) });
  };
  const takeList = (replace: boolean): void => {
    const { rows, skipped } = parseList(pasted, per);
    if (rows.length === 0) { setNote(t.pasteBad); return; }
    const keep = replace ? [] : parts;
    replaceParts([...keep, ...rows.map((r, i) => ({ ...r, id: nextId + i }))]);
    setNote(skipped > 0 ? t.pasteSkipped(skipped) : "");
    setPasted("");
    setPasting(false);
  };

  const preset = SIZES.findIndex(([l, w]) => l === stock.l && w === stock.w);
  const [other, setOther] = useState(preset < 0);
  const cut = sheet && step !== null && step > 0 ? sheet.cuts[step - 1] : null;
  const donePiece = sheet && cut && cut.done !== null ? sheet.pieces[cut.done] : null;
  const view = { stock: drawn, mark, name: nameOf, size: bare };

  return (
    <>
      <header className="bar">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="bar-tools">
          <button type="button" className="quiet" onClick={switchLang} lang={lang === "ar" ? "en" : "ar"}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>

      <main>
        <section className="answer" aria-live="polite">
          {sheet ? (
            <>
              <h1>{t.need(plan.sheets.length, dims(drawn.l, drawn.w))}</h1>
              <p>
                {t.used(`${Math.round(plan.used * 100)}%`)}{" "}
                {plan.sheets.length === plan.atLeast && `${t.fewest} `}
                {s.price > 0 && `${t.cost(`${money.format(s.price * plan.sheets.length)} ${t.cur[s.currency]}`)} `}
                {plan.offcut && t.offcut(dims(Math.floor(plan.offcut.l), Math.floor(plan.offcut.w)))}
              </p>
              <a className="jump" href="#h-plan">{t.seePlan}</a>
            </>
          ) : <><h1>{total > 0 ? t.noFit : t.none}</h1><p>{total > 0 ? t.noFitText : t.noneText}</p></>}
        </section>

        <div className="work">
          <div className="inputs">
            <section aria-labelledby="h-parts">
              <div className="head">
                <h2 id="h-parts">{t.parts}</h2>
                <div className="seg" role="group" aria-label={t.unit}>
                  {(["mm", "cm"] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => set({ unit: u })}>{t.units[u]}</button>)}
                </div>
              </div>
              <div className="cols" aria-hidden><span /><span>{t.pName}</span><span>{t.pLength}</span><span>{t.pWidth}</span><span>{t.pQty}</span><span /></div>
              <ul className="parts">
                {parts.map((p, i) => {
                  const big = plan.tooBig.includes(p.id);
                  const who = p.name || `${t.unnamed} ${letter(i)}`;
                  return (
                    <li key={p.id} className={active === p.id ? "on" : ""} onPointerEnter={() => setActive(p.id)} onPointerLeave={() => setActive(null)}>
                      <b className="mark" aria-hidden>{letter(i)}</b>
                      <label className="field name"><span className="sr">{t.pName} {letter(i)}</span><span className="input"><input dir="auto" value={p.name} maxLength={60} placeholder={t.pName} onChange={(e) => edit(p.id, { name: e.target.value })} /></span></label>
                      <Num key={`l${unit}${version}`} label={`${t.pLength}: ${who}`} hideLabel value={p.l} unit={unit} bad={big} onChange={(l) => edit(p.id, { l })} />
                      <Num key={`w${unit}${version}`} label={`${t.pWidth}: ${who}`} hideLabel value={p.w} unit={unit} bad={big} onChange={(w) => edit(p.id, { w })} />
                      <Num key={`q${version}`} label={`${t.pQty}: ${who}`} hideLabel value={p.qty} whole max={MAX_PIECES} onChange={(qty) => edit(p.id, { qty })} />
                      <span className="row-tools">
                        <button type="button" className="icon" aria-pressed={p.lock} aria-label={`${t.grain}: ${who}`} title={t.grain} onClick={() => edit(p.id, { lock: !p.lock })}>
                          <svg viewBox="0 0 20 20" aria-hidden><path d="M2 10h16M6 6l-4 4 4 4M14 6l4 4-4 4" /></svg>
                        </button>
                        <button type="button" className="icon" aria-label={`${t.remove}: ${who}`} title={t.remove} onClick={() => set({ parts: parts.filter((q) => q.id !== p.id) })}>
                          <svg viewBox="0 0 20 20" aria-hidden><path d="M5 5l10 10M15 5L5 15" /></svg>
                        </button>
                      </span>
                      {big && <p className="warn">{p.lock && p.w <= stock.l && p.l <= stock.w ? t.tooBigLocked : t.tooBig}</p>}
                    </li>
                  );
                })}
              </ul>
              {total > MAX_PIECES && <p className="warn">{t.limit(MAX_PIECES)}</p>}
              <p className="hint">{t.grainHint}</p>
              <div className="actions">
                <button type="button" className="solid" onClick={() => set({ parts: [...parts, { id: nextId, name: "", l: 0, w: 0, qty: 1, lock: false }] })}>{t.add}</button>
                <button type="button" className="line" aria-expanded={pasting} onClick={() => { setPasting(!pasting); setNote(""); }}>{t.paste}</button>
                {parts.length > 0
                  ? <button type="button" className="quiet" onClick={() => replaceParts([])}>{t.clear}</button>
                  : <button type="button" className="quiet" onClick={() => replaceParts(sample(lang))}>{t.reset}</button>}
              </div>
              {pasting && (
                <div className="paste">
                  <label htmlFor="list">{t.pasteHint}</label>
                  <textarea id="list" dir="auto" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} autoFocus />
                  <div className="actions">
                    <button type="button" className="solid" disabled={!pasted.trim()} onClick={() => takeList(false)}>{t.pasteAdd}</button>
                    <button type="button" className="line" disabled={!pasted.trim()} onClick={() => takeList(true)}>{t.pasteReplace}</button>
                  </div>
                </div>
              )}
              <p role="status" className="note">{note}</p>
            </section>

            <section aria-labelledby="h-sheet">
              <h2 id="h-sheet">{t.sheet}</h2>
              <div className="grid">
                <label className="field wide"><span>{t.size}</span>
                  <select value={other || preset < 0 ? "x" : preset} onChange={(e) => {
                    const i = Number(e.target.value);
                    setOther(e.target.value === "x");
                    if (e.target.value !== "x") set({ stock: { ...stock, l: SIZES[i][0], w: SIZES[i][1] } });
                  }}>
                    {SIZES.map(([l, w], i) => <option key={l} value={i}>{dims(l, w)}</option>)}
                    <option value="x">{t.custom}</option>
                  </select>
                </label>
                {(other || preset < 0) && <>
                  <Num key={`sl${unit}`} label={t.sLength} value={stock.l} unit={unit} suffix={t.units[unit]} onChange={(l) => set({ stock: { ...stock, l } })} />
                  <Num key={`sw${unit}`} label={t.sWidth} value={stock.w} unit={unit} suffix={t.units[unit]} onChange={(w) => set({ stock: { ...stock, w } })} />
                </>}
                <Num key={`k${unit}`} label={t.kerf} value={stock.kerf} unit={unit} suffix={t.units[unit]} max={50} onChange={(kerf) => set({ stock: { ...stock, kerf } })} />
                <Num key={`t${unit}`} label={t.trim} value={stock.trim} unit={unit} suffix={t.units[unit]} max={200} onChange={(trim) => set({ stock: { ...stock, trim } })} />
                <Num label={t.price} value={s.price} onChange={(price) => set({ price })} />
                <label className="field"><span>{t.currency}</span>
                  <select value={s.currency} onChange={(e) => set({ currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c} value={c}>{t.cur[c]}</option>)}</select>
                </label>
              </div>
            </section>
          </div>

          <section className="plan" aria-labelledby="h-plan">
            <div className="head">
              <h2 id="h-plan">{t.plan}</h2>
              {sheet && <button type="button" className="line" onClick={() => window.print()}>{t.print}</button>}
            </div>
            {sheet && (
              <>
                {plan.sheets.length > 1 && (
                  <div className="thumbs" role="group" aria-label={t.plan}>
                    {plan.sheets.map((sh, i) => (
                      <button key={i} type="button" aria-pressed={i === index} onClick={() => { setChosen(i); setStep(null); }}>
                        <svg viewBox={`0 0 ${drawn.l} ${drawn.w}`} aria-hidden>
                          <rect width={drawn.l} height={drawn.w} className="t-sheet" />
                          {sh.pieces.map((p, k) => <rect key={k} x={p.x} y={p.y} width={p.l} height={p.w} className="t-piece" vectorEffect="non-scaling-stroke" />)}
                        </svg>
                        <span>{t.sheetN(i + 1)}</span>
                      </button>
                    ))}
                  </div>
                )}
                <SheetView {...view} sheet={sheet} label={t.sheetN(index + 1)} step={step} active={active} onActive={setActive} />
                {step === null ? (
                  sheet.cuts.length > 0 && <button type="button" className="solid guide-start" onClick={() => setStep(1)}>{t.guide}</button>
                ) : (
                  <div className="guide">
                    <div className="say" aria-live="polite">
                      <p className="count">{step === 1 && drawn.trim > 0 ? t.first(len(drawn.trim)) : t.cutN(step, sheet.cuts.length)}</p>
                      {cut && <p className="do">{t.cut(len(cut.size), len(cut.span))}</p>}
                      <p className="ok">{donePiece && t.done(mark(donePiece.part), nameOf(donePiece.part))}</p>
                    </div>
                    <input type="range" min={1} max={sheet.cuts.length} value={step} aria-label={t.jump} aria-valuetext={t.cutN(step, sheet.cuts.length)} onChange={(e) => setStep(Number(e.target.value))} />
                    <div className="actions">
                      <button type="button" className="solid" disabled={step >= sheet.cuts.length} onClick={() => setStep(step + 1)}>{t.next}</button>
                      <button type="button" className="line" disabled={step <= 1} onClick={() => setStep(step - 1)}>{t.prev}</button>
                      <button type="button" className="quiet" onClick={() => setStep(null)}>{t.guideEnd}</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <footer><p>{t.foot}</p><a href={SITE}>{t.by}</a></footer>

      <div className="paper" aria-hidden>
        {plan.sheets.map((sh, i) => (
          <section key={i}>
            <h2>{t.sheetN(i + 1)}: {dims(drawn.l, drawn.w)}</h2>
            <SheetView {...view} sheet={sh} label="" />
            {drawn.trim > 0 && <p>{t.first(len(drawn.trim))}</p>}
            <table>
              <thead><tr><th>{t.colCut}</th><th>{t.colSet}</th><th>{t.colLen}</th><th>{t.colPiece}</th></tr></thead>
              <tbody>{sh.cuts.map((c, k) => {
                const p = c.done === null ? null : sh.pieces[c.done];
                return <tr key={k}><td>{k + 1}</td><td>{len(c.size)}</td><td>{len(c.span)}</td><td>{p && `${mark(p.part)} ${nameOf(p.part)}`}</td></tr>;
              })}</tbody>
            </table>
          </section>
        ))}
      </div>
    </>
  );
}
