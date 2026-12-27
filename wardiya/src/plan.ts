/** Days are weekday numbers, 0 for Sunday to 6 for Saturday. `order` lists them as they fall in the planned week. */
export interface Shift { id: number; name: string; start: string; end: string; need: number[] }
export interface Person { id: number; name: string; max: number; off: number[]; not: number[] }
export interface Team { people: Person[]; shifts: Shift[]; rest: number; order: number[] }
/** Shift id for each person and weekday, or null for a day without work. */
export type Roster = Record<number, (number | null)[]>;
export type Pins = Record<number, boolean[]>;
export type Block = "off" | "cannot" | "busy" | "max" | "rest";
export interface Gap { day: number; shift: Shift; missing: number; free: Person[]; blocked: { person: Person; why: Block }[] }

const minutes = (t: string): number => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
/** Length in hours. A shift that ends at or before its start runs into the next day. */
export const hours = (s: Shift): number => { const n = minutes(s.end) - minutes(s.start); return (n > 0 ? n : n + 1440) / 60; };
/** Hours between the end of one day's shift and the start of the next day's. */
export const gapHours = (a: Shift, b: Shift): number => (minutes(b.start) + 1440 - minutes(a.start)) / 60 - hours(a);
export const emptyWeek = (): null[] => Array.from({ length: 7 }, () => null);

/** Why a person can't take a shift on a day, or null if they can. What they do that day now is ignored unless `strict`. */
export function block(team: Team, roster: Roster, person: Person, day: number, shift: Shift, strict = false): Block | null {
  const week = roster[person.id] ?? emptyWeek();
  if (person.off.includes(day)) return "off";
  if (person.not.includes(shift.id)) return "cannot";
  if (strict && week[day] !== null) return "busy";
  const at = team.order.indexOf(day);
  const find = (i: number): Shift | undefined => (i < 0 || i > 6 ? undefined : team.shifts.find((s) => s.id === week[team.order[i]]));
  const before = find(at - 1);
  const after = find(at + 1);
  if ((before && gapHours(before, shift) < team.rest) || (after && gapHours(shift, after) < team.rest)) return "rest";
  if (week.filter((s, d) => s !== null && d !== day).length >= person.max) return "max";
  return null;
}

export const working = (team: Team, roster: Roster, day: number, shift: number): Person[] => team.people.filter((p) => roster[p.id]?.[day] === shift);

/** Every place still open, with who could take it and what stops the others. */
export function gaps(team: Team, roster: Roster): Gap[] {
  return team.order.flatMap((day) => team.shifts.flatMap((shift): Gap[] => {
    const missing = shift.need[day] - working(team, roster, day, shift.id).length;
    if (missing <= 0) return [];
    const others = team.people.filter((p) => roster[p.id]?.[day] !== shift.id).map((person) => ({ person, why: block(team, roster, person, day, shift, true) }));
    return [{ day, shift, missing, free: others.filter((o) => o.why === null).map((o) => o.person), blocked: others.flatMap((o) => (o.why ? [{ person: o.person, why: o.why }] : [])) }];
  }));
}

export const load = (team: Team, roster: Roster, person: Person): { shifts: number; hours: number } => {
  const mine = (roster[person.id] ?? []).flatMap((id) => team.shifts.filter((s) => s.id === id));
  return { shifts: mine.length, hours: mine.reduce((n, s) => n + hours(s), 0) };
};

const ROUNDS = 60000;
const GAP = 1000;

