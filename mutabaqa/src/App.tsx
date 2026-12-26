import { useDeferredValue, useEffect, useMemo, useState, type ReactElement } from "react";
import { toCsv } from "./export";
import { T, type Lang } from "./i18n";
import { Loader, type Source } from "./Loader";
import { keyOf, reconcile, sum, type Match } from "./match";
import { entries, guess, latin, UNIT, type Entry } from "./read";
import { sample } from "./sample";

const KEY = "mutabaqa";
const SITE = "https://anasabunahel.github.io/portfolio/";
const DAY = 86400000;
const MAX_DAYS = 730;
const MAX_FEE = 100000;
type Side = "bank" | "inv";
type Tab = "check" | "matched" | "left";

interface Work { bank: Source | null; inv: Source | null; fixed: Match[]; banned: string[] }
interface Saved extends Work { lang: Lang; dark: boolean; fee: number; days: number; example: boolean }

const source = (text: string): Source => { const g = guess(text); return { text, date: g.date, amount: g.amount }; };
const demo = (lang: Lang): Work => { const s = sample(lang); return { bank: source(s.bank), inv: source(s.inv), fixed: [], banned: [] }; };
const load = (s: Source | null): { list: Entry[]; out: number } => (s ? entries({ ...guess(s.text), date: s.date, amount: s.amount }) : { list: [], out: 0 });
const read = (): Partial<Saved> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { return {}; }
};
function initial(): Saved {
  const s = read();
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const own = s.example === false;
  const work: Work = own ? { bank: s.bank ?? null, inv: s.inv ?? null, fixed: s.fixed ?? [], banned: s.banned ?? [] } : demo(lang);
  return { ...work, lang, example: !own, fee: s.fee ?? 25, days: s.days ?? 60, dark: s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [tab, setTab] = useState<Tab>("check");
  const [open, setOpen] = useState<Side | null>(null);
  const [picked, setPicked] = useState<Record<Side, number[]>>({ bank: [], inv: [] });
  const { lang, dark } = s;
  const t = T[lang];
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const change = (w: Partial<Work>): void => { set({ ...w, example: false }); setPicked({ bank: [], inv: [] }); };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const bank = useMemo(() => load(s.bank), [s.bank]);
  const inv = useMemo(() => load(s.inv), [s.inv]);
  const fee = useDeferredValue(s.fee);
  const days = useDeferredValue(s.days);
  const result = useMemo(() => reconcile(bank.list, inv.list, { fee: Math.round(fee * UNIT), days }, s.fixed, s.banned), [bank, inv, fee, days, s.fixed, s.banned]);
  const byId = useMemo(() => ({ bank: new Map(bank.list.map((e) => [e.id, e])), inv: new Map(inv.list.map((e) => [e.id, e])) }), [bank, inv]);

  const three = useMemo(() => [...bank.list, ...inv.list].some((e) => e.amount % 10 !== 0), [bank, inv]);
  const nf = useMemo(() => new Intl.NumberFormat("en", { minimumFractionDigits: three ? 3 : 2, maximumFractionDigits: three ? 3 : 2 }), [three]);
  const df = useMemo(() => new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), [lang]);
  const money = (v: number): string => nf.format(v / UNIT);
  const day = (d: number | null): string => (d === null ? "" : df.format(new Date(d * DAY)));

  const pairs: Record<"check" | "matched", Match[]> = { check: result.matches.filter((m) => !m.sure), matched: result.matches.filter((m) => m.sure) };
  const matched = pairs.matched.reduce((n, m) => n + m.bank.length, 0);
  const unpaid = result.inv;
  const owed = pairs.matched.reduce((n, m) => n + (m.diff > fee * UNIT ? m.diff : 0), 0);
  const empty = bank.list.length === 0 || inv.list.length === 0;
  const counts: Record<Tab, number> = { check: pairs.check.length, matched: pairs.matched.length, left: result.bank.length + result.inv.length };

  const accept = (m: Match): void => change({ fixed: [...s.fixed, { ...m, sure: true }] });
  const refuse = (m: Match): void => change({ fixed: s.fixed.filter((x) => keyOf(x) !== keyOf(m)), banned: [...s.banned, keyOf(m)] });
  const chosen = { bank: result.bank.filter((e) => picked.bank.includes(e.id)), inv: result.inv.filter((e) => picked.inv.includes(e.id)) };
  const link = (): void => {
    const m = { bank: chosen.bank.map((e) => e.id), inv: chosen.inv.map((e) => e.id) };
    change({ fixed: [...s.fixed, { ...m, why: "hand", sure: true, diff: sum(chosen.inv) - sum(chosen.bank) }], banned: s.banned.filter((k) => k !== keyOf(m)) });
  };
  const toggle = (side: Side, id: number): void => setPicked({ ...picked, [side]: picked[side].includes(id) ? picked[side].filter((x) => x !== id) : [...picked[side], id] });
  const use = (side: Side, src: Source): void => {
    // The example is replaced as a whole: its other half would only produce nonsense next to real data.
    change({ ...(s.example ? { bank: null, inv: null } : {}), [side]: src, fixed: [], banned: [] });
    setOpen(null);
  };
  const save = (): void => {
    const csv = toCsv(result, bank.list, inv.list, t.head, (m) => `${m.sure ? t.sSure : t.sCheck}: ${t.why[m.why]}`, [t.sBank, t.sInv]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${t.fileName}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const slip = (side: Side, e: Entry): ReactElement => (
    <><b dir="ltr">{money(e.amount)}</b><span dir="auto">{e.text}</span><time>{day(e.date)}</time><i className="sr">{side === "bank" ? t.bank : t.inv}</i></>);
  const slips = (side: Side, ids: number[]): ReactElement => (
    <ul className="slips">{ids.map((id) => { const e = byId[side].get(id); return e && <li key={id} className={`slip ${side}`}>{slip(side, e)}</li>; })}</ul>);
  const card = (side: Side): ReactElement => {
    const data = side === "bank" ? bank : inv;
    return (
      <section className={`card ${side}`} aria-labelledby={`h-${side}`}>
        <div className="card-top">
          <div>
            <h2 id={`h-${side}`}>{t[side]}</h2>
            {data.list.length === 0 ? <p>{t.none}</p> : <p>{(side === "bank" ? t.nDeposits : t.nInvoices)(data.list.length)}{lang === "ar" ? "، " : ", "}<span dir="ltr">{money(sum(data.list))}</span></p>}
            {side === "bank" && data.out > 0 && <p className="small">{t.out(data.out)}</p>}
          </div>
          <button type="button" className="line" aria-expanded={open === side} aria-label={`${data.list.length ? t.replace : t.add}: ${t[side]}`} onClick={() => setOpen(open === side ? null : side)}>{data.list.length ? t.replace : t.add}</button>
        </div>
        {open === side && <Loader side={side} t={t} money={money} day={day} onUse={(src) => use(side, src)} onClose={() => setOpen(null)} />}
      </section>);
  };
  const number = (key: "fee" | "days", max: number): ReactElement => (
    <label className="field"><span>{t[key]}</span>
      <input dir="ltr" inputMode="decimal" value={String(s[key])} onFocus={(e) => e.target.select()} onChange={(e) => set({ [key]: Math.min(Number(latin(e.target.value).replace(/\D/g, "")), max) })} /></label>);
  const pickList = (side: Side, none: string): ReactElement => (
    <div>
      <h3>{t[side]}</h3>
      {result[side].length === 0 ? <p className="muted">{none}</p> : (
        <ul className="slips">{result[side].map((e) => (
          <li key={e.id}><label className={`slip ${side}`}><input type="checkbox" checked={picked[side].includes(e.id)} onChange={() => toggle(side, e.id)} />{slip(side, e)}</label></li>))}
        </ul>)}
    </div>);

  return (
    <>
      <header className="bar">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="bar-tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? demo(to) : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>
      <main>
        <div className="answer">
          <div aria-live="polite">
            <h1>{empty ? t.start : t.done(matched, bank.list.length)}</h1>
            <p>{empty ? t.startText : `${t.toCheck(counts.check)} ${t.unpaid(unpaid.length, `\u2066${money(sum(unpaid))}\u2069`)}${owed > 0 ? ` ${t.part(`\u2066${money(owed)}\u2069`)}` : ""}`}</p>
          </div>
          <div className="actions">
            {!empty && <button type="button" className="solid" onClick={save}>{t.save}</button>}
            {s.bank || s.inv ? <button type="button" className="quiet" onClick={() => { change({ bank: null, inv: null, fixed: [], banned: [] }); setOpen(null); }}>{t.clear}</button>
              : <button type="button" className="line" onClick={() => { set({ ...demo(lang), example: true }); setOpen(null); }}>{t.example}</button>}
          </div>
        </div>
        <div className="cards">{card("bank")}{card("inv")}</div>

        {!empty && (
          <>
            <div className="tabs" role="group" aria-label={t.view}>
              {(["check", "matched", "left"] as Tab[]).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{t[k]} <span>{counts[k]}</span></button>)}
            </div>
            {tab !== "left" ? (pairs[tab].length === 0 ? <p className="muted">{tab === "check" ? t.noCheck : t.noMatched}</p> : (
              <ul className="pairs">{pairs[tab].map((m) => (
                <li key={keyOf(m)} className={m.sure ? "pair sure" : "pair"}>
                  {slips("bank", m.bank)}
                  <div className="tie">
                    <p>{t.why[m.why]}</p>
                    {m.diff !== 0 && <p className="gap">{m.diff > 0 ? t.diff : t.over} <b dir="ltr">{money(Math.abs(m.diff))}</b></p>}
                    <div className="actions">
                      {!m.sure && <button type="button" className="solid" onClick={() => accept(m)}>{t.yes}</button>}
                      <button type="button" className={m.sure ? "quiet" : "line"} onClick={() => refuse(m)}>{m.sure ? t.undo : t.noLink}</button>
                    </div>
                  </div>
                  {slips("inv", m.inv)}
                </li>))}
              </ul>)) : counts.left === 0 ? <p className="muted">{t.allLeft}</p> : (
              <div>
                <div className="leftover">{pickList("bank", t.noDep)}{pickList("inv", t.noInv)}</div>
                <div className="linkbar">
                  {chosen.bank.length + chosen.inv.length === 0 ? <p>{t.pick}</p> : (
                    <p>{t.picked(`\u2066${money(sum(chosen.bank))}\u2069`, `\u2066${money(sum(chosen.inv))}\u2069`)}</p>)}
                  <button type="button" className="solid" disabled={chosen.bank.length === 0 || chosen.inv.length === 0} onClick={link}>{t.link}</button>
                </div>
              </div>)}
            <section className="rules" aria-labelledby="h-rules"><h2 id="h-rules">{t.settings}</h2><div className="two">{number("fee", MAX_FEE)}{number("days", MAX_DAYS)}</div></section>
          </>)}
      </main>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
