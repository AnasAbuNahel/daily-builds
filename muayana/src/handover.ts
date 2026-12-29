/** Everything the handover works out. No interface code here. */

export const KINDS = ["scratch", "dent", "crack", "missing"] as const;
export type Kind = (typeof KINDS)[number];

export const PARTS = [
  "frontBumper", "hood", "windshield", "roof", "rearWindow", "trunk", "rearBumper",
  "leftFrontWing", "leftFrontDoor", "leftRearDoor", "leftRearWing", "leftFrontWheel", "leftRearWheel",
  "rightFrontWing", "rightFrontDoor", "rightRearDoor", "rightRearWing", "rightFrontWheel", "rightRearWheel",
] as const;
export type Part = (typeof PARTS)[number];

export type Stage = "pickup" | "return";

/** Damage put on the drawing. Cost is null while it follows the price list. */
export interface Mark { id: number; part: Part; kind: Kind; x: number; y: number; stage: Stage; cost: number | null }

/** Time is what the clock on the wall shows, as "2026-01-31T14:30". Fuel is in eighths of a tank. */
export interface Reading { time: string; km: number; fuel: number }

export interface Terms {
  days: number;
  /** Zero means unlimited. */
  kmPerDay: number;
  extraKm: number;
  fuelEighth: number;
  lateHour: number;
  graceMinutes: number;
  deposit: number;
  damage: Record<Kind, number>;
}

export interface Charge { what: "damage" | "km" | "fuel" | "late"; count: number; amount: number }
export type Problem = "time" | "km";

export interface Result {
  charges: Charge[];
  total: number;
  /** Part of the deposit to give back, or what the customer still owes. One of them is always zero. */
  refund: number;
  owed: number;
  driven: number;
  /** Null when unlimited. */
  allowed: number | null;
  due: string;
  problems: Problem[];
}

const MINUTE = 60_000;
// Read as UTC on purpose, so a day is always 24 hours wherever the browser is.
const minutes = (time: string): number => Date.parse(`${time}Z`) / MINUTE;
const clock = (m: number): string => new Date(m * MINUTE).toISOString().slice(0, 16);

export const costOf = (m: Mark, terms: Terms): number => m.cost ?? terms.damage[m.kind];
export const newMarks = (marks: Mark[]): Mark[] => marks.filter((m) => m.stage === "return");

export function settle(pickup: Reading, back: Reading, marks: Mark[], terms: Terms): Result {
  const dueAt = minutes(pickup.time) + terms.days * 24 * 60;
  const problems: Problem[] = [];
  const charges: Charge[] = [];
  const add = (what: Charge["what"], count: number, amount: number): void => { if (count > 0) charges.push({ what, count, amount }); };

  const fresh = newMarks(marks);
  add("damage", fresh.length, fresh.reduce((sum, m) => sum + costOf(m, terms), 0));

  const driven = back.km - pickup.km;
  const allowed = terms.kmPerDay > 0 ? terms.kmPerDay * terms.days : null;
  if (driven < 0) problems.push("km");
  else if (allowed !== null) { const over = Math.max(0, driven - allowed); add("km", over, over * terms.extraKm); }

  const missing = Math.max(0, pickup.fuel - back.fuel);
  add("fuel", missing, missing * terms.fuelEighth);

  const late = minutes(back.time) - dueAt;
  if (!(minutes(back.time) >= minutes(pickup.time))) problems.push("time");
  // Once the grace period is over, every started hour counts from the agreed time.
  else if (late > terms.graceMinutes) { const hours = Math.ceil(late / 60); add("late", hours, hours * terms.lateHour); }

  // Three decimals cover every Gulf currency and drop the tails of binary fractions.
  const total = Math.round(charges.reduce((sum, c) => sum + c.amount, 0) * 1000) / 1000;
  const left = Math.round((terms.deposit - total) * 1000) / 1000;
  return {
    charges, total, refund: Math.max(0, left), owed: Math.max(0, -left), driven: Math.max(0, driven), allowed,
    due: Number.isFinite(dueAt) ? clock(dueAt) : "", problems,
  };
}
