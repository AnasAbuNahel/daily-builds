import { useEffect, useMemo, useState, type ReactElement } from "react";
import { costDish, impact, unitsLike, UNITS, type Dish, type Item, type Line, type Rules, type Unit } from "./cost";
import { csv } from "./format";
import { T, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { PriceStrip } from "./PriceStrip";
import { sample } from "./sample";

const KEY = "taklifa";
const SITE = "https://anasabunahel.github.io/portfolio/";
const CURRENCIES = ["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "EGP", "JOD", "ILS", "USD"];
const STEPS = [0.25, 0.5, 1, 5];
const RISE = 10;
const MAX = { items: 80, dishes: 40, lines: 25 };

interface Work { items: Item[]; dishes: Dish[]; rules: Rules; currency: string }
interface Saved extends Work { lang: Lang; dark: boolean; open: number; example: boolean }

const RULES: Rules = { vat: 15, fee: 20, target: 35, step: 0.5 };
const nextId = (list: { id: number }[]): number => Math.max(0, ...list.map((x) => x.id)) + 1;
function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.items) && Array.isArray(s.dishes);
  const base = { rules: { ...RULES, ...s.rules }, currency: s.currency ?? "SAR", lang, dark };
  return mine ? { ...base, items: s.items ?? [], dishes: s.dishes ?? [], open: s.open ?? 0, example: false } : { ...base, ...sample(lang), open: 1, example: true };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const { lang, dark, items, dishes, rules, currency } = s;
  const t = T[lang];
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Saved>): void => { setPast([...past.slice(-29), { items, dishes, rules, currency }]); set({ example: false, ...change }); };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const fmt = useMemo(() => new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { style: "currency", currency }), [lang, currency]);
  const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  // Arabic currency symbols end in a full stop, which would double up at the end of a sentence.
  const money = (n: number): string => fmt.format(n).replace(/\.(\u200f?)$/, "$1");
  const exact = 1 / 10 ** digits;
  const used: Rules = { ...rules, step: rules.step || exact };
  const results = dishes.map((d) => costDish(d, items, used));
  const at = Math.max(0, dishes.findIndex((d) => d.id === s.open));
  const dish: Dish | undefined = dishes[at];
  const r = dish && results[at];
  const nameOf = (d: Dish): string => d.name.trim() || t.newDish;

  const setDish = (change: Partial<Dish>): void => { if (dish) act({ dishes: dishes.map((d) => (d.id === dish.id ? { ...d, ...change } : d)) }); };
  const setLine = (i: number, change: Partial<Line>): void => { if (dish) setDish({ lines: dish.lines.map((l, k) => (k === i ? { ...l, ...change } : l)) }); };
  const setItem = (it: Item, change: Partial<Item>): void => act({
    items: items.map((x) => (x.id === it.id ? { ...x, ...change } : x)),
    // Weighed yesterday, counted today: amounts in recipes keep their number but take the new unit.
    ...(change.unit && UNITS[change.unit][0] !== UNITS[it.unit][0] ? { dishes: dishes.map((d) => ({ ...d, lines: d.lines.map((l) => (l.item === it.id ? { ...l, unit: change.unit as Unit } : l)) })) } : {}),
  });
  const addDish = (): void => { const id = nextId(dishes); act({ dishes: [...dishes, { id, name: t.newDish, portions: 1, lines: [], packaging: 0, price: null }], open: id }); };
  const download = (): void => {
    const cut = (n: number): number => Number(n.toFixed(digits));
    const rows = dishes.map((d, i) => { const x = results[i]; return [nameOf(d), cut(x.food), cut(x.packaging), cut(x.shop.price), Number(x.share.toFixed(1)), cut(x.shop.left), x.app ? cut(x.app.price) : ""]; });
    const url = URL.createObjectURL(new Blob([csv([t.csvHead, ...rows])], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "taklifa.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const empty = !!dish && dish.lines.length === 0 && dish.packaging === 0;
  const high = !!r && r.shop.price > 0 && r.share > rules.target + 0.05;
  const status = (i: number): string => { const x = results[i]; return dishes[i].lines.length === 0 ? t.noLines : x.shop.left < 0 ? t.loss : t.over(Math.round(x.share)); };

  return (
    <>
      <div className="cloth" aria-hidden />
      <header className="top">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? sample(to) : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>
      <main>
        <div className="board">
          <nav className="menu" aria-label={t.menu}>
            <h2>{t.menu}</h2>
            <ul>{dishes.map((d, i) => (
              <li key={d.id}><button type="button" aria-current={d === dish} onClick={() => set({ open: d.id })}>
                <span className="row"><b>{nameOf(d)}</b><i aria-hidden /><b>{money(results[i].shop.price)}</b></span>
                <span className={d.lines.length > 0 && (results[i].shop.left < 0 || results[i].share > rules.target + 0.05) ? "warn" : "muted"}>{status(i)}</span>
              </button></li>))}
            </ul>
            {dishes.length < MAX.dishes && <button type="button" className="line" onClick={addDish}>{t.addDish}</button>}
          </nav>

          <div className="answer">
            <div aria-live="polite">
              {!dish || !r ? <><h1>{t.noDish}</h1><p className="lead">{t.noDishText}</p></> : empty ? <><h1>{t.empty(nameOf(dish))}</h1><p className="lead">{t.emptyText}</p></> : (
                <>
                  <h1>{(dish.price === null ? t.sell : t.selling)(nameOf(dish), money(r.shop.price))}</h1>
                  <p className="lead">{(r.shop.left < 0 ? t.lose : t.keep)(money(r.food + r.packaging), money(Math.abs(r.shop.left)))}{high && ` ${t.tooLow(money(r.suggested))}`}</p>
                </>)}
            </div>
            {dish && r && high && <button type="button" className="solid" onClick={() => setDish({ price: null })}>{t.use(money(r.suggested))}</button>}
            {r && !empty && (
              <div className="strips">
                <PriceStrip t={t} title={t.shop} split={r.shop} money={money} />
                {r.app && <PriceStrip t={t} title={t.app} note={t.appWhy} split={r.app} money={money} />}
                {!r.app && rules.fee > 0 && <p className="muted">{t.appNone}</p>}
              </div>)}
          </div>
        </div>

        {dish && r && (
          <section className="block" aria-labelledby="h-recipe">
            <h2 id="h-recipe">{t.recipe}</h2>
            <div className="fields" key={dish.id}>
              <label className="field wide"><span>{t.dishName}</span><input value={dish.name} maxLength={40} onChange={(e) => setDish({ name: e.target.value })} /></label>
              <NumberField label={t.portions} value={dish.portions} min={1} max={5000} whole bad={t.bad} onChange={(n) => setDish({ portions: n ?? 1 })} />
              <NumberField label={t.packaging} value={dish.packaging} bad={t.bad} onChange={(n) => setDish({ packaging: n ?? 0 })} />
              <NumberField label={t.own} value={dish.price} optional hint={t.auto(money(r.suggested))} bad={t.bad} onChange={(n) => setDish({ price: n })} />
            </div>
            {dish.lines.length > 0 && (
              <table className="recipe">
                <thead><tr><th scope="col">{t.item}</th><th scope="col">{t.amount}</th><th scope="col">{t.unit}</th><th scope="col">{t.cost}</th><td /></tr></thead>
                <tbody>{dish.lines.map((l, i) => {
                  const it = items.find((x) => x.id === l.item);
                  const c = r.lines[i];
                  return (
                    <tr key={`${dish.id}-${i}-${dish.lines.length}`}>
                      <td><select aria-label={t.item} value={l.item} onChange={(e) => { const to = items.find((x) => x.id === Number(e.target.value)); if (to) setLine(i, { item: to.id, unit: UNITS[to.unit][0] === UNITS[l.unit][0] ? l.unit : to.unit }); }}>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></td>
                      <td><NumberField label={t.amount} hideLabel value={l.amount} bad={t.bad} onChange={(n) => setLine(i, { amount: n ?? 0 })} /></td>
                      <td><select aria-label={t.unit} value={l.unit} onChange={(e) => setLine(i, { unit: e.target.value as Unit })}>{unitsLike(l.unit).map((u) => <option key={u} value={u}>{t.units[u]}</option>)}</select></td>
                      <td className="num">{c === null ? "" : money(c)}</td>
                      <td><button type="button" className="quiet bad" aria-label={t.removeX(it?.name ?? "")} onClick={() => setDish({ lines: dish.lines.filter((_, k) => k !== i) })}>{t.remove}</button></td>
                    </tr>);
                })}</tbody>
              </table>)}
            <div className="actions">
              {items.length > 0 && dish.lines.length < MAX.lines && <button type="button" className="line" onClick={() => { const it = items.find((x) => !dish.lines.some((l) => l.item === x.id)) ?? items[0]; const big = it.unit === "kg" || it.unit === "l"; setDish({ lines: [...dish.lines, { item: it.id, amount: it.unit === "pc" ? 1 : 100, unit: big ? (it.unit === "kg" ? "g" : "ml") : it.unit }] }); }}>{t.addLine}</button>}
              <button type="button" className="quiet bad" onClick={() => act({ dishes: dishes.filter((d) => d.id !== dish.id), open: (dishes[at + 1] ?? dishes[at - 1])?.id ?? 0 })}>{t.removeDish}</button>
            </div>
          </section>)}

        <section className="block" aria-labelledby="h-items">
          <h2 id="h-items">{t.items}</h2>
          <p className="muted">{t.itemsText} {t.usableText}</p>
          {items.length > 0 && (
            <table className="items">
              <thead><tr><th scope="col">{t.item}</th><th scope="col">{t.itemPrice}</th><th scope="col">{t.size}</th><th scope="col">{t.unit}</th><th scope="col">{t.usable}</th><th scope="col">{t.usedIn}</th><td /></tr></thead>
              <tbody>{items.map((it) => {
                const hits = impact(it, RISE, dishes, items, used);
                return (
                  <tr key={it.id}>
                    <td><input aria-label={t.item} value={it.name} maxLength={40} onChange={(e) => setItem(it, { name: e.target.value })} /></td>
                    <td data-label={t.itemPrice}><NumberField label={t.itemPrice} hideLabel value={it.price} bad={t.bad} onChange={(n) => setItem(it, { price: n ?? 0 })} /></td>
                    <td data-label={t.size}><NumberField label={t.size} hideLabel value={it.size} min={0.001} bad={t.bad} onChange={(n) => setItem(it, { size: n ?? 1 })} /></td>
                    <td data-label={t.unit}><select aria-label={t.unit} value={it.unit} onChange={(e) => setItem(it, { unit: e.target.value as Unit })}>{(Object.keys(UNITS) as Unit[]).map((u) => <option key={u} value={u}>{t.units[u]}</option>)}</select></td>
                    <td data-label={t.usable}><NumberField label={t.usable} hideLabel value={it.usable} min={1} max={100} bad={t.bad} onChange={(n) => setItem(it, { usable: n ?? 100 })} /></td>
                    <td data-label={t.usedIn} className="hits">{hits.length === 0 ? <span className="muted">{t.usedNone}</span> : hits.map((h) => <span key={h.dish.id}>{t.more(nameOf(h.dish), money(h.more))}</span>)}</td>
                    <td>{hits.length === 0 && <button type="button" className="quiet bad" aria-label={t.removeX(it.name)} onClick={() => act({ items: items.filter((x) => x.id !== it.id) })}>{t.remove}</button>}</td>
                  </tr>);
              })}</tbody>
            </table>)}
          {items.length < MAX.items && <div className="actions"><button type="button" className="line" onClick={() => act({ items: [...items, { id: nextId(items), name: t.newItem, price: 0, size: 1, unit: "kg", usable: 100 }] })}>{t.addItem}</button></div>}
        </section>

        <section className="block" aria-labelledby="h-rules">
          <h2 id="h-rules">{t.rules}</h2>
          <div className="fields">
            <label className="field"><span>{t.currency}</span><select value={currency} onChange={(e) => act({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <NumberField label={t.vat} value={rules.vat} max={50} bad={t.bad} onChange={(n) => act({ rules: { ...rules, vat: n ?? 0 } })} />
            <NumberField label={t.fee} value={rules.fee} max={95} bad={t.bad} onChange={(n) => act({ rules: { ...rules, fee: n ?? 0 } })} />
            <NumberField label={t.target} value={rules.target} min={5} max={95} bad={t.bad} onChange={(n) => act({ rules: { ...rules, target: n ?? 35 } })} />
            <label className="field"><span>{t.round}</span><select value={rules.step} onChange={(e) => act({ rules: { ...rules, step: Number(e.target.value) } })}><option value={0}>{t.exact}</option>{STEPS.map((n) => <option key={n} value={n}>{money(n)}</option>)}</select></label>
          </div>
          <p className="muted">{t.target}: {t.targetText}</p>
        </section>

        <div className="actions end">
          {dishes.length > 0 && <button type="button" className="line" onClick={download}>{t.csv}</button>}
          {past.length > 0 && <button type="button" className="quiet" onClick={() => { set({ ...past[past.length - 1], example: false }); setPast(past.slice(0, -1)); }}>{t.undo}</button>}
          {items.length + dishes.length > 0 ? <button type="button" className="quiet" onClick={() => act({ items: [], dishes: [] })}>{t.clear}</button>
            : <button type="button" className="line" onClick={() => act({ ...sample(lang), open: 1, example: true })}>{t.example}</button>}
        </div>
      </main>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
