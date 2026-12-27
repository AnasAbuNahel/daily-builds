import type { ReactElement } from "react";
import type { T } from "./i18n";
import { hours, type Person, type Shift, type Team } from "./plan";

interface Props { t: (typeof T)["en"]; team: Team; dayName: (d: number) => string; onPeople: (p: Person[]) => void; onShifts: (s: Shift[]) => void; onRest: (n: number) => void }

const MAX_PEOPLE = 30;
const MAX_SHIFTS = 4;
const MAX_NEED = 15;
const RESTS = [0, 8, 9, 10, 11, 12, 13, 14];
const flip = (list: number[], x: number): number[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const upTo = (n: number, from = 0): ReactElement[] => Array.from({ length: n - from + 1 }, (_, i) => <option key={i} value={i + from}>{i + from}</option>);
const nextId = (list: { id: number }[]): number => Math.max(0, ...list.map((x) => x.id)) + 1;

export function Setup({ t, team, dayName, onPeople, onShifts, onRest }: Props): ReactElement {
  const { people, shifts, order } = team;
  const person = (id: number, change: Partial<Person>): void => onPeople(people.map((p) => (p.id === id ? { ...p, ...change } : p)));
  const shift = (id: number, change: Partial<Shift>): void => onShifts(shifts.map((x) => (x.id === id ? { ...x, ...change } : x)));
  const tag = (label: string, on: boolean, change: () => void): ReactElement => <label key={label} className="tag"><input type="checkbox" checked={on} onChange={change} /><span>{label}</span></label>;

  return (
    <div className="setup">
      <section aria-labelledby="h-shifts">
        <h2 id="h-shifts">{t.shifts}</h2>
        <ul>
          {shifts.map((x, i) => (
            <li key={x.id} className={`entry c${i}`}>
              <div className="row">
                <label className="grow"><span>{t.person}</span><input value={x.name} maxLength={24} onChange={(e) => shift(x.id, { name: e.target.value })} /></label>
                <label><span>{t.from}</span><input type="time" value={x.start} onChange={(e) => e.target.value && shift(x.id, { start: e.target.value })} /></label>
                <label><span>{t.to}</span><input type="time" value={x.end} onChange={(e) => e.target.value && shift(x.id, { end: e.target.value })} /></label>
              </div>
              <p className="muted">{t.length(String(Math.round(hours(x) * 100) / 100))}</p>
              <fieldset><legend>{t.people}</legend>
                <div className="needs">{order.map((d) => <label key={d}><span>{dayName(d)}</span><select value={x.need[d]} onChange={(e) => shift(x.id, { need: x.need.map((n, k) => (k === d ? Number(e.target.value) : n)) })}>{upTo(MAX_NEED)}</select></label>)}</div>
              </fieldset>
              <button type="button" className="quiet" aria-label={t.remove(x.name)} onClick={() => onShifts(shifts.filter((y) => y.id !== x.id))}>{t.remove("").trim()}</button>
            </li>))}
        </ul>
        {shifts.length < MAX_SHIFTS && <button type="button" className="line" onClick={() => onShifts([...shifts, { id: nextId(shifts), name: t.newShift, start: "09:00", end: "17:00", need: [1, 1, 1, 1, 1, 1, 1] }])}>{t.addShift}</button>}
        <label className="rest"><span>{t.rest}</span><select value={team.rest} onChange={(e) => onRest(Number(e.target.value))}>{RESTS.map((n) => <option key={n}>{n}</option>)}</select></label>
      </section>
      <section aria-labelledby="h-team">
        <h2 id="h-team">{t.team}</h2>
        <ul>
          {people.map((p) => (
            <li key={p.id} className="entry">
              <div className="row">
                <label className="grow"><span>{t.person}</span><input value={p.name} maxLength={30} onChange={(e) => person(p.id, { name: e.target.value })} /></label>
                <label><span>{t.max}</span><select value={p.max} onChange={(e) => person(p.id, { max: Number(e.target.value) })}>{upTo(7, 1)}</select></label>
              </div>
              <fieldset><legend>{t.offDays}</legend><div className="tags">{order.map((d) => tag(dayName(d), p.off.includes(d), () => person(p.id, { off: flip(p.off, d) })))}</div></fieldset>
              {shifts.length > 1 && <fieldset><legend>{t.works}</legend><div className="tags">{shifts.map((x) => tag(x.name, !p.not.includes(x.id), () => person(p.id, { not: flip(p.not, x.id) })))}</div></fieldset>}
              <button type="button" className="quiet" aria-label={t.remove(p.name)} onClick={() => onPeople(people.filter((q) => q.id !== p.id))}>{t.remove("").trim()}</button>
            </li>))}
        </ul>
        {people.length < MAX_PEOPLE && <button type="button" className="line" onClick={() => onPeople([...people, { id: nextId(people), name: t.newPerson, max: 5, off: [], not: [] }])}>{t.addPerson}</button>}
      </section>
    </div>
  );
}
