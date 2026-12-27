import { describe, expect, it } from "vitest";
import { message } from "./share";
import { coming, order, weekday } from "./week";
import { block, emptyWeek, gapHours, gaps, hours, load, plan, working, type Person, type Roster, type Shift, type Team } from "./plan";

const all = (n: number): number[] => Array.from({ length: 7 }, () => n);
const shift = (id: number, start: string, end: string, need: number | number[]): Shift => ({ id, name: `s${id}`, start, end, need: typeof need === "number" ? all(need) : need });
const person = (id: number, more: Partial<Person> = {}): Person => ({ id, name: `p${id}`, max: 6, off: [], not: [], ...more });
const team = (people: Person[], shifts: Shift[], more: Partial<Team> = {}): Team => ({ people, shifts, rest: 11, order: [0, 1, 2, 3, 4, 5, 6], ...more });
const early = shift(1, "08:00", "16:00", 1);
const late = shift(2, "16:00", "00:00", 1);
const night = shift(3, "23:00", "07:00", 1);
const missing = (t: Team, r: Roster): number => gaps(t, r).reduce((n, g) => n + g.missing, 0);
/** Every rule that a finished plan breaks. */
const broken = (t: Team, r: Roster): string[] => [
  ...t.people.flatMap((p) => t.order.flatMap((d) => { const s = t.shifts.find((x) => x.id === r[p.id][d]); const why = s && block(t, r, p, d, s); return why ? [`${p.name} ${d} ${why}`] : []; })),
  ...t.order.flatMap((d) => t.shifts.filter((s) => working(t, r, d, s.id).length > s.need[d]).map((s) => `too many ${d} ${s.name}`)),
];

describe("hours", () => {
  it("counts shifts that pass midnight", () => {
    expect([early, late, night].map(hours)).toEqual([8, 8, 8]);
    expect(hours(shift(4, "09:30", "14:00", 1))).toBe(4.5);
  });
  it("measures the rest between one day and the next", () => {
    expect(gapHours(late, early)).toBe(8);
    expect(gapHours(early, early)).toBe(16);
    expect(gapHours(night, late)).toBe(9);
  });
});

describe("rules", () => {
  it("gives the reason a person can't take a shift", () => {
    const p = person(1, { max: 2, off: [5], not: [3] });
    const t = team([p], [early, late, night]);
    const r: Roster = { 1: [2, null, null, 1, null, null, null] };
    expect(block(t, r, p, 5, early)).toBe("off");
    expect(block(t, r, p, 2, night)).toBe("cannot");
    expect(block(t, r, p, 3, late, true)).toBe("busy");
    expect(block(t, r, p, 1, early)).toBe("rest");
    expect(block(t, r, p, 2, late)).toBe("rest");
    expect(block(t, r, p, 6, late)).toBe("max");
    expect(block(t, r, p, 3, late)).toBeNull();
  });
  it("follows the order of the week, not the weekday numbers", () => {
    const p = person(1);
    const r: Roster = { 1: [null, null, null, null, null, null, 2] };
    expect(block(team([p], [early, late]), r, p, 0, early)).toBeNull();
    expect(block(team([p], [early, late], { order: [6, 0, 1, 2, 3, 4, 5] }), r, p, 0, early)).toBe("rest");
  });
  it("lists who is free for a gap and what stops the others", () => {
    const t = team([person(1), person(2, { off: [0] }), person(3)], [shift(1, "08:00", "16:00", [2, 0, 0, 0, 0, 0, 0])]);
    const [g, ...rest] = gaps(t, { 1: [1, ...emptyWeek().slice(1)], 2: emptyWeek(), 3: emptyWeek() });
    expect(rest).toEqual([]);
    expect([g.missing, g.free.map((p) => p.id), g.blocked.map((b) => [b.person.id, b.why])]).toEqual([1, [3], [[2, "off"]]]);
  });
});

