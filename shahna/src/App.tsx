import { useEffect, useMemo, useState, type ReactElement } from "react";
import { lookAt } from "./colors";
import { Drawing, Face } from "./Draw";
import { T, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { contents, litres, MAX_LOADS, OFF_CENTRE, type Carton, type Load } from "./pack";
import { usePlans } from "./planner";
import { blank, boxOf, MAX_KINDS, message, newCarton, sample, SIZES, type Own, type Work } from "./work";

const KEY = "shahna";
const SITE = "https://anasabunahel.github.io/portfolio/";

interface Saved { work: Work; lang: Lang; dark: boolean; example: boolean }

function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.work?.cartons);
  return { lang, dark, example: !mine, work: mine && s.work ? s.work : sample(lang) };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const [view, setView] = useState<{ load: number; step: number | null }>({ load: 0, step: null });
  const [playing, setPlaying] = useState(false);
  const { lang, dark, work } = s;
  const { cartons, size } = work;
  const t = T[lang];
  const { result, busy } = usePlans(work);
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Work>): void => { setPast([...past.slice(-29), work]); set({ example: false, work: { ...work, ...change } }); };
  const show = (load: number, step: number | null): void => { setPlaying(false); setView({ load, step }); };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const locale = lang === "ar" ? "ar-u-nu-latn" : "en";
  const num = (n: number, digits = 0): string => n.toLocaleString(locale, { maximumFractionDigits: digits });
  const percent = (n: number): string => n.toLocaleString(locale, { style: "percent" });
  const looks = useMemo(() => new Map(cartons.map((c, i) => [c.id, lookAt(i)])), [cartons]);
  const nameOf = (id: number): string => cartons.find((c) => c.id === id)?.name.trim() || t.unnamed(looks.get(id)?.letter ?? "");

  const plan = result?.plans[size] ?? null, box = result?.boxes[size] ?? boxOf(work, size), loads = plan?.loads ?? [];
  const at = Math.min(view.load, Math.max(0, loads.length - 1)), load: Load | null = loads[at] ?? null;
  const all = load?.steps.length ?? 0, upTo = Math.min(view.step ?? all, all);
  const step = load?.steps[upTo - 1];
  const wallNo = 1 + (load?.steps.slice(0, Math.max(0, upTo - 1)).reduce((n, x) => n + x.times, 0) ?? 0);
  const shownCount = load?.steps.slice(0, upTo).reduce((n, x) => n + contents(x).reduce((m, c) => m + c.n, 0), 0) ?? 0;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setView((v) => ({ ...v, step: Math.min(all, (v.step ?? 0) + 1) })), 650);
    return () => clearInterval(timer);
  }, [playing, all]);
  useEffect(() => { if (playing && view.step !== null && view.step >= all) setPlaying(false); }, [playing, view.step, all]);

  const total = cartons.reduce((n, c) => n + c.qty, 0);
  const headline = !plan ? t.working : total === 0 ? t.empty : plan.left > 0 && loads.length >= MAX_LOADS ? t.tooMany(MAX_LOADS) : loads.length === 0 ? t.none : plan.refused.length > 0 ? t.partly : t.need(loads.length, size);
  const off = load ? load.centre - 0.5 : 0, side = off < 0 ? "front" : "doors";
  const edit = (id: number, change: Partial<Carton>): void => act({ cartons: cartons.map((c) => (c.id === id ? { ...c, ...change } : c)) });
  const setOwn = (change: Partial<Own>): void => act({ own: { ...work.own, ...change } });

  return (
    <>
      <header className="top">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? { work: { ...sample(to), size } } : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>

      <main>
        <section className="ask">
          <div aria-live="polite" aria-busy={busy}>
            <h1>{headline}</h1>
            <p className="lead">{t.lead(num(total), num(cartons.reduce((n, c) => n + litres(c) * c.qty, 0) / 1000, 1), num(cartons.reduce((n, c) => n + c.kg * c.qty, 0)))}</p>
            {plan?.refused.map((r) => <p key={r.id} className="warn">{t.refused[r.reason](nameOf(r.id))}</p>)}
          </div>
          <fieldset className="sizes">
            <legend className="sr">{t.choose}</legend>
            {SIZES.map((k) => {
              const p = result?.plans[k];
              return (
                <label key={k}><input type="radio" name="size" checked={size === k} onChange={() => { set({ work: { ...work, size: k } }); show(0, null); }} />
                  <b>{t.sizes[k]}</b><span>{!p || total === 0 ? "\u00a0" : p.refused.length > 0 && p.loads.length === 0 ? t.cannot : p.left > 0 ? t.more(MAX_LOADS) : t.takes(p.loads.length, k)}</span></label>);
            })}
          </fieldset>
        </section>

        <section className="yard" aria-label={t.step}>
          {loads.length > 1 && (
            <div className="loads">{loads.map((_, i) => <button key={i} type="button" aria-pressed={i === at} onClick={() => show(i, null)}>{t.containerN(i + 1, size)}</button>)}</div>)}
          <Drawing box={box} load={load} upTo={upTo} looks={looks} label={t.drawing(num(shownCount))} />
          {load && all > 0 && (
            <div className="player">
              <button type="button" className="solid" onClick={() => { if (playing) setPlaying(false); else { setView({ load: at, step: upTo >= all ? 0 : upTo }); setPlaying(true); } }}>{playing ? t.stop : t.play}</button>
              <button type="button" className="line" disabled={upTo <= 1} onClick={() => show(at, upTo - 1)}>{t.back}</button>
              <input type="range" min={1} max={all} value={Math.max(1, upTo)} aria-label={t.step} aria-valuetext={t.stepOf(upTo, all)} onChange={(e) => show(at, Number(e.target.value))} />
              <button type="button" className="line" disabled={upTo >= all} onClick={() => show(at, upTo + 1)}>{t.next}</button>
              <span className="count">{t.stepOf(upTo, all)}</span>
            </div>)}
        </section>

        {load && (
          <dl className="facts">
            <div><dt>{t.volume}</dt><dd>{percent((load.volume * 1e6) / (box.l * box.w * box.h))}</dd></div>
            <div><dt>{t.weight}</dt><dd>{t.of(num(load.kg), `${num(box.maxKg)} ${lang === "ar" ? "كجم" : "kg"}`)}</dd></div>
            <div><dt>{t.free}</dt><dd>{num((box.l - load.used) / 100, 2)} {lang === "ar" ? "م" : "m"}</dd></div>
            <div><dt>{t.balance}</dt><dd>{Math.abs(off) <= OFF_CENTRE ? t.centred : t.towards(side, percent(Math.abs(off)))}</dd></div>
            {Math.abs(off) > OFF_CENTRE && <p className="warn">{side === "front" ? t.offFront : t.offDoors}</p>}
          </dl>)}

        <div className="work">
          <section aria-labelledby="h-cartons">
            <h2 id="h-cartons">{t.cartons}</h2>
            <ul className="cartons">
              {cartons.map((c) => {
                const look = looks.get(c.id)!;
                return (
                  <li key={c.id}>
                    <span className="tag" style={{ background: look.fill, color: look.ink }}>{look.letter}</span>
                    <label className="field name"><span>{t.itemName}</span><input value={c.name} maxLength={40} placeholder={t.unnamed(look.letter)} onChange={(e) => edit(c.id, { name: e.target.value })} /></label>
                    <div className="nums">
                      {(["l", "w", "h"] as const).map((k) => <NumberField key={k} label={t[k]} value={c[k]} min={1} max={1500} bad={t.bad} onChange={(n) => edit(c.id, { [k]: n ?? 1 })} />)}
                      <NumberField label={t.kg} value={c.kg} max={30000} bad={t.bad} onChange={(n) => edit(c.id, { kg: n ?? 0 })} />
                      <NumberField label={t.qty} value={c.qty} max={20000} whole bad={t.bad} onChange={(n) => edit(c.id, { qty: n ?? 0 })} />
                    </div>
                    <div className="rules">
                      <label><input type="checkbox" checked={c.upright} onChange={(e) => edit(c.id, { upright: e.target.checked })} />{t.upright}</label>
                      <label><input type="checkbox" checked={c.top} onChange={(e) => edit(c.id, { top: e.target.checked })} />{t.top}</label>
                      <button type="button" className="quiet" aria-label={t.removeX(nameOf(c.id))} onClick={() => act({ cartons: cartons.filter((x) => x.id !== c.id) })}>{t.remove}</button>
                    </div>
                  </li>);
              })}
            </ul>
            <div className="actions">
              {cartons.length < MAX_KINDS && <button type="button" className="line" onClick={() => act({ cartons: [...cartons, newCarton(cartons)] })}>{t.add}</button>}
              {past.length > 0 && <button type="button" className="quiet" onClick={() => { set({ work: past[past.length - 1], example: false }); setPast(past.slice(0, -1)); }}>{t.undo}</button>}
              <button type="button" className="quiet" onClick={() => { act(blank(work)); show(0, null); }}>{t.clear}</button>
              {!s.example && <button type="button" className="quiet" onClick={() => { setPast([...past.slice(-29), work]); set({ work: sample(lang), example: true }); show(0, null); }}>{t.example}</button>}
            </div>
            <details>
              <summary>{t.shipment}</summary>
              <div className="fields">
                <label className="field"><span>{t.ref}</span><input value={work.ref} maxLength={50} onChange={(e) => act({ ref: e.target.value })} /></label>
                <NumberField label={t.limit} value={work.limit} optional min={1} max={60000} hint={num(boxOf({ ...work, limit: null }, size === "own" ? "hc40" : size).maxKg)} bad={t.bad} onChange={(n) => act({ limit: n })} />
                <NumberField label={t.ownL} value={work.own.l} min={50} max={1800} bad={t.bad} onChange={(n) => setOwn({ l: n ?? 50 })} />
                <NumberField label={t.ownW} value={work.own.w} min={50} max={400} bad={t.bad} onChange={(n) => setOwn({ w: n ?? 50 })} />
                <NumberField label={t.ownH} value={work.own.h} min={50} max={400} bad={t.bad} onChange={(n) => setOwn({ h: n ?? 50 })} />
                <NumberField label={t.ownKg} value={work.own.maxKg} min={1} max={60000} bad={t.bad} onChange={(n) => setOwn({ maxKg: n ?? 1 })} />
              </div>
              <p className="muted">{t.limitNote}</p>
            </details>
          </section>

          {load && step && plan && (
            <section className="now" aria-labelledby="h-wall">
              <h2 id="h-wall">{t.walls(wallNo, step.times)}</h2>
              <Face box={box} step={step} looks={looks} label={t.face} />
              <p className="muted">{t.face}. {step.times > 1 && t.each(step.times)}</p>
              <ol className="put" aria-label={t.order}>{contents(step).map((c) => <li key={c.id}><span className="tag" style={{ background: looks.get(c.id)?.fill, color: looks.get(c.id)?.ink }}>{looks.get(c.id)?.letter}</span><span>{nameOf(c.id)}</span><b>{num(c.n)}</b></li>)}</ol>
              <div className="actions">
                <button type="button" className="solid" onClick={() => window.print()}>{t.print}</button>
                <a className="line" href={`https://wa.me/?text=${encodeURIComponent(message(t, work, plan, nameOf))}`} target="_blank" rel="noreferrer">{t.send}</a>
              </div>
            </section>)}
        </div>
      </main>

      <section className="paper" aria-hidden>
        {loads.map((x, i) => {
          let wall = 1;
          return (
            <article key={i}>
              <h1>{[t.sheet, work.ref].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</h1>
              <p><bdi>{t.sizes[size]}</bdi>{loads.length > 1 && <>{t.comma}<bdi>{t.containerN(i + 1, size)}</bdi></>}{t.comma}<bdi>{t.of(num(x.kg), `${num(box.maxKg)} ${lang === "ar" ? "كجم" : "kg"}`)}</bdi></p>
              <Drawing box={box} load={x} upTo={x.steps.length} looks={looks} label="" />
              <div className="sheet">{x.steps.map((st, k) => {
                const from = wall;
                wall += st.times;
                return <div key={k}><b>{t.walls(from, st.times)}</b><Face box={box} step={st} looks={looks} label="" /><ul>{contents(st).map((c) => <li key={c.id}>{looks.get(c.id)?.letter}: {nameOf(c.id)} × {num(c.n)}</li>)}</ul></div>;
              })}</div>
            </article>);
        })}
      </section>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
