import { describe, expect, it } from "vitest";
import { dates as inWords, T } from "./i18n";
import { followers, isWorking, plan, toDay, toIso, weekday, workingDays, type Calendar, type Task } from "./schedule";
import { calendarOf, crewsOf, message, sample } from "./work";

const day = (iso: string): number => toDay(iso)!;
// Sunday 10 January 2027, with Fridays off.
const cal: Calendar = { start: day("2027-01-10"), weekend: [5], off: [] };
const task = (id: number, days: number, after: number[] = [], more: Partial<Task> = {}): Task => ({ id, name: `T${id}`, crew: "", days, late: 0, wait: 0, after, ...more });
const dates = (tasks: Task[], c = cal): string[] => [...plan(tasks, c).slots.values()].sort((a, b) => a.id - b.id).map((s) => `${toIso(s.start)} ${toIso(s.end)}`);

let seed = 7;
const roll = (n: number): number => { seed = (seed * 48271) % 2147483647; return seed % n; };
const someTasks = (n: number): Task[] => Array.from({ length: n }, (_, i) => task(i + 1, 1 + roll(6), Array.from({ length: i }, (_, k) => k + 1).filter(() => roll(4) === 0), { wait: roll(4) === 0 ? roll(8) : 0, late: roll(5) === 0 ? roll(4) : 0 }));
const calendars: Calendar[] = [cal, { ...cal, weekend: [5, 6] }, { ...cal, weekend: [0, 6], off: [day("2027-01-20"), day("2027-01-21"), day("2027-02-02")] }, { ...cal, weekend: [] }];

describe("days", () => {
  it("reads and writes dates, and knows the weekday", () => {
    expect(toIso(day("2028-02-29"))).toBe("2028-02-29");
    expect(weekday(day("2027-01-10"))).toBe(0);
    expect(weekday(day("2027-01-15"))).toBe(5);
    expect(toDay("")).toBeNull();
    expect(toDay("2027-13-01")).toBeNull();
  });
  it("counts working days both ways", () => {
    expect(workingDays(day("2027-01-14"), day("2027-01-16"), cal)).toBe(1);
    expect(workingDays(day("2027-01-16"), day("2027-01-14"), cal)).toBe(-1);
    expect(workingDays(day("2027-01-10"), day("2027-01-10"), cal)).toBe(0);
  });
});

describe("plan", () => {
  it("skips weekends and other days off", () => {
    expect(dates([task(1, 6)])).toEqual(["2027-01-10 2027-01-16"]);
    expect(dates([task(1, 6)], { ...cal, off: [day("2027-01-12")] })).toEqual(["2027-01-10 2027-01-17"]);
  });
  it("starts on the first working day when the start is a day off", () => {
    expect(dates([task(1, 1)], { ...cal, start: day("2027-01-15") })).toEqual(["2027-01-16 2027-01-16"]);
  });
  it("starts a task when the last of those before it is finished", () => {
    expect(dates([task(1, 2), task(2, 4), task(3, 1, [1, 2])])[2]).toBe("2027-01-14 2027-01-14");
  });
  it("counts waiting in calendar days, weekends included", () => {
    expect(dates([task(1, 3, [], { wait: 5 }), task(2, 1, [1])])[1]).toBe("2027-01-18 2027-01-18");
  });
  it("adds the days a task runs over, and remembers the planned end", () => {
    const p = plan([task(1, 2, [], { late: 3 }), task(2, 1, [1])], cal);
    expect(toIso(p.slots.get(1)!.planned)).toBe("2027-01-11");
    expect(toIso(p.slots.get(1)!.end)).toBe("2027-01-14");
    expect(toIso(p.end)).toBe("2027-01-16");
  });
  it("finds the tasks that hold up the handover", () => {
    const p = plan([task(1, 2), task(2, 5, [1]), task(3, 2, [1]), task(4, 1, [2, 3])], cal);
    expect([1, 2, 3, 4].map((i) => p.slots.get(i)!.slack)).toEqual([0, 0, 3, 0]);
  });
  it("gets every slack right on 200 made-up projects: that many days late is free, one more is not", () => {
    for (let i = 0; i < 200; i++) {
      const c = calendars[i % calendars.length], tasks = someTasks(3 + roll(10)), p = plan(tasks, c);
      for (const t of tasks) {
        const slack = p.slots.get(t.id)!.slack, late = (n: number): number => plan(tasks.map((x) => (x.id === t.id ? { ...x, late: x.late + n } : x)), c).end;
        expect(slack).toBeGreaterThanOrEqual(0);
        expect(late(slack)).toBe(p.end);
        expect(late(slack + 1)).toBeGreaterThan(p.end);
      }
    }
  });
  it("never works on a day off, and never starts before its turn", () => {
    for (let i = 0; i < 100; i++) {
      const c = calendars[i % calendars.length], tasks = someTasks(12), p = plan(tasks, c);
      for (const t of tasks) {
        const s = p.slots.get(t.id)!;
        expect(isWorking(s.start, c) && isWorking(s.end, c)).toBe(true);
        expect(workingDays(s.start, s.end, c)).toBe(t.days + t.late - 1);
        for (const a of t.after) expect(s.start).toBeGreaterThan(p.slots.get(a)!.end + tasks.find((x) => x.id === a)!.wait);
      }
    }
  });
  it("copes with no tasks, missing ones and loops", () => {
    expect(plan([], cal).end).toBe(cal.start);
    expect(dates([task(1, 1, [99])])).toEqual(["2027-01-10 2027-01-10"]);
    expect(plan([task(1, 1, [2]), task(2, 1, [1]), task(3, 1)], cal).slots.size).toBe(1);
  });
});

describe("followers", () => {
  it("finds tasks that wait through others", () => { expect([...followers([task(1, 1), task(2, 1, [1]), task(3, 1, [2]), task(4, 1)], 1)]).toEqual([2, 3]); });
});

describe("for the crews", () => {
  const p = sample("en", "2027-01-01"), made = plan(p.tasks, calendarOf(p));
  it("plans every task of the example, which ends after the agreed date", () => {
    expect(p.start).toBe("2027-01-03");
    expect(made.slots.size).toBe(p.tasks.length);
    expect(made.end).toBeGreaterThan(day(p.agreed));
  });
  it("groups tasks by crew in order of start", () => {
    const painter = crewsOf([...p.tasks].reverse(), made).find((c) => c.name === "Painter")!;
    expect(painter.tasks.map((t) => t.name)).toEqual(["Wall filler", "First coats of paint", "Final coat of paint"]);
    expect(message(T.en, p.name, painter, (t) => t.name)).toBe("Your dates on Perfume shop fit-out:\n\n- Wall filler\n- First coats of paint\n- Final coat of paint");
  });
  it("writes dates in both languages with the same digits", () => {
    expect(inWords("en").full(day("2027-01-10"))).toBe("Sunday 10 January");
    expect(inWords("ar").full(day("2027-01-10"))).toBe("الأحد 10 يناير");
  });
});
