/** Works out when each task runs and which ones hold up the handover. Knows nothing about the screen. */

/** A day as a whole number, counted from 1 January 1970. */
export type Day = number;

export interface Task {
  id: number;
  name: string;
  /** Who does it. */
  crew: string;
  /** Working days. */
  days: number;
  /** Working days it runs over. */
  late: number;
  /** Calendar days to leave after it, as for drying. Weekends count. */
  wait: number;
  /** Tasks that must be finished first. */
  after: number[];
}

export interface Calendar { start: Day; /** Weekly days off, 0 for Sunday. */ weekend: number[]; /** Other days off. */ off: Day[] }

/** `slack` is how many working days the task can slip before the handover moves. */
export interface Slot { id: number; start: Day; end: Day; /** Last day as planned, before it ran over. */ planned: Day; slack: number }
export interface Plan { slots: Map<number, Slot>; start: Day; end: Day }

export const MAX_TASKS = 60;

export const toDay = (iso: string): Day | null => { const ms = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? Date.parse(`${iso}T00:00:00Z`) : NaN; return Number.isNaN(ms) ? null : ms / 86400000; };
export const toIso = (day: Day): string => new Date(day * 86400000).toISOString().slice(0, 10);
export const weekday = (day: Day): number => (((day + 4) % 7) + 7) % 7;

export const isWorking = (day: Day, c: Calendar): boolean => !c.weekend.includes(weekday(day)) && !c.off.includes(day);

/** The first working day from `day` on, looking forwards (1) or back (-1). */
function nearest(day: Day, c: Calendar, way: 1 | -1): Day {
  // With every weekday off there is nothing to find.
  if (new Set(c.weekend).size >= 7) return day;
  while (!isWorking(day, c)) day += way;
  return day;
}

/** Moves `n` working days from a working day. */
function move(day: Day, n: number, c: Calendar): Day {
  const way = n < 0 ? -1 : 1;
  for (let i = Math.abs(n); i > 0; i--) day = nearest(day + way, c, way);
  return day;
}

/** Working days from `a` to `b`: 1 for the next working day, negative when `b` is earlier. */
export function workingDays(a: Day, b: Day, c: Calendar): number {
  let n = 0;
  for (let d = Math.min(a, b) + 1; d <= Math.max(a, b); d++) if (isWorking(d, c)) n++;
  return b < a ? -n : n;
}

/** All the tasks that wait for this one, directly or through others. */
export function followers(tasks: Task[], id: number): Set<number> {
  const found = new Set<number>();
  const look = (of: number): void => { for (const t of tasks) if (t.after.includes(of) && !found.has(t.id)) { found.add(t.id); look(t.id); } };
  look(id);
  return found;
}

/** The tasks in an order where each comes after those it waits for. Tasks in a loop are left out. */
function inOrder(tasks: Task[]): Task[] {
  const ids = new Set(tasks.map((t) => t.id)), done = new Set<number>(), order: Task[] = [];
  for (let found = true; found;) {
    found = false;
    for (const t of tasks) if (!done.has(t.id) && t.after.every((a) => done.has(a) || !ids.has(a))) { done.add(t.id); order.push(t); found = true; }
  }
  return order;
}

export function plan(tasks: Task[], c: Calendar): Plan {
  const order = inOrder(tasks), slots = new Map<number, Slot>(), first = nearest(c.start, c, 1);
  for (const t of order) {
    let from = first;
    for (const a of t.after) {
      const before = slots.get(a), wait = tasks.find((x) => x.id === a)?.wait ?? 0;
      if (before) from = Math.max(from, before.end + 1 + wait);
    }
    const start = nearest(from, c, 1);
    slots.set(t.id, { id: t.id, start, planned: move(start, t.days - 1, c), end: move(start, t.days + t.late - 1, c), slack: 0 });
  }
  const end = Math.max(first, ...[...slots.values()].map((s) => s.end));
  // Backwards from the handover: the latest day each task can end.
  const latest = new Map<number, Day>();
  for (const t of [...order].reverse()) {
    let by = end;
    for (const next of order) if (next.after.includes(t.id)) by = Math.min(by, move(latest.get(next.id)!, 1 - next.days - next.late, c) - 1 - t.wait);
    by = nearest(by, c, -1);
    latest.set(t.id, by);
    const s = slots.get(t.id)!;
    s.slack = workingDays(s.end, by, c);
  }
  return { slots, start: first, end };
}
