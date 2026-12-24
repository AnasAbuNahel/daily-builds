/** Seating rules: a party always sits together, a table is never overfilled, and parties kept apart never share a table. */
export interface Party { id: number; name: string; size: number; group: string; front: boolean; apart: number[] }
export interface Table { id: number; seats: number }
/** Party id to table id. A party that is missing is still waiting for a table. */
export type Seating = Record<number, number>;
export interface Block { why: "full" | "apart"; free: number; other: number | null }

export const MAX_PARTIES = 300;
export const MAX_TABLES = 60;
export const MIN_SEATS = 2;
export const MAX_SEATS = 16;

const COST = { waiting: 100, mixed: 5, groupTable: 4, spread: 0.5, front: 3, table: 0.5 };
const STEPS = 14000;
const START_HEAT = 6;
const END_HEAT = 0.05;
const SEED = 11;

export const partiesAt = (parties: Party[], seating: Seating, table: number): Party[] => parties.filter((p) => seating[p.id] === table);
export const people = (list: Party[]): number => list.reduce((n, p) => n + p.size, 0);
export const areApart = (a: Party, b: Party): boolean => a.apart.includes(b.id) || b.apart.includes(a.id);

/** Why a party cannot join a table, or null when it can. */
export function blocked(party: Party, table: Table, parties: Party[], seating: Seating): Block | null {
  const others = partiesAt(parties, seating, table.id).filter((p) => p.id !== party.id);
  const free = table.seats - people(others);
  const enemy = others.find((p) => areApart(p, party));
  if (enemy) return { why: "apart", free, other: enemy.id };
  return party.size > free ? { why: "full", free, other: null } : null;
}

export interface Issue { table: number; why: "over" | "apart"; by: number; pair: [number, number] | null }
/** Problems left behind when a party, a table or a rule is changed after seating. */
export function issues(parties: Party[], tables: Table[], seating: Seating): Issue[] {
  return tables.flatMap((t) => {
    const here = partiesAt(parties, seating, t.id);
    const over = people(here) - t.seats;
    const pairs = here.flatMap((a, i) => here.slice(i + 1).filter((b) => areApart(a, b)).map((b): Issue => ({ table: t.id, why: "apart", by: 0, pair: [a.id, b.id] })));
    return [...(over > 0 ? [{ table: t.id, why: "over", by: over, pair: null } as Issue] : []), ...pairs];
  });
}

function random(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

/**
 * Seats every waiting party it can. Parties already in `keep` stay where they are. Starts with the largest parties, then
 * keeps moving and swapping them while that brings groups together. The same list always gives the same result.
 */
export function autoSeat(parties: Party[], tables: Table[], keep: Seating = {}): Seating {
  const index = new Map(tables.map((t, i) => [t.id, i]));
  const at = parties.map((p) => index.get(keep[p.id]) ?? -1);
  const movable = parties.flatMap((_, i) => (at[i] < 0 ? [i] : []));
  if (movable.length === 0 || tables.length === 0) return { ...keep };

  const names = [...new Set(parties.map((p) => p.group))].filter(Boolean);
  const groupOf = parties.map((p) => names.indexOf(p.group));
  const rivals = parties.map((a) => parties.flatMap((b, j) => (a !== b && areApart(a, b) ? [j] : [])));
  const load = tables.map(() => 0);
  at.forEach((t, i) => { if (t >= 0) load[t] += parties[i].size; });

  const seenBy = names.map(() => tables.map(() => 0));
  let round = 0;
  const groupsAt = tables.map(() => 0);
  const low = names.map(() => 0);
  const high = names.map(() => 0);
  const cost = (): number => {
    round += 1;
    let total = 0;
    groupsAt.fill(0);
    low.fill(Infinity);
    high.fill(-1);
    for (let i = 0; i < parties.length; i += 1) {
      const t = at[i];
      if (t < 0) { total += COST.waiting * (1 + parties[i].size); continue; }
      if (parties[i].front) total += COST.front * t;
      const g = groupOf[i];
      if (g < 0) continue;
      if (seenBy[g][t] !== round) {
        seenBy[g][t] = round;
        groupsAt[t] += 1;
        total += COST.groupTable;
        low[g] = Math.min(low[g], t);
        high[g] = Math.max(high[g], t);
      }
    }
    for (let t = 0; t < tables.length; t += 1) {
      if (groupsAt[t] > 1) total += COST.mixed * (groupsAt[t] - 1);
      if (load[t] > 0) total += COST.table;
    }
    for (let g = 0; g < names.length; g += 1) if (high[g] > low[g]) total += COST.spread * (high[g] - low[g]);
    return total;
  };
  const put = (i: number, t: number): void => {
    if (at[i] >= 0) load[at[i]] -= parties[i].size;
    if (t >= 0) load[t] += parties[i].size;
    at[i] = t;
  };
  const fine = (i: number): boolean => at[i] < 0 || (load[at[i]] <= tables[at[i]].seats && rivals[i].every((j) => at[j] !== at[i]));

  // First pass: largest parties first, each where it costs least.
  for (const i of [...movable].sort((a, b) => parties[b].size - parties[a].size)) {
    let best = -1;
    let least = Infinity;
    for (let t = 0; t < tables.length; t += 1) {
      put(i, t);
      const c = fine(i) ? cost() : Infinity;
      if (c < least) { least = c; best = t; }
    }
    put(i, best);
  }

  // Then small moves and swaps, accepting a slightly worse one now and then so it does not get stuck.
  const rnd = random(SEED);
  const pick = (n: number): number => Math.floor(rnd() * n);
  let now = cost();
  let best = now;
  let bestAt = [...at];
  for (let k = 0; k < STEPS; k += 1) {
    const heat = START_HEAT * (END_HEAT / START_HEAT) ** (k / STEPS);
    const i = movable[pick(movable.length)];
    const from = at[i];
    const swap = rnd() < 0.5;
    const j = swap ? movable[pick(movable.length)] : -1;
    const to = swap ? at[j] : pick(tables.length);
    if (to === from) continue;
    put(i, to);
    if (swap) put(j, from);
    const next = fine(i) && (!swap || fine(j)) ? cost() : Infinity;
    if (next <= now || rnd() < Math.exp((now - next) / heat)) {
      now = next;
      if (now < best) { best = now; bestAt = [...at]; }
    } else {
      if (swap) put(j, to);
      put(i, from);
    }
  }
  return Object.fromEntries(parties.flatMap((p, i) => (bestAt[i] < 0 ? [] : [[p.id, tables[bestAt[i]].id]])));
}

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const latin = (s: string): string => s.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d)));

/** Reads rows copied from a spreadsheet: name, number of guests, group. The last two are optional. */
export function parseGuests(text: string): { rows: Pick<Party, "name" | "size" | "group">[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows = lines.flatMap((line) => {
    const [name = "", count = "", group = "", ...rest] = line.split(/[\t,;،؛]/).map((c) => c.trim());
    if (!name) return [];
    const n = latin(count);
    if (!count) return [{ name, size: 1, group }];
    if (/^\d+$/.test(n)) return Number(n) > 0 ? [{ name, size: Number(n), group }] : [];
    return group || rest.some(Boolean) ? [] : [{ name, size: 1, group: count }];
  });
  return { rows, skipped: lines.length - rows.length };
}
