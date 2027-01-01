import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import type { Text } from "./i18n";
import { isWorking, type Calendar, type Day, type Plan, type Task } from "./schedule";

interface Props {
  t: Text; tasks: Task[]; plan: Plan; calendar: Calendar; agreed: Day | null; today: Day; open: number | null;
  nameOf: (x: Task) => string; short: (d: Day) => string; tick: (d: Day) => string; onOpen: (id: number) => void; panel: (x: Task) => ReactNode;
}

/** The programme: one row for each task, with strips of tape on a strip of days. Everything is placed in per cent from the reading side, so it mirrors by itself. */
export function Chart({ t, tasks, plan, calendar, agreed, today, open, nameOf, short, tick, onOpen, panel }: Props): ReactElement {
  const scale = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  useEffect(() => {
    const el = scale.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const from = plan.start, to = Math.max(plan.end, agreed !== null && agreed - plan.end < 120 ? agreed : 0) + 2, all = to - from;
  const at = (d: Day): string => `${(((d - from) / all) * 100).toFixed(3)}%`;
  const box = (a: Day, b: Day): CSSProperties => ({ insetInlineStart: at(a), width: at(from + b - a) });
  // Days off in a row are drawn as one band.
  const bands: [Day, Day][] = [];
  for (let d = from; d < to; d++) if (!isWorking(d, calendar)) { const last = bands[bands.length - 1]; if (last && last[1] === d) last[1] = d + 1; else bands.push([d, d + 1]); }
  const weeks = [1, 2, 4, 8, 13, 26, 52].find((w) => ((w * 7) / all) * width >= 76) ?? 104;
  const ticks = Array.from({ length: Math.ceil(all / (weeks * 7)) }, (_, i) => from + i * weeks * 7).filter((d) => ((to - d) / all) * width > 60);
  const marks: { day: Day; label: string; kind: string }[] = [{ day: plan.end + 1, label: t.handover, kind: "end" }];
  if (agreed !== null && agreed >= from && agreed < to) marks.push({ day: agreed + 1, label: t.agreedMark, kind: "agreed" });
  if (today >= from && today < to) marks.push({ day: today, label: t.today, kind: "now" });
  // Each name hangs from its line on a row of its own, pointing into the chart, so names never run into each other.
  const inFirstHalf = (d: Day): boolean => (d - from) / all < 0.5;
  const names = [...marks.filter((m) => !inFirstHalf(m.day)).sort((a, b) => a.day - b.day), ...marks.filter((m) => inFirstHalf(m.day)).sort((a, b) => b.day - a.day)];

  return (
    <div className="chart">
      <div className="head"><span>{t.tasks}</span>
        <div className="scale" ref={scale}>{ticks.map((d) => <span key={d} style={{ insetInlineStart: at(d) }}>{tick(d)}</span>)}</div></div>
      <div className="body">
        <div className="back" aria-hidden>
          {bands.map(([a, b]) => <i key={a} className="band" style={box(a, b)} />)}
          {ticks.map((d) => <i key={d} className="week" style={{ insetInlineStart: at(d) }} />)}
          {marks.map((m) => <i key={m.kind} className={`mark ${m.kind}`} style={{ insetInlineStart: at(m.day) }} />)}
        </div>
        <ol>
          {tasks.map((x) => {
            const s = plan.slots.get(x.id), name = nameOf(x);
            if (!s) return null;
            const hot = s.slack === 0;
            return (
              <li key={x.id} className={open === x.id ? "open" : ""}>
                <button type="button" className="row" aria-expanded={open === x.id} onClick={() => onOpen(x.id)}>
                  <span className="who"><b>{name}</b><small>{x.crew}</small></span>
                  <span className="sr">{t.comma}{t.span(short(s.start), short(s.end))}{t.comma}{hot ? t.hot : t.slack(s.slack)}</span>
                  <span className={hot ? "track hot" : "track"} aria-hidden>
                    {x.wait > 0 && <i className="wait" style={box(s.end + 1, s.end + 1 + x.wait)} />}
                    <i className="tape" style={box(s.start, s.planned + 1)} />
                    {x.late > 0 && <i className="tape over" style={box(s.planned + 1, s.end + 1)} />}
                  </span>
                </button>
                {open === x.id && panel(x)}
              </li>);
          })}
        </ol>
      </div>
      <div className="foot" aria-hidden><span />
        <div className="scale" style={{ height: `${names.length * 1.6}rem` }}>{names.map((m, i) => <span key={m.kind} className={`name ${m.kind} ${inFirstHalf(m.day) ? "ahead" : ""}`} style={{ insetInlineStart: at(m.day), height: `${(i + 1) * 1.6}rem` }}><b>{m.label}</b></span>)}</div></div>
    </div>
  );
}
