/** Splits a building's costs between its flats, to the last fils. Knows nothing about the screen. Money is in whole minor units. */

export interface Flat {
  id: number;
  /** The number on the door. */
  door: string;
  /** 0 is the ground floor. */
  floor: number;
  resident: string;
  /** Square metres. */
  area: number;
  people: number;
  vacant: boolean;
  /** Owed from earlier months. Negative when the flat paid too much. */
  before: number;
  /** Received this month. */
  paid: number;
}

export const RULES = ["equal", "area", "people", "floor"] as const;
/** Each flat the same, by size, by people living there, or by how many floors up it is. */
export type Rule = (typeof RULES)[number];

export interface Cost { id: number; name: string; amount: number; rule: Rule; /** Whether empty flats pay too. */ vacantToo: boolean }

/** One cost on one flat's bill. `part` of `whole` is what its share was worked out from. */
export interface Line { cost: Cost; amount: number; part: number; whole: number }
export interface Bill { flat: Flat; lines: Line[]; share: number; /** With what is owed from before. */ due: number; /** Still to pay. Negative when too much was paid. */ left: number }
export interface Split { bills: Bill[]; /** Costs that no flat can be charged for. */ stuck: Cost[] }

export const MAX_FLATS = 80;
export const MAX_COSTS = 20;

/** Splits an amount by weight without losing any of it. Whoever is rounded down the most gets the units left over first. */
export function split(amount: number, weights: number[]): number[] {
  const whole = weights.reduce((a, b) => a + b, 0);
  if (whole <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (amount * w) / whole), parts = exact.map(Math.floor);
  const order = exact.map((e, i) => ({ i, rest: weights[i] > 0 ? e - parts[i] : -1 })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  const over = amount - parts.reduce((a, b) => a + b, 0);
  for (let k = 0; k < over; k++) parts[order[k].i]++;
  return parts;
}

function weight(flat: Flat, cost: Cost): number {
  if (flat.vacant && !cost.vacantToo) return 0;
  switch (cost.rule) {
    case "equal": return 1;
    case "area": return flat.area;
    case "people": return flat.vacant ? 0 : flat.people;
    case "floor": return Math.max(0, flat.floor);
  }
}

export function share(flats: Flat[], costs: Cost[]): Split {
  const lines = flats.map((): Line[] => []), stuck: Cost[] = [];
  for (const cost of costs) {
    const weights = flats.map((f) => weight(f, cost)), whole = weights.reduce((a, b) => a + b, 0);
    if (whole <= 0) { if (cost.amount > 0) stuck.push(cost); continue; }
    split(cost.amount, weights).forEach((amount, i) => { if (weights[i] > 0) lines[i].push({ cost, amount, part: weights[i], whole }); });
  }
  return {
    stuck,
    bills: flats.map((flat, i) => {
      const sum = lines[i].reduce((a, l) => a + l.amount, 0), due = sum + flat.before;
      return { flat, lines: lines[i], share: sum, due, left: due - flat.paid };
    }),
  };
}

/** The flats as the next month starts: what is left moves on, and nothing has been received yet. */
export const nextMonth = (flats: Flat[], costs: Cost[]): Flat[] => share(flats, costs).bills.map((b) => ({ ...b.flat, before: b.left, paid: 0 }));

/** Flats for a new building, numbered by floor: 101 and 102 on the first floor, and plain 1 and 2 on the ground. */
export function building(floors: number, each: number, area: number, ground: boolean): Flat[] {
  const flats: Flat[] = [];
  for (let f = ground ? 0 : 1; f <= floors; f++) for (let n = 1; n <= each; n++) flats.push({ id: flats.length + 1, door: String(f * 100 + n), floor: f, resident: "", area, people: 4, vacant: false, before: 0, paid: 0 });
  return flats;
}