describe("planning", () => {
  it("covers the week and shares the hours evenly", () => {
    const t = team([1, 2, 3, 4].map((id) => person(id)), [early, late]);
    const r = plan(t);
    expect(missing(t, r)).toBe(0);
    expect(broken(t, r)).toEqual([]);
    expect(t.people.map((p) => load(t, r, p).shifts).sort()).toEqual([3, 3, 4, 4]);
  });
  it("gives a part-timer a smaller share", () => {
    const t = team([person(1, { max: 6 }), person(2, { max: 6 }), person(3, { max: 2 })], [shift(1, "08:00", "16:00", 1)]);
    const r = plan(t);
    expect(t.people.map((p) => load(t, r, p).shifts)).toEqual([3, 3, 1]);
  });
  it("keeps pinned days and plans around them", () => {
    const t = team([1, 2, 3].map((id) => person(id)), [early, late]);
    const now: Roster = { 1: [2, ...emptyWeek().slice(1)], 2: emptyWeek(), 3: emptyWeek() };
    const r = plan(t, now, { 1: [true, true, false, false, false, false, false] });
    expect(r[1].slice(0, 2)).toEqual([2, null]);
    expect(missing(t, r)).toBe(0);
    expect(broken(t, r)).toEqual([]);
  });
  it("leaves as few places open as an exhaustive search does, and never breaks a rule", () => {
    let s = 11;
    const rnd = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; };
    for (let k = 0; k < 60; k += 1) {
      const need = (): number[] => all(0).map((_, d) => (d < 4 ? rnd(3) : 0));
      const shifts = [shift(1, "08:00", "16:00", need()), shift(2, "16:00", "00:00", need())];
      const t = team([1, 2, 3].map((id) => person(id, { max: 1 + rnd(4), off: rnd(2) ? [rnd(4)] : [], not: rnd(3) ? [] : [1 + rnd(2)] })), shifts);
      // Best possible: go day by day through every allowed combination, remembering each person's last shift and count.
      let states = new Map<string, number>([["0,0,0|0,0,0", 0]]);
      for (let d = 0; d < 4; d += 1) {
        const next = new Map<string, number>();
        for (const [key, open] of states) {
          const [last, used] = key.split("|").map((x) => x.split(",").map(Number));
          for (let c = 0; c < 27; c += 1) {
            const pick = [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9)];
            const fine = pick.every((x, i) => x === 0 || (!t.people[i].off.includes(d) && !t.people[i].not.includes(x) && !(last[i] === 2 && x === 1) && used[i] < t.people[i].max));
            const over = [1, 2].map((x) => shifts[x - 1].need[d] - pick.filter((y) => y === x).length);
            if (!fine || over.some((n) => n < 0)) continue;
            const id = `${pick.join()}|${used.map((u, i) => u + (pick[i] ? 1 : 0)).join()}`;
            next.set(id, Math.min(next.get(id) ?? Infinity, open + over[0] + over[1]));
          }
        }
        states = next;
      }
      const r = plan(t);
      expect(broken(t, r), `case ${k}`).toEqual([]);
      expect(missing(t, r), `case ${k}`).toBe(Math.min(...states.values()));
    }
  });
  it("copes with an empty team and with a big one", () => {
    expect(plan(team([], [early]))).toEqual({});
    expect(plan(team([person(1)], []))).toEqual({ 1: emptyWeek() });
    const t = team(Array.from({ length: 30 }, (_, i) => person(i + 1, { max: 5, off: [i % 7] })), [shift(1, "07:00", "15:00", 8), shift(2, "15:00", "23:00", 8), shift(3, "23:00", "07:00", 5)]);
    const start = performance.now();
    const r = plan(t);
    expect(performance.now() - start).toBeLessThan(3000);
    expect(broken(t, r)).toEqual([]);
    expect(missing(t, r)).toBe(0);
  });
});

describe("the week and the message", () => {
  it("finds the coming first day and keeps the order of days", () => {
    const sunday = Date.UTC(2026, 11, 27) / 86400000;
    expect(weekday(sunday)).toBe(0);
    expect([coming(sunday, 0), coming(sunday, 1), coming(sunday, 6)]).toEqual([sunday, sunday + 1, sunday + 6]);
    expect(order(sunday + 6)).toEqual([6, 0, 1, 2, 3, 4, 5]);
  });
  it("writes one line for each shift that has people, and skips empty days", () => {
    const t = team([person(1), person(2)], [early, late], { order: order(3) });
    const r: Roster = { 1: [1, null, null, null, null, null, null], 2: [1, 2, null, null, null, null, null] };
    expect(message(t, r, "Week", (i) => `day ${i}`, ", ").replace(/[\u2066\u2069]/g, "")).toBe("*Week*\n\n*day 0*\ns1 (08:00-16:00): p1, p2\n\n*day 1*\ns2 (16:00-00:00): p2");
  });
});
