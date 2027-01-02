import { useEffect, useState, type ReactElement } from "react";
import { Facade } from "./Facade";
import { CURRENCIES, money, monthName, T, type Currency, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { building, MAX_COSTS, MAX_FLATS, nextMonth, RULES, share, type Bill, type Cost, type Flat, type Rule } from "./shares";
import { addMonth, isMonth, message, sample, thisMonth, type Work } from "./work";

const KEY = "hissa";
const SITE = "https://anasabunahel.github.io/portfolio/";

interface Saved { work: Work; lang: Lang; dark: boolean; example: boolean }

function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.work?.flats) && Array.isArray(s.work.costs);
  return { lang, dark, example: !mine, work: mine && s.work ? s.work : sample(lang) };
}

const nextId = (list: { id: number }[]): number => Math.max(0, ...list.map((x) => x.id)) + 1;

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [plan, setPlan] = useState({ floors: 4, each: 3, area: 120, ground: false });
  const { lang, dark, work } = s;
  const { flats, costs, currency } = work;
  const t = T[lang], cash = money(lang, currency), bare = money(lang, currency, true), unit = 10 ** CURRENCIES[currency].digits;
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Work>): void => { setPast([...past.slice(-29), work]); set({ example: false, work: { ...work, ...change } }); };
  const editFlat = (id: number, change: Partial<Flat>): void => act({ flats: flats.map((f) => (f.id === id ? { ...f, ...change } : f)) });
  const editCost = (id: number, change: Partial<Cost>): void => act({ costs: costs.map((c) => (c.id === id ? { ...c, ...change } : c)) });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const { bills, stuck } = share(flats, costs), none = flats.length === 0;
  const waiting = bills.filter((b) => b.left > 0);
  // Until someone chooses a flat, show the first one that still has to pay.
  const bill = bills.find((b) => b.flat.id === chosen) ?? waiting[0] ?? bills[0];
  const owed = bills.reduce((a, b) => a + Math.max(0, b.due), 0), left = waiting.reduce((a, b) => a + b.left, 0);
  /** One row of the printed statement, and its last row. */
  const figures = (b: Bill): number[] => [...costs.map((c) => b.lines.find((l) => l.cost.id === c.id)?.amount ?? 0), b.flat.before, b.due, b.flat.paid, b.left];
  const totals = bills.map(figures).reduce((a, row) => row.map((n, i) => n + (a[i] ?? 0)), [] as number[]);
  const month = monthName(lang, work.month), num = (n: number): string => n.toLocaleString("en", { maximumFractionDigits: 2 });
  const costName = (c: Cost): string => c.name.trim() || t.unnamedCost;
  const swap = (w: Work, example: boolean): void => { setPast([...past.slice(-29), work]); set({ work: w, example }); setChosen(null); };
  /** On a narrow screen the bill is below the building, so bring it into view. */
  const choose = (id: number): void => { setChosen(id); if (matchMedia("(max-width: 61.99rem)").matches) document.getElementById("h-bill")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  /** Money typed in major units, kept in minor ones. */
  const toMinor = (n: number | null): number => Math.round((n ?? 0) * unit);
  const setCurrency = (to: Currency): void => {
    const by = 10 ** CURRENCIES[to].digits / unit, move = (n: number): number => Math.round(n * by);
    act({ currency: to, costs: costs.map((c) => ({ ...c, amount: move(c.amount) })), flats: flats.map((f) => ({ ...f, before: move(f.before), paid: move(f.paid) })) });
  };

  return (
    <>
      <header className="top">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? { work: sample(to) } : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>

      <main>
        <div className="answer" aria-live="polite">
          {work.name.trim() && <p className="place">{work.name}</p>}
          <h1>{none ? t.empty : owed === 0 ? t.noCosts : waiting.length > 0 ? t.waiting(waiting.length) : t.done}</h1>
          <p className="lead">{none ? t.emptyLead : owed > 0 && t.lead(cash(owed - left), cash(owed), month)}</p>
          {stuck.map((c) => <p key={c.id} className="warn">{t.stuck(costName(c))}</p>)}
        </div>

        {none ? (
          <form className="start" onSubmit={(e) => { e.preventDefault(); act({ flats: building(plan.floors, plan.each, plan.area, plan.ground).slice(0, MAX_FLATS) }); setChosen(null); }}>
            <NumberField label={t.floors} value={plan.floors} min={1} max={40} whole bad={t.bad} onChange={(n) => setPlan({ ...plan, floors: n ?? 1 })} />
            <NumberField label={t.each} value={plan.each} min={1} max={20} whole bad={t.bad} onChange={(n) => setPlan({ ...plan, each: n ?? 1 })} />
            <NumberField label={t.sameArea} value={plan.area} min={1} max={5000} bad={t.bad} onChange={(n) => setPlan({ ...plan, area: n ?? 1 })} />
            <label className="check"><input type="checkbox" checked={plan.ground} onChange={(e) => setPlan({ ...plan, ground: e.target.checked })} />{t.hasGround}</label>
            {(plan.floors + Number(plan.ground)) * plan.each > MAX_FLATS && <p className="warn">{t.full(MAX_FLATS)}</p>}
            <button type="submit" className="solid" disabled={(plan.floors + Number(plan.ground)) * plan.each > MAX_FLATS}>{t.make}</button>
          </form>
        ) : (
          <div className="view">
            <div>
              <Facade t={t} bills={bills} chosen={bill?.flat.id ?? null} onChoose={choose} amount={bare} full={cash} />
              <p className="muted hint">{t.hint}</p>
            </div>
            {bill && (
              <section className="bill" aria-labelledby="h-bill" onFocus={() => setChosen(bill.flat.id)}>
                <h2 id="h-bill">{t.flat(bill.flat.door)}</h2>
                <p className="muted">{bill.flat.vacant ? t.vacant : bill.flat.resident}</p>
                <table><tbody>
                  {bill.lines.length === 0 && <tr><th scope="row">{t.exempt}</th><td /></tr>}
                  {bill.lines.map((l) => <tr key={l.cost.id}><th scope="row">{costName(l.cost)}<small>{t.how[l.cost.rule](num(l.part), num(l.whole))}</small></th><td>{bare(l.amount)}</td></tr>)}
                  {bill.flat.before !== 0 && <tr><th scope="row">{bill.flat.before > 0 ? t.before : t.credit}</th><td><bdi dir="ltr">{bare(bill.flat.before)}</bdi></td></tr>}
                </tbody><tfoot>
                  <tr><th scope="row">{t.total}</th><td><bdi>{cash(bill.due)}</bdi></td></tr>
                  {bill.left !== bill.due && <tr className="rest"><th scope="row">{bill.left < 0 ? t.extra : t.left}</th><td><bdi>{cash(Math.abs(bill.left))}</bdi></td></tr>}
                </tfoot></table>
                <NumberField key={`paid-${bill.flat.id}-${currency}`} label={t.received} value={bill.flat.paid / unit} max={10_000_000} bad={t.bad} onChange={(n) => editFlat(bill.flat.id, { paid: toMinor(n) })} />
                <div className="actions">
                  {bill.left > 0 ? <button type="button" className="solid" onClick={() => { setChosen(bill.flat.id); editFlat(bill.flat.id, { paid: bill.due }); }}>{t.markPaid}</button>
                    : bill.flat.paid > 0 && <button type="button" className="line" onClick={() => { setChosen(bill.flat.id); editFlat(bill.flat.id, { paid: 0 }); }}>{t.unmark}</button>}
                  <a className="line" href={`https://wa.me/?text=${encodeURIComponent(message(t, lang, work, bill))}`} target="_blank" rel="noreferrer">{t.send}</a>
                </div>
                <details key={bill.flat.id}>
                  <summary>{t.edit}</summary>
                  <div className="fields">
                    <label className="field"><span>{t.door}</span><input value={bill.flat.door} maxLength={8} onChange={(e) => editFlat(bill.flat.id, { door: e.target.value })} /></label>
                    <NumberField label={t.floor} value={bill.flat.floor} max={99} whole bad={t.bad} onChange={(n) => editFlat(bill.flat.id, { floor: n ?? 0 })} />
                    <label className="field wide"><span>{t.resident}</span><input value={bill.flat.resident} maxLength={40} onChange={(e) => editFlat(bill.flat.id, { resident: e.target.value })} /></label>
                    <NumberField label={t.area} value={bill.flat.area} max={5000} bad={t.bad} onChange={(n) => editFlat(bill.flat.id, { area: n ?? 0 })} />
                    <NumberField label={t.people} value={bill.flat.people} max={50} whole bad={t.bad} onChange={(n) => editFlat(bill.flat.id, { people: n ?? 0 })} />
                    {bill.flat.before >= 0 && <NumberField key={currency} label={t.beforeField} value={bill.flat.before / unit} max={10_000_000} bad={t.bad} onChange={(n) => editFlat(bill.flat.id, { before: toMinor(n) })} />}
                    <label className="check wide"><input type="checkbox" checked={bill.flat.vacant} onChange={(e) => editFlat(bill.flat.id, { vacant: e.target.checked })} />{t.isVacant}</label>
                  </div>
                  <button type="button" className="quiet" onClick={() => { act({ flats: flats.filter((f) => f.id !== bill.flat.id) }); setChosen(null); }}>{t.removeFlat}</button>
                </details>
              </section>)}
          </div>)}

        <div className="more">
          <section aria-labelledby="h-costs">
            <h2 id="h-costs">{t.costs}</h2>
            <ul className="costs">{costs.map((c) => (
              <li key={c.id}>
                <label className="field"><span>{t.costName}</span><input value={c.name} maxLength={40} placeholder={t.unnamedCost} onChange={(e) => editCost(c.id, { name: e.target.value })} /></label>
                <NumberField key={currency} label={`${t.amount} (${CURRENCIES[currency][lang]})`} value={c.amount / unit} max={10_000_000} bad={t.bad} onChange={(n) => editCost(c.id, { amount: toMinor(n) })} />
                <label className="field"><span>{t.rule}</span><select value={c.rule} onChange={(e) => editCost(c.id, { rule: e.target.value as Rule })}>{RULES.map((r) => <option key={r} value={r}>{t.rules[r]}</option>)}</select></label>
                <label className="check"><input type="checkbox" checked={c.vacantToo && c.rule !== "people"} disabled={c.rule === "people"} onChange={(e) => editCost(c.id, { vacantToo: e.target.checked })} />{t.vacantToo}</label>
                <button type="button" className="quiet" aria-label={t.removeX(costName(c))} onClick={() => act({ costs: costs.filter((x) => x.id !== c.id) })}>{t.remove}</button>
              </li>))}</ul>
            <div className="actions"><button type="button" className="line" disabled={costs.length >= MAX_COSTS} onClick={() => act({ costs: [...costs, { id: nextId(costs), name: "", amount: 0, rule: "equal", vacantToo: true }] })}>{t.addCost}</button></div>
            {costs.some((c) => c.rule === "floor") && <p className="muted note">{t.floorHelp}</p>}
          </section>

          <section className="setup" aria-labelledby="h-set">
            <h2 id="h-set">{t.settings}</h2>
            <label className="field"><span>{t.buildingName}</span><input value={work.name} maxLength={60} onChange={(e) => act({ name: e.target.value })} /></label>
            <div className="fields">
              <label className="field"><span>{t.month}</span><input type="month" value={work.month} onChange={(e) => { if (isMonth(e.target.value)) act({ month: e.target.value }); }} /></label>
              <label className="field"><span>{t.currency}</span><select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>{(Object.keys(CURRENCIES) as Currency[]).map((c) => <option key={c} value={c}>{CURRENCIES[c][lang]}</option>)}</select></label>
            </div>
            {!none && <div><button type="button" className="line" onClick={() => { act({ month: addMonth(work.month, 1), flats: nextMonth(flats, costs) }); setChosen(null); scrollTo({ top: 0 }); }}>{t.newMonth(monthName(lang, addMonth(work.month, 1)))}</button><p className="muted note">{t.newMonthHelp}</p></div>}
            <div className="actions">
              {!none && <button type="button" className="line" disabled={flats.length >= MAX_FLATS} onClick={() => { const id = nextId(flats), top = Math.max(...flats.map((f) => f.floor)); act({ flats: [...flats, { id, door: String(id), floor: top, resident: "", area: 100, people: 1, vacant: false, before: 0, paid: 0 }] }); setChosen(id); }}>{t.addFlat}</button>}
              {!none && <button type="button" className="line" onClick={() => window.print()}>{t.print}</button>}
              {past.length > 0 && <button type="button" className="line" onClick={() => { set({ work: past[past.length - 1], example: false }); setPast(past.slice(0, -1)); }}>{t.undo}</button>}
              <button type="button" className="quiet" onClick={() => swap({ name: "", month: thisMonth(), currency, flats: [], costs: [] }, false)}>{t.clear}</button>
              {!s.example && <button type="button" className="quiet" onClick={() => swap(sample(lang), true)}>{t.example}</button>}
            </div>
          </section>
        </div>

        {/* Only on paper. */}
        {!none && <table className="sheet">
          <thead><tr><th>{t.door}</th><th>{t.resident}</th>{costs.map((c) => <th key={c.id}>{costName(c)}</th>)}<th>{t.before}</th><th>{t.total}</th><th>{t.received}</th><th>{t.left}</th></tr></thead>
          <tbody>{bills.map((b) => <tr key={b.flat.id}><th>{b.flat.door}</th><td>{b.flat.vacant ? t.vacant : b.flat.resident}</td>{figures(b).map((n, i) => <td key={i}><bdi dir="ltr">{bare(n)}</bdi></td>)}</tr>)}</tbody>
          <tfoot><tr><th colSpan={2}>{t.total}</th>{totals.map((n, i) => <td key={i}><bdi dir="ltr">{bare(n)}</bdi></td>)}</tr></tfoot>
        </table>}
      </main>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
