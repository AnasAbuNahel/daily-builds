import { useEffect, useRef, useState, type ReactElement } from "react";
import { Chart } from "./Chart";
import { dates, T, type Lang } from "./i18n";
import { NumberField } from "./NumberField";
import { followers, MAX_TASKS, plan as makePlan, toDay, workingDays, type Task } from "./schedule";
import { calendarOf, crewsOf, emptyProject, message, sample, todayIso, type Project } from "./work";

const KEY = "tasleem";
const SITE = "https://anasabunahel.github.io/portfolio/";

interface Saved { project: Project; lang: Lang; dark: boolean; example: boolean }

function initial(): Saved {
  let s: Partial<Saved> = {};
  try { s = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { /* unreadable: start fresh */ }
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const dark = s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
  const mine = s.example === false && Array.isArray(s.project?.tasks);
  return { lang, dark, example: !mine, project: mine && s.project ? s.project : sample(lang) };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Project[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const fresh = useRef(false);
  const { lang, dark, project } = s;
  const { tasks } = project;
  const t = T[lang], date = dates(lang);
  const set = (change: Partial<Saved>): void => setS((old) => ({ ...old, ...change }));
  const act = (change: Partial<Project>): void => { setPast([...past.slice(-29), project]); set({ example: false, project: { ...project, ...change } }); };
  const edit = (id: number, change: Partial<Task>): void => act({ tasks: tasks.map((x) => (x.id === id ? { ...x, ...change } : x)) });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: the work lasts for this visit */ } }, [s]);

  const calendar = calendarOf(project), plan = makePlan(tasks, calendar), agreed = toDay(project.agreed), none = tasks.length === 0;
  const gap = agreed === null ? null : workingDays(agreed, plan.end, calendar);
  // A handover on a day off next to the agreed date is still a different day.
  const verdict = gap === null || agreed === null ? t.noDate : agreed === plan.end ? t.onDate : plan.end > agreed ? t.behind(Math.max(1, gap)) : t.ahead(Math.max(1, -gap));
  const nameOf = (x: Task): string => x.name.trim() || t.unnamed(x.id);
  const span = (x: Task): string => { const r = plan.slots.get(x.id)!; return r.start === r.end ? date.short(r.start) : t.span(date.short(r.start), date.short(r.end)); };
  const crews = crewsOf(tasks, plan);

  const add = (): void => {
    const id = Math.max(0, ...tasks.map((x) => x.id)) + 1, last = tasks[tasks.length - 1];
    fresh.current = true;
    act({ tasks: [...tasks, { id, name: "", crew: "", days: 1, late: 0, wait: 0, after: last ? [last.id] : [] }] });
    setOpen(id);
  };
  const swap = (p: Project, example: boolean): void => { setPast([...past.slice(-29), project]); set({ project: p, example }); setOpen(null); };

  const panel = (x: Task): ReactElement => {
    const slot = plan.slots.get(x.id)!, later = followers(tasks, x.id), could = tasks.filter((y) => y.id !== x.id && !later.has(y.id));
    const cost = x.late > 0 ? workingDays(makePlan(tasks.map((y) => (y.id === x.id ? { ...y, late: 0 } : y)), calendar).end, plan.end, calendar) : 0;
    return (
      <div className="panel">
        <p className="effect"><bdi>{span(x)}</bdi>{t.comma}<b className={slot.slack === 0 ? "hot-text" : ""}>{slot.slack === 0 ? t.hot : t.slack(slot.slack)}</b>{x.late > 0 && <span>{cost > 0 ? t.costs(cost) : t.free}</span>}</p>
        <div className="fields">
          <label className="field wide"><span>{t.taskName}</span><input value={x.name} maxLength={60} placeholder={t.unnamed(x.id)} ref={(el) => { if (el && fresh.current) { fresh.current = false; el.focus(); } }} onChange={(e) => edit(x.id, { name: e.target.value })} /></label>
          <label className="field wide"><span>{t.crew}</span><input value={x.crew} maxLength={40} list="crews" onChange={(e) => edit(x.id, { crew: e.target.value })} /></label>
          <NumberField label={t.days} value={x.days} min={1} max={400} whole bad={t.bad} onChange={(n) => edit(x.id, { days: n ?? 1 })} />
          <NumberField label={t.late} value={x.late} max={400} whole bad={t.bad} onChange={(n) => edit(x.id, { late: n ?? 0 })} />
          <NumberField label={t.wait} value={x.wait} max={400} whole bad={t.bad} onChange={(n) => edit(x.id, { wait: n ?? 0 })} />
        </div>
        <fieldset><legend>{t.after}</legend>
          {could.length === 0 ? <p className="muted">{t.afterNone}</p> : could.map((y) => (
            <label key={y.id} className="check"><input type="checkbox" checked={x.after.includes(y.id)} onChange={(e) => edit(x.id, { after: e.target.checked ? [...x.after, y.id] : x.after.filter((a) => a !== y.id) })} />{nameOf(y)}</label>))}
        </fieldset>
        <div className="actions">
          <button type="button" className="solid" onClick={() => setOpen(null)}>{t.close}</button>
          {/* What waited for this task now waits for whatever came before it. */}
          <button type="button" className="quiet" onClick={() => { act({ tasks: tasks.filter((y) => y.id !== x.id).map((y) => (y.after.includes(x.id) ? { ...y, after: [...new Set([...y.after.filter((a) => a !== x.id), ...x.after])] } : y)) }); setOpen(null); }}>{t.remove}</button>
        </div>
      </div>);
  };

  return (
    <>
      <header className="top">
        <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
        <div className="tools">
          <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; set({ lang: to, ...(s.example ? { project: sample(to) } : {}) }); }}>{t.lang}</button>
          <button type="button" className="quiet" onClick={() => set({ dark: !dark })}>{dark ? t.light : t.dark}</button>
        </div>
      </header>

      <main>
        <div className="answer">
          <div aria-live="polite">
            {project.name.trim() && <p className="project">{project.name}</p>}
            <h1>{none ? t.empty : t.headline(date.full(plan.end))}</h1>
            {!none && <p className="lead">{verdict}</p>}
          </div>
          <div className="dials">
            <label className="field"><span>{t.starts}</span><input type="date" value={project.start} onChange={(e) => { if (toDay(e.target.value) !== null) act({ start: e.target.value }); }} /></label>
            <label className="field"><span>{t.agreed}</span><input type="date" value={project.agreed} onChange={(e) => act({ agreed: e.target.value })} /></label>
          </div>
        </div>

        {!none && <>
          <Chart t={t} tasks={tasks} plan={plan} calendar={calendar} agreed={agreed} today={toDay(todayIso())!} open={open} nameOf={nameOf} short={date.short} tick={date.tick} onOpen={(id) => setOpen(open === id ? null : id)} panel={panel} />
          <ul className="legend">{([["tape hot", t.legendHot], ["tape", t.legendFree], ["tape over", t.legendLate], ["wait", t.legendWait], ["band", t.legendOff]] as const).map(([c, label]) => <li key={c}><i className={c} />{label}</li>)}</ul>
        </>}
        <datalist id="crews">{crews.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        <div className="actions main">
          <button type="button" className="solid" disabled={tasks.length >= MAX_TASKS} onClick={add}>{t.add}</button>
          {past.length > 0 && <button type="button" className="line" onClick={() => { set({ project: past[past.length - 1], example: false }); setPast(past.slice(0, -1)); setOpen(null); }}>{t.undo}</button>}
          {tasks.length > 1 && <button type="button" className="line" onClick={() => act({ tasks: [...tasks].sort((a, b) => plan.slots.get(a.id)!.start - plan.slots.get(b.id)!.start) })}>{t.sort}</button>}
          {!none && <button type="button" className="line" onClick={() => window.print()}>{t.print}</button>}
          <button type="button" className="quiet" onClick={() => swap(emptyProject(), false)}>{t.clear}</button>
          {!s.example && <button type="button" className="quiet" onClick={() => swap(sample(lang), true)}>{t.example}</button>}
          {tasks.length >= MAX_TASKS && <p className="muted">{t.full(MAX_TASKS)}</p>}
        </div>

        <div className="more">
          {crews.length > 0 && (
            <section aria-labelledby="h-crews">
              <h2 id="h-crews">{t.crews}</h2><p className="muted">{t.crewsHelp}</p>
              <ul className="crews">{crews.map((c) => (
                <li key={c.name}>
                  <h3>{c.name}</h3>
                  <ul>{c.tasks.map((x) => <li key={x.id}><span>{nameOf(x)}</span><bdi>{span(x)}</bdi></li>)}</ul>
                  <a className="line" aria-label={t.sendTo(c.name)} href={`https://wa.me/?text=${encodeURIComponent(message(t, project.name, c, (x) => `${nameOf(x)}: ${span(x)}`))}`} target="_blank" rel="noreferrer">{t.send}</a>
                </li>))}</ul>
            </section>)}
          <section className="setup" aria-labelledby="h-project">
            <h2 id="h-project">{t.project}</h2>
            <label className="field"><span>{t.projectName}</span><input value={project.name} maxLength={60} onChange={(e) => act({ name: e.target.value })} /></label>
            <fieldset><legend>{t.weekend}</legend>
              {/* 3 January 2027 is a Sunday. At least one day has to be left for work. */}
              {[0, 1, 2, 3, 4, 5, 6].map((d) => { const on = project.weekend.includes(d); return <label key={d} className="check"><input type="checkbox" checked={on} disabled={!on && project.weekend.length >= 6} onChange={() => act({ weekend: on ? project.weekend.filter((w) => w !== d) : [...project.weekend, d] })} />{date.weekday(toDay("2027-01-03")! + d)}</label>; })}
            </fieldset>
            <div className="offs">
              <OffDay label={t.addOff} title={t.off} onAdd={(iso) => { if (!project.off.includes(iso)) act({ off: [...project.off, iso].sort() }); }} />
              {project.off.length > 0 && <ul>{project.off.map((iso) => <li key={iso}>{date.full(toDay(iso)!)}<button type="button" className="quiet" aria-label={t.removeOff(date.full(toDay(iso)!))} onClick={() => act({ off: project.off.filter((o) => o !== iso) })}>×</button></li>)}</ul>}
            </div>
          </section>
        </div>
      </main>
      <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
    </>
  );
}

/** A date box with its own button, as browsers report a date while it is still being typed. */
function OffDay({ title, label, onAdd }: { title: string; label: string; onAdd: (iso: string) => void }): ReactElement {
  const [iso, setIso] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (toDay(iso) !== null) { onAdd(iso); setIso(""); } }}>
      <label className="field"><span>{title}</span><input type="date" value={iso} onChange={(e) => setIso(e.target.value)} /></label>
      <button type="submit" className="line" disabled={!iso}>{label}</button>
    </form>
  );
}
