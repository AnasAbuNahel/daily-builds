import { useEffect, useMemo, useState, type ReactElement } from "react";
import { T, type Lang } from "./i18n";
import { block, emptyWeek, gaps, load, plan, working, type Person, type Pins, type Roster, type Shift, type Team } from "./plan";
import { sample } from "./sample";
import { Setup } from "./Setup";
import { message } from "./share";
import { coming, order, today, toDate, weekday } from "./week";

const KEY = "wardiya";
const SITE = "https://anasabunahel.github.io/portfolio/";

interface Work { people: Person[]; shifts: Shift[]; rest: number; roster: Roster; pins: Pins; stale: boolean }
interface Saved extends Work { lang: Lang; dark: boolean; start: number; example: boolean }

const teamOf = (w: Pick<Work, "people" | "shifts" | "rest">, start: number): Team => ({ people: w.people, shifts: w.shifts, rest: w.rest, order: order(start) });
const demo = (lang: Lang, start: number): Work => { const base = { ...sample(lang), rest: 11 }; return { ...base, roster: plan(teamOf(base, start)), pins: {}, stale: false }; };
const read = (): Partial<Saved> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { return {}; }
};
function initial(): Saved {
  const s = read();
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  if (s.example === false && s.people && s.shifts) return { people: s.people, shifts: s.shifts, rest: s.rest ?? 11, roster: s.roster ?? {}, pins: s.pins ?? {}, stale: s.stale ?? false, start: s.start ?? coming(today(), 0), lang, dark, example: false };
  const start = coming(today(), 0);
  return { ...demo(lang, start), start, lang, dark, example: true };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Work[]>([]);
  const [shown, setShown] = useState(0);
  const [copied, setCopied] = useState(false);
  const { lang, dark, people, shifts, roster, pins, start } = s;
  const t = T[lang];
  const team = useMemo(() => teamOf({ people, shifts, rest: s.rest }, start), [people, shifts, s.rest, start]);
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Work>): void => { setPast([...past.slice(-19), { people, shifts, rest: s.rest, roster, pins, stale: s.stale }]); set({ ...change, example: false }); };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 1800); return () => clearTimeout(id); }, [copied]);

  const fmt = useMemo(() => {
    const make = (o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", { ...o, timeZone: "UTC" });
    return { name: make({ weekday: lang === "ar" ? "long" : "short" }), long: make({ weekday: "long" }), date: make({ day: "numeric", month: "short" }), full: make({ weekday: "long", day: "numeric", month: "long" }) };
  }, [lang]);
  const dateOf = (d: number): Date => toDate(start + team.order.indexOf(d));
  const nameOf = (d: number): string => fmt.name.format(dateOf(d));
  const longOf = (d: number): string => fmt.long.format(dateOf(d));
  const num = (n: number): string => String(Math.round(n * 10) / 10);

  const open = useMemo(() => gaps(team, roster), [team, roster]);
  const missing = open.reduce((n, g) => n + g.missing, 0);
  const cell = (p: Person, d: number): number | null => { const id = roster[p.id]?.[d] ?? null; return shifts.some((x) => x.id === id) ? id : null; };
  const trouble = (p: Person, d: number): string | null => {
    const shift = shifts.find((x) => x.id === cell(p, d));
    const why = shift && block(team, roster, p, d, shift);
    return why ? t.why[why] : null;
  };
  const broken = people.reduce((n, p) => n + team.order.filter((d) => trouble(p, d)).length, 0);
  const total = people.reduce((n, p) => n + load(team, roster, p).hours, 0);
  const ready = people.length > 0 && shifts.length > 0;
  const week = t.week(fmt.date.format(toDate(start)), fmt.date.format(toDate(start + 6)));

  const setDay = (p: Person, d: number, shift: number | null, pin: boolean): void => act({
    roster: { ...roster, [p.id]: (roster[p.id] ?? emptyWeek()).map((x, i) => (i === d ? shift : x)) },
    pins: { ...pins, [p.id]: Array.from({ length: 7 }, (_, i) => (i === d ? pin : pins[p.id]?.[i] ?? false)) },
  });
  const choose = (p: Person, d: number, value: string): void => (value === "unpin" ? setDay(p, d, cell(p, d), false) : setDay(p, d, value === "" ? null : Number(value), true));
  const copy = async (): Promise<void> => {
    const text = message(team, roster, week, (i) => fmt.full.format(toDate(start + i)), lang === "ar" ? "، " : ", ");
    try { await navigator.clipboard.writeText(text); } catch {
      const box = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    }
    setCopied(true);
  };
  const removed = <X extends { id: number }>(next: X[]): number[] => next.map((x) => x.id);

  return (
    <>
      <header className="bar">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="bar-tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? demo(to, start) : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>
      <main>
        <div className="answer">
          <div aria-live="polite">
            <h1>{!ready ? t.start : missing === 0 ? t.full : t.short(missing)}</h1>
            <p>{!ready ? t.startText : `${t.summary(people.length, num(total))}${broken ? ` ${t.broken(broken)}` : ""}`}</p>
            {ready && s.stale && <p className="note">{t.stale}</p>}
          </div>
          <div className="actions">
            {ready && <button type="button" className="solid" onClick={() => act({ roster: plan(team, roster, pins), stale: false })}>{t.plan}</button>}
            {ready && <button type="button" className="line" onClick={() => void copy()}>{copied ? t.copied : t.copy}</button>}
            {ready && <button type="button" className="line" onClick={() => window.print()}>{t.print}</button>}
            {past.length > 0 && <button type="button" className="quiet" onClick={() => { set({ ...past[past.length - 1], example: false }); setPast(past.slice(0, -1)); }}>{t.undo}</button>}
            {people.length + shifts.length > 0 ? <button type="button" className="quiet" onClick={() => act({ people: [], shifts: [], roster: {}, pins: {}, stale: false })}>{t.clear}</button>
              : <button type="button" className="line" onClick={() => { act({}); set({ ...demo(lang, start), example: true }); }}>{t.example}</button>}
          </div>
        </div>

        <div className="weekbar">
          <h2>{week}</h2>
          <div className="actions">
            <button type="button" className="quiet" onClick={() => set({ start: start - 7 })}>{t.prev}</button>
            <button type="button" className="quiet" onClick={() => set({ start: start + 7 })}>{t.next}</button>
            <label className="first"><span>{t.first}</span>
              <select value={weekday(start)} onChange={(e) => { const from = coming(start - 3, Number(e.target.value)); set({ start: from, stale: ready }); setShown(0); }}>
                {[6, 0, 1].map((d) => <option key={d} value={d}>{fmt.long.format(toDate(3 + d))}</option>)}
              </select></label>
          </div>
        </div>

        {ready && (
          <>
            <div className="days" role="group" aria-label={t.day}>
              {team.order.map((d, i) => <button key={d} type="button" aria-pressed={shown === i} onClick={() => setShown(i)}>{longOf(d)}{open.some((g) => g.day === d) && <span className="dot" />}</button>)}
            </div>
            <div className="sheet" data-shown={shown}>
              <table>
                <thead><tr><th scope="col">{t.person}</th>{team.order.map((d) => <th key={d} scope="col"><b>{nameOf(d)}</b><span>{fmt.date.format(dateOf(d))}</span></th>)}</tr></thead>
                <tbody>
                  {people.map((p) => {
                    const sum = load(team, roster, p);
                    return (
                      <tr key={p.id}>
                        <th scope="row"><b>{p.name}</b><span>{t.load(sum.shifts, num(sum.hours))}</span></th>
                        {team.order.map((d) => {
                          const now = cell(p, d);
                          const bad = trouble(p, d);
                          const pin = pins[p.id]?.[d] ?? false;
                          return (
                            <td key={d}>
                              <select className={`cell ${now === null ? "none" : `c${shifts.findIndex((x) => x.id === now)}`}${bad ? " bad" : ""}${pin ? " pin" : ""}`} value={now ?? ""} onChange={(e) => choose(p, d, e.target.value)}
                                aria-label={[p.name, longOf(d), pin && t.pinned, bad].filter(Boolean).join(lang === "ar" ? "، " : ", ")}>
                                <option value="">{p.off.includes(d) ? t.off : t.free}</option>
                                {shifts.map((x) => { const why = block(team, roster, p, d, x); return <option key={x.id} value={x.id}>{x.name}{why && x.id !== now ? ` (${t.why[why]})` : ""}</option>; })}
                                {pin && <option value="unpin">{t.unpin}</option>}
                              </select>
                              {bad && <span className="why">{bad}</span>}
                            </td>);
                        })}
                      </tr>);
                  })}
                </tbody>
                <tfoot>
                  {shifts.map((x, i) => (
                    <tr key={x.id}><th scope="row"><b><i className={`key c${i}`} />{x.name}</b><span><bdi dir="ltr">{x.start}-{x.end}</bdi></span></th>
                      {team.order.map((d) => { const have = working(team, roster, d, x.id).length; return <td key={d} className={have === x.need[d] ? "" : "short"}>{x.need[d] + have === 0 ? "" : t.need(have, x.need[d])}{have > x.need[d] && <span className="why">{t.over}</span>}</td>; })}
                    </tr>))}
                </tfoot>
              </table>
            </div>
            <p className="muted hint">{t.hint}</p>
            {open.length > 0 && (
              <section className="gaps" aria-labelledby="h-gaps">
                <h2 id="h-gaps">{t.gapsTitle}</h2>
                <ul>{open.map((g) => (
                  <li key={`${g.day}-${g.shift.id}`}>
                    <h3>{t.gap(g.shift.name, longOf(g.day), g.missing)}</h3>
                    {g.free.length > 0 && <p>{t.canTake}: <span className="actions">{g.free.map((p) => <button key={p.id} type="button" className="line" onClick={() => setDay(p, g.day, g.shift.id, true)}>{p.name}</button>)}</span></p>}
                    {g.free.length === 0 && <p>{t.nobody}.</p>}
                    <dl>{(["max", "rest", "off", "busy", "cannot"] as const).map((why) => { const who = g.blocked.filter((b) => b.why === why); return who.length > 0 && <div key={why}><dt>{t.why[why]}</dt><dd>{who.map((b) => b.person.name).join(lang === "ar" ? "، " : ", ")}</dd></div>; })}</dl>
                  </li>))}
                </ul>
              </section>)}
          </>)}
        <Setup t={t} team={team} dayName={nameOf} onRest={(rest) => act({ rest, stale: ready })}
          onPeople={(next) => act({ people: next, stale: next.length > 0, ...(next.length < people.length ? { roster: Object.fromEntries(removed(next).map((id) => [id, roster[id] ?? emptyWeek()])) } : {}) })}
          onShifts={(next) => act({ shifts: next, stale: next.length > 0, ...(next.length < shifts.length ? {
            roster: Object.fromEntries(people.map((p) => [p.id, (roster[p.id] ?? emptyWeek()).map((x) => (x !== null && removed(next).includes(x) ? x : null))])),
            people: people.map((p) => ({ ...p, not: p.not.filter((x) => removed(next).includes(x)) })) } : {}) })} />
      </main>
      <footer><p>{t.footer} {t.limit}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}
