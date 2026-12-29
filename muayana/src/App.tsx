import { useEffect, useMemo, useState, type ReactElement } from "react";
import { Car, Glyph } from "./Car";
import { costOf, KINDS, newMarks, settle, type Kind, type Mark, type Part, type Reading, type Stage, type Terms } from "./handover";
import { T, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { blank, message, sample, type Work } from "./work";

const KEY = "muayana";
const SITE = "https://anasabunahel.github.io/portfolio/";
const CURRENCIES = ["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "EGP", "JOD", "ILS", "USD"];
const MAX_MARKS = 40;

interface Saved { work: Work; lang: Lang; dark: boolean; stage: Stage; example: boolean }

function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.work?.marks);
  return { lang, dark, stage: s.stage === "pickup" ? "pickup" : "return", example: !mine, work: mine && s.work ? s.work : sample(lang) };
}

/** The time on this device's clock, in the form date boxes use. */
const now = (): string => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const [kind, setKind] = useState<Kind>("scratch");
  const { lang, dark, stage, work } = s;
  const { marks, terms, pickup, back, currency } = work;
  const t = T[lang];
  const returning = stage === "return";
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Work>): void => { setPast([...past.slice(-29), work]); set({ example: false, work: { ...work, ...change } }); };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const locale = lang === "ar" ? "ar-u-nu-latn" : "en";
  const fmt = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0 }), [locale, currency]);
  // Arabic currency symbols end in a full stop, which would double up at the end of a sentence.
  const money = (n: number): string => fmt.format(n).replace(/\.(\u200f?)$/, "$1");
  const whole = (n: number): string => n.toLocaleString(locale);
  const when = (time: string): string => (time ? new Date(`${time}Z`).toLocaleString(`${locale}${lang === "ar" ? "-ca-gregory" : ""}`, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) : "");

  const r = settle(pickup, back, marks, terms);
  const fresh = newMarks(marks);
  const shown = returning ? marks : marks.filter((m) => m.stage === "pickup");
  const reading = returning ? back : pickup;
  const setReading = (change: Partial<Reading>): void => act(returning ? { back: { ...back, ...change } } : { pickup: { ...pickup, ...change } });
  const setTerms = (change: Partial<Terms>): void => act({ terms: { ...terms, ...change } });
  const add = (part: Part, x: number, y: number): void => {
    if (marks.length < MAX_MARKS) act({ marks: [...marks, { id: Math.max(0, ...marks.map((m) => m.id)) + 1, part, kind, x, y, stage, cost: null }] });
  };
  const toReturn = (): void => {
    // The return form starts from the pickup readings unless something was already entered.
    if (!s.example && back.km < pickup.km) act({ back: { ...pickup, time: r.due || pickup.time } });
    set({ stage: "return" });
  };
  const describe = (m: Mark): string => t.addTo(t.kinds[m.kind], t.parts[m.part]);

  const headline = !returning ? t.handOver : r.problems.length > 0 ? t.fix : r.owed > 0 ? t.owes(money(r.owed)) : r.refund > 0 ? t.refund(money(r.refund)) : t.clean;
  const lead = !returning ? t.handOverText
    : r.problems.length > 0 ? r.problems.map((p) => t.problems[p]).join(" ")
    : `${t.found(fresh.length)} ${r.total === 0 ? (terms.deposit > 0 ? t.whole(money(terms.deposit)) : "") : terms.deposit > 0 ? t.after(money(r.total), money(terms.deposit)) : t.noDeposit(money(r.total))}`;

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
        <div className="lot">
          <nav className="stages" aria-label={t.title}>
            {(["pickup", "return"] as const).map((k) => <button key={k} type="button" aria-current={stage === k ? "step" : undefined} onClick={() => (k === "return" ? toReturn() : set({ stage: k }))}>{t.stages[k]}</button>)}
          </nav>
          <fieldset className="kinds">
            <legend>{t.tool}</legend>
            {KINDS.map((k) => (
              <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><svg viewBox="-9 -9 18 18" aria-hidden className="glyph"><Glyph kind={k} /></svg><span>{t.kinds[k]}</span></label>))}
          </fieldset>
          <Car t={t} marks={shown} kind={kind} add={add} />
          <p className="muted small">{t.sideNote}</p>
        </div>

        <div className="side">
          <div className="answer" aria-live="polite">
            <h1>{headline}</h1>
            <p className="lead">{lead}</p>
          </div>

          <section aria-labelledby="h-marks">
            <h2 id="h-marks">{t.marks}</h2>
            {shown.length === 0 ? <p className="muted">{t.noMarks}</p> : (
              <ol className="marks">
                {marks.map((m, i) => shown.includes(m) && (
                  <li key={m.id} className={m.stage}>
                    <span className="badge">{i + 1}</span>
                    <span className="what"><b>{describe(m)}</b><span>{m.stage === "return" ? t.isNew : t.before}</span></span>
                    {returning && m.stage === "return" && <NumberField label={`${t.cost} ${i + 1}`} hideLabel value={m.cost} optional hint={money(terms.damage[m.kind])} bad={t.bad} onChange={(n) => act({ marks: marks.map((x) => (x.id === m.id ? { ...x, cost: n } : x)) })} />}
                    {m.stage === stage && <button type="button" className="quiet" aria-label={t.removeX(i + 1)} onClick={() => act({ marks: marks.filter((x) => x.id !== m.id) })}>{t.remove}</button>}
                  </li>))}
              </ol>)}
          </section>

          <section aria-labelledby="h-read">
            <h2 id="h-read">{t.readings}</h2>
            <div className="fields" key={stage}>
              <label className="field wide"><span>{t.time}</span><input type="datetime-local" value={reading.time} onChange={(e) => { if (e.target.value) setReading({ time: e.target.value }); }} /></label>
              <NumberField label={t.km} value={reading.km} whole max={9_999_999} bad={t.bad} onChange={(n) => setReading({ km: n ?? 0 })} />
              <label className="field fuel"><span>{t.fuel}: <b>{t.fuelText(reading.fuel)}</b></span>
                <span className="gauge"><span className="cells" aria-hidden>{Array.from({ length: 8 }, (_, i) => <i key={i} className={i < reading.fuel ? "full" : returning && i < pickup.fuel ? "gone" : ""} />)}</span>
                  <input type="range" min={0} max={8} value={reading.fuel} aria-valuetext={t.fuelText(reading.fuel)} onChange={(e) => setReading({ fuel: Number(e.target.value) })} /></span>
              </label>
            </div>
            {returning && <p className="muted">{t.wasAt(`${when(pickup.time)}${lang === "ar" ? "، " : ", "}${whole(pickup.km)} ${lang === "ar" ? "كم" : "km"}`)}. {t.dueAt(when(r.due))}</p>}
          </section>

          {returning ? (
            <section aria-labelledby="h-charges">
              <h2 id="h-charges">{t.charges}</h2>
              <table className="bill">
                <tbody>
                  {r.charges.length === 0 && <tr><td colSpan={3}>{t.nothing}</td></tr>}
                  {r.charges.map((c) => <tr key={c.what}><th scope="row">{t.what[c.what]}</th><td>{t.count[c.what](c.count)}</td><td className="num">{money(c.amount)}</td></tr>)}
                </tbody>
                <tfoot><tr><th scope="row" colSpan={2}>{t.total}</th><td className="num">{money(r.total)}</td></tr></tfoot>
              </table>
              {!r.problems.includes("km") && <p className="muted">{t.drove(whole(r.driven), r.allowed === null ? null : whole(r.allowed))}</p>}
              <div className="actions">
                <button type="button" className="solid" onClick={() => window.print()}>{t.print}</button>
                <a className="line" href={`https://wa.me/?text=${encodeURIComponent(message(t, work, r, money))}`} target="_blank" rel="noreferrer">{t.send}</a>
              </div>
            </section>
          ) : <div className="actions"><button type="button" className="solid" onClick={toReturn}>{t.toReturn}</button></div>}

          <details open={!returning}>
            <summary>{t.rental}</summary>
            <div className="fields">
              {(["car", "plate", "customer"] as const).map((k) => <label key={k} className="field"><span>{t[k]}</span><input value={work[k]} maxLength={50} onChange={(e) => act({ [k]: e.target.value })} /></label>)}
              <NumberField label={t.days} value={terms.days} min={1} max={365} whole bad={t.bad} onChange={(n) => setTerms({ days: n ?? 1 })} />
              <NumberField label={t.deposit} value={terms.deposit} bad={t.bad} onChange={(n) => setTerms({ deposit: n ?? 0 })} />
            </div>
          </details>
          <details>
            <summary>{t.terms}</summary>
            <div className="fields">
              <label className="field"><span>{t.currency}</span><select value={currency} onChange={(e) => act({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <NumberField label={t.kmPerDay} value={terms.kmPerDay} whole bad={t.bad} onChange={(n) => setTerms({ kmPerDay: n ?? 0 })} />
              <NumberField label={t.extraKm} value={terms.extraKm} bad={t.bad} onChange={(n) => setTerms({ extraKm: n ?? 0 })} />
              <NumberField label={t.fuelEighth} value={terms.fuelEighth} bad={t.bad} onChange={(n) => setTerms({ fuelEighth: n ?? 0 })} />
              <NumberField label={t.lateHour} value={terms.lateHour} bad={t.bad} onChange={(n) => setTerms({ lateHour: n ?? 0 })} />
              <NumberField label={t.grace} value={terms.graceMinutes} whole max={1440} bad={t.bad} onChange={(n) => setTerms({ graceMinutes: n ?? 0 })} />
              {KINDS.map((k) => <NumberField key={k} label={t.priceOf(t.kinds[k])} value={terms.damage[k]} bad={t.bad} onChange={(n) => setTerms({ damage: { ...terms.damage, [k]: n ?? 0 } })} />)}
            </div>
            <p className="muted">{t.kmPerDay}: {t.kmHint}</p>
          </details>
          <div className="actions">
            {past.length > 0 && <button type="button" className="quiet" onClick={() => { set({ work: past[past.length - 1], example: false }); setPast(past.slice(0, -1)); }}>{t.undo}</button>}
            <button type="button" className="line" onClick={() => { act(blank(now(), work)); set({ stage: "pickup" }); }}>{t.clear}</button>
            {!s.example && <button type="button" className="quiet" onClick={() => { setPast([...past.slice(-29), work]); set({ work: sample(lang), example: true, stage: "return" }); }}>{t.example}</button>}
          </div>
        </div>
      </main>

      <section className="paper" aria-hidden>
        <h1>{t.report}</h1>
        <p>{[work.car, work.plate, work.customer].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</p>
        <table><thead><tr><td /><th>{t.time}</th><th>{t.km}</th><th>{t.fuel}</th></tr></thead><tbody>
          {([["pickup", pickup], ["return", back]] as const).map(([k, x]) => <tr key={k}><th>{t.stages[k]}</th><td>{when(x.time)}</td><td>{whole(x.km)}</td><td>{t.fuelText(x.fuel)}</td></tr>)}
        </tbody></table>
        <table><tbody>{marks.map((m, i) => <tr key={m.id}><td>{i + 1}</td><td>{describe(m)}</td><td>{m.stage === "return" ? t.isNew : t.before}</td><td>{m.stage === "return" ? money(costOf(m, terms)) : ""}</td></tr>)}</tbody></table>
        <table><tbody>{r.charges.map((c) => <tr key={c.what}><th>{t.what[c.what]}</th><td>{t.count[c.what](c.count)}</td><td>{money(c.amount)}</td></tr>)}<tr><th colSpan={2}>{t.total}</th><td>{money(r.total)}</td></tr><tr><th colSpan={2}>{t.deposit}</th><td>{money(terms.deposit)}</td></tr></tbody></table>
        <p><b>{headline}</b></p>
        <div className="signs"><span>{t.signCustomer}</span><span>{t.signStaff}</span></div>
      </section>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
