import { useEffect, useState, type ReactElement } from "react";
import { T, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { readList, readPlace, readTime, writeLine, type Read } from "./paste";
import { usePlan } from "./planner";
import { RouteMap } from "./RouteMap";
import { MAX_DRIVERS, MAX_STOPS, type Stop, type Terms, type Visit } from "./route";
import { clock, mapLinks, message, nextId, sample, type Work } from "./work";

const KEY = "mishwar";
const SITE = "https://anasabunahel.github.io/portfolio/";

interface Saved { work: Work; lang: Lang; dark: boolean; example: boolean }

function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.work?.stops);
  return { lang, dark, example: !mine, work: mine && s.work ? s.work : sample(lang) };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const [text, setText] = useState("");
  const [unread, setUnread] = useState<Read["unread"]>([]);
  const [over, setOver] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [homeText, setHomeText] = useState<string | null>(null);
  const { lang, dark, work } = s;
  const { home, stops, terms } = work;
  const t = T[lang];
  const { result, busy } = usePlan(work);
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Work>): void => { setPast([...past.slice(-29), work]); set({ example: false, work: { ...work, ...change } }); };
  const setTerms = (change: Partial<Terms>): void => act({ terms: { ...terms, ...change } });
  const edit = (id: number, change: Partial<Stop>): void => act({ stops: stops.map((x) => (x.id === id ? { ...x, ...change } : x)) });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const num = (n: number): string => n.toLocaleString(lang === "ar" ? "ar-u-nu-latn" : "en", { maximumFractionDigits: 1 });
  const nameOf = (id: number): string => (stops.find((x) => x.id === id) ?? result?.work.stops.find((x) => x.id === id))?.name.trim() || t.unnamed(id);
  const plan = result?.plan ?? null, planned = result?.work ?? work;
  const wants = (x?: Stop): string => (!x ? "" : x.from !== null && x.to !== null ? t.hours(clock(x.from), clock(x.to)) : x.from !== null ? t.after(clock(x.from)) : x.to !== null ? t.before(clock(x.to)) : "");

  const addStops = (): void => {
    const read = readList(text), room = MAX_STOPS - stops.length, first = nextId(stops);
    setUnread(read.unread);
    const left = read.stops.slice(room);
    setOver(left.length);
    setText([...read.unread.map((u) => u.line), ...left.map(writeLine)].join("\n"));
    if (read.stops.length > 0 && room > 0) act({ stops: [...stops, ...read.stops.slice(0, room).map((x, i) => ({ ...x, id: first + i }))] });
    // Everything was read: show the new plan.
    if (read.unread.length + left.length === 0) window.scrollTo({ top: 0 });
  };
  const homeBad = homeText !== null && homeText.trim() !== "" && !readPlace(homeText);
  const none = stops.length === 0;
  const headline = none ? t.empty : !plan || plan.rounds.length === 0 ? t.working : plan.late > 0 ? t.late(plan.late) : t.done(plan.rounds.length, clock(plan.end));

  const visit = (v: Visit): ReactElement => {
    const x = planned.stops.find((y) => y.id === v.id), w = wants(x);
    return (
      <li key={v.id} className={v.late >= 1 ? "late" : ""}>
        <time>{clock(v.arrive)}</time><i aria-hidden />
        <span><b>{nameOf(v.id)}</b>{(w || v.wait >= 1) && <small>{w}{v.wait >= 1 && `${w && t.comma}${t.wait(Math.round(v.wait))}`}</small>}{v.late >= 1 && <strong>{t.isLate(t.duration(Math.round(v.late)))}</strong>}</span>
      </li>);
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
        <div className="answer">
          <div aria-live="polite" aria-busy={busy}>
            <h1>{headline}</h1>
            {plan && !none && <p className="lead">{t.lead(num(planned.stops.length), num(Math.round(plan.km)))} {plan.late > 0 ? t.lateHelp : planned.stops.some((x) => x.from !== null || x.to !== null) && t.onTime}</p>}
          </div>
          <div className="dials">
            <div className="field"><span id="l-drivers">{t.drivers}</span>
              <div className="stepper" role="group" aria-labelledby="l-drivers">
                <button type="button" aria-label={t.less} disabled={terms.drivers <= 1} onClick={() => setTerms({ drivers: terms.drivers - 1 })}>−</button><output>{terms.drivers}</output>
                <button type="button" aria-label={t.more} disabled={terms.drivers >= MAX_DRIVERS} onClick={() => setTerms({ drivers: terms.drivers + 1 })}>+</button>
              </div></div>
            <label className="field"><span>{t.start}</span><input type="time" value={clock(terms.start)} onChange={(e) => { const m = readTime(e.target.value); if (m !== null) setTerms({ start: m }); }} /></label>
          </div>
        </div>

        <div className="plan">
          <div className="chart">
            <RouteMap t={t} work={work} rounds={none ? [] : plan?.rounds ?? []} nameOf={nameOf} placing={placing} num={num} onPlace={(p) => { setPlacing(false); act({ stops: [...stops, { id: nextId(stops), name: "", ...p, from: null, to: null }] }); }} />
            <p className="muted">{t.mapNote}</p>
          </div>
          <div className="rounds">
            {!none && plan?.rounds.map((r, i) => {
              const points = [planned.home, ...r.visits.map((v) => planned.stops.find((x) => x.id === v.id)!), ...(r.backKm > 0 ? [planned.home] : [])], links = mapLinks(points), title = t.driver(i + 1);
              return (
                <section key={i} className={`round l${i}`} aria-label={title}>
                  <h2>{title}</h2>
                  <p>{t.round(num(r.visits.length), num(Math.round(r.km)), clock(r.end))}</p>
                  <ol>
                    <li className="end"><time>{clock(planned.terms.start)}</time><i aria-hidden /><span>{home.name || t.home}</span></li>
                    {r.visits.map(visit)}
                    {r.backKm > 0 && <li className="end"><time>{clock(r.end)}</time><i aria-hidden /><span>{t.back}</span></li>}
                  </ol>
                  <div className="actions">
                    <a className="solid" href={`https://wa.me/?text=${encodeURIComponent(message(t, title, planned, r, nameOf))}`} target="_blank" rel="noreferrer">{t.send}</a>
                    {links.map((href, k) => <a key={k} className="line-button" href={href} target="_blank" rel="noreferrer">{links.length > 1 ? t.part(k + 1) : t.open}</a>)}
                  </div>
                </section>);
            })}
          </div>
        </div>

        <div className="edit">
          <div className="forms">
            <section>
              <label className="field"><span className="h2">{t.paste}</span>
                <textarea rows={4} value={text} placeholder={t.pasteHint} aria-describedby="paste-help" onChange={(e) => { setText(e.target.value); setUnread([]); setOver(0); }} /></label>
              <p id="paste-help" className="muted">{t.pasteHelp} {t.full(MAX_STOPS)}</p>
              {unread.length + over > 0 && <ul className="warn" role="alert">{over > 0 && <li>{t.over(over)}</li>}{unread.map((u, i) => <li key={i}>{t.unread[u.why](u.line)}</li>)}</ul>}
              <div className="actions">
                <button type="button" className="solid" disabled={!text.trim() || stops.length >= MAX_STOPS} onClick={addStops}>{t.add}</button>
                <button type="button" className="line-button" disabled={stops.length >= MAX_STOPS} aria-pressed={placing} onClick={() => { setPlacing(!placing); if (!placing) document.querySelector(".map")?.scrollIntoView({ block: "center" }); }}>{placing ? t.cancel : t.onMap}</button>
              </div>
            </section>
            <section aria-labelledby="h-round">
              <h2 id="h-round">{t.settings}</h2>
              <div className="fields">
                <label className="field"><span>{t.startName}</span><input value={home.name} maxLength={60} placeholder={t.home} onChange={(e) => act({ home: { ...home, name: e.target.value } })} /></label>
                <label className="field"><span>{t.startPlace}</span><input dir="ltr" value={homeText ?? `${home.lat}, ${home.lng}`} aria-invalid={homeBad} onBlur={() => { if (!homeBad) setHomeText(null); }}
                  onChange={(e) => { setHomeText(e.target.value); const p = readPlace(e.target.value); if (p) act({ home: { ...home, ...p } }); }} />{homeBad && <em role="alert">{t.place}</em>}</label>
                <NumberField label={t.minutes} value={terms.minutes} max={240} whole bad={t.bad} onChange={(n) => setTerms({ minutes: n ?? 0 })} />
                <NumberField label={t.speed} value={terms.speed} min={5} max={120} bad={t.bad} onChange={(n) => setTerms({ speed: n ?? 5 })} />
              </div>
              <label className="check"><input type="checkbox" checked={terms.back} onChange={(e) => setTerms({ back: e.target.checked })} />{t.returns}</label>
            </section>
          </div>

          <section aria-labelledby="h-stops">
            <h2 id="h-stops">{t.stops}</h2>
            {!none && (
              <ul className="stops">
                {stops.map((x) => (
                  <li key={x.id}>
                    <label className="field"><span>{t.stopName}</span><input value={x.name} maxLength={60} placeholder={t.unnamed(x.id)} onChange={(e) => edit(x.id, { name: e.target.value })} /></label>
                    {(["from", "to"] as const).map((k) => <label key={k} className="field"><span>{t[k]}</span><input type="time" value={x[k] === null ? "" : clock(x[k])} onChange={(e) => edit(x.id, { [k]: readTime(e.target.value) })} /></label>)}
                    <button type="button" className="quiet" aria-label={t.removeX(nameOf(x.id))} onClick={() => act({ stops: stops.filter((y) => y.id !== x.id) })}>{t.remove}</button>
                  </li>))}
              </ul>)}
            <div className="actions">
              {past.length > 0 && <button type="button" className="line-button" onClick={() => { set({ work: past[past.length - 1], example: false }); setPast(past.slice(0, -1)); setHomeText(null); }}>{t.undo}</button>}
              <button type="button" className="quiet" onClick={() => { act({ stops: [] }); setUnread([]); setOver(0); }}>{t.clear}</button>
              {!s.example && <button type="button" className="quiet" onClick={() => { setPast([...past.slice(-29), work]); set({ work: sample(lang), example: true }); setHomeText(null); }}>{t.example}</button>}
            </div>
          </section>
        </div>
      </main>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