/** Plans the week: first as few open places as possible, then hours shared by how much each person may work. Pinned days stay as they are. */
export function plan(team: Team, current: Roster = {}, pins: Pins = {}): Roster {
  const { people, shifts, order } = team;
  const P = people.length;
  const S = shifts.length;
  const len = shifts.map(hours);
  const close = shifts.map((a) => shifts.map((b) => gapHours(a, b) < team.rest));
  const need = order.map((d) => shifts.map((s) => s.need[d]));
  const pinned = people.map((p) => order.map((d) => pins[p.id]?.[d] ?? false));
  const may = people.map((p) => order.map((d) => shifts.map((s) => !p.off.includes(d) && !p.not.includes(s.id))));
  const grid = people.map((p, i) => order.map((d, k) => (pinned[i][k] ? shifts.findIndex((s) => s.id === current[p.id]?.[d]) : -1)));
  const open = need.map((row, k) => row.map((n, s) => n - grid.filter((w) => w[k] === s).length));
  const count = grid.map((w) => w.filter((s) => s >= 0).length);
  const time = grid.map((w) => w.reduce((n, s) => n + (s >= 0 ? len[s] : 0), 0));
  const missing = (): number => open.flat().reduce((n, x) => n + Math.max(x, 0), 0);
  const uneven = (p: number): number => (time[p] * time[p]) / Math.max(people[p].max, 1) / 10;
  const put = (p: number, k: number, s: number): void => {
    const old = grid[p][k];
    if (old >= 0) { open[k][old] += 1; count[p] -= 1; time[p] -= len[old]; }
    if (s >= 0) { open[k][s] -= 1; count[p] += 1; time[p] += len[s]; }
    grid[p][k] = s;
  };

  let seed = 7;
  const random = (n: number): number => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const cost = (): number => missing() * GAP + people.reduce((n, _, p) => n + uneven(p), 0);
  let now = cost();
  let best = now;
  let kept = grid.map((w) => [...w]);
  if (P > 0 && S > 0) {
    for (let r = 0; r < ROUNDS; r += 1) {
      const p = random(P);
      const k = random(7);
      const s = random(S);
      if (pinned[p][k] || grid[p][k] === s || !may[p][k][s]) continue;
      const undo: [number, number, number][] = [];
      const set = (who: number, day: number, to: number): void => { undo.push([who, day, grid[who][day]]); put(who, day, to); };
      let ok = true;
      const drop = (day: number): void => { if (pinned[p][day]) ok = false; else set(p, day, -1); };
      // Taking a shift may push out whoever holds it, a neighbouring day that leaves too little rest, or one day too many.
      if (open[k][s] <= 0) {
        const holders = grid.flatMap((w, q) => (w[k] === s && !pinned[q][k] ? [q] : []));
        if (holders.length === 0) continue;
        const q = holders[random(holders.length)];
        const swap = grid[p][k];
        const fits = swap >= 0 && may[q][k][swap] && !(k > 0 && grid[q][k - 1] >= 0 && close[grid[q][k - 1]][swap]) && !(k < 6 && grid[q][k + 1] >= 0 && close[swap][grid[q][k + 1]]);
        set(q, k, fits ? swap : -1);
      }
      if (k > 0 && grid[p][k - 1] >= 0 && close[grid[p][k - 1]][s]) drop(k - 1);
      if (k < 6 && grid[p][k + 1] >= 0 && close[s][grid[p][k + 1]]) drop(k + 1);
      set(p, k, s);
      if (count[p] > people[p].max) {
        const days = grid[p].flatMap((x, d) => (x >= 0 && d !== k && !pinned[p][d] ? [d] : []));
        if (days.length === 0) ok = false;
        else drop(days[random(days.length)]);
      }
      const next = ok ? cost() : Infinity;
      const heat = 12 * (1 - r / ROUNDS) + 0.001;
      if (next <= now || Math.exp((now - next) / heat) * 10000 > random(10000)) {
        now = next;
        if (now < best - 1e-9) { best = now; kept = grid.map((w) => [...w]); }
      } else for (const [who, day, to] of undo.reverse()) put(who, day, to);
    }
  }
  return Object.fromEntries(people.map((p, i) => {
    const week: (number | null)[] = emptyWeek();
    order.forEach((d, k) => { week[d] = kept[i][k] >= 0 ? shifts[kept[i][k]].id : null; });
    return [p.id, week];
  }));
}
