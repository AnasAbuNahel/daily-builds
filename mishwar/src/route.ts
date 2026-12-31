/** Shares stops between drivers and puts each round in a good order. Knows nothing about the screen. */

export interface Place { lat: number; lng: number }
/** `from` and `to` are minutes after midnight, or null when any time will do. */
export interface Stop extends Place { id: number; name: string; from: number | null; to: number | null }
export interface Terms { drivers: number; start: number; speed: number; minutes: number; back: boolean } // start in minutes after midnight, speed in km/h, minutes at each stop
export interface Visit { id: number; arrive: number; wait: number; late: number; km: number } // km from the place before
export interface Round { visits: Visit[]; km: number; end: number; backKm: number }
export interface Plan { rounds: Round[]; km: number; end: number; late: number }

export const MAX_STOPS = 40;
export const MAX_DRIVERS = 5;
/** Roads are longer than the straight line between two places. */
export const DETOUR = 1.35;
const DAY = 1440, TRIES = 1200;

export function kmBetween(a: Place, b: Place): number {
  const rad = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * rad) / 2), y = Math.sin(((b.lng - a.lng) * rad) / 2);
  return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * y * y)) * DETOUR;
}

/** The hours a customer gave, on a clock that keeps counting after midnight. */
export function hoursOf(s: Stop, start: number): { from: number; to: number } {
  let from = s.from ?? -Infinity, to = s.to ?? Infinity;
  if (to < from) to += DAY;
  // Far earlier than the start means the early hours of the next day.
  if ((to < Infinity ? to : from) < start - DAY / 2) { from += DAY; to += DAY; }
  return { from, to };
}

/** Repeatable "random" numbers, so the same stops always give the same plan. */
function dice(seed: number): () => number {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Score { late: number; span: number }

export function plan(home: Place, stops: Stop[], terms: Terms): Plan {
  const n = stops.length, all = [...stops, home], hours = stops.map((s) => hoursOf(s, terms.start));
  const km = all.map((a) => all.map((b) => kmBetween(a, b))), time = km.map((row) => row.map((d) => (d / terms.speed) * 60));

  const score = (round: number[]): Score => {
    let clock = 0, late = 0, at = n;
    for (const i of round) {
      clock = Math.max(clock + time[at][i], hours[i].from - terms.start);
      late += Math.max(0, clock - (hours[i].to - terms.start));
      clock += terms.minutes; at = i;
    }
    return { late, span: round.length > 0 && terms.back ? clock + time[at][n] : clock };
  };
  // Being on time comes first, then finishing early, then driving little.
  const cost = (scores: Score[]): number => {
    let late = 0, sum = 0, last = 0;
    for (const s of scores) { late += s.late; sum += s.span; last = Math.max(last, s.span); }
    return late * 1000 + last + sum * 0.3;
  };

  /** Puts a stop where it costs least. */
  const insert = (rounds: number[][], scores: Score[], i: number): void => {
    let best = Infinity, where = [0, 0], kept: Score = scores[0];
    for (let r = 0; r < rounds.length; r++) {
      const was = scores[r];
      for (let p = 0; p <= rounds[r].length; p++) {
        scores[r] = score([...rounds[r].slice(0, p), i, ...rounds[r].slice(p)]);
        const c = cost(scores);
        if (c < best - 1e-9) { best = c; where = [r, p]; kept = scores[r]; }
      }
      scores[r] = was;
      // Empty rounds are all the same.
      if (rounds[r].length === 0) break;
    }
    rounds[where[0]].splice(where[1], 0, i);
    scores[where[0]] = kept;
  };

  let best: number[][] = Array.from({ length: Math.max(1, terms.drivers) }, () => []);
  const first = best.map(score);
  // The furthest stops shape the rounds, so they go first.
  for (const i of stops.map((_, k) => k).sort((a, b) => km[n][b] - km[n][a])) insert(best, first, i);
  let bestCost = cost(first);

  const roll = dice(n + 1), pick = (k: number): number => Math.floor(roll() * k);
  for (let t = 0; n > 1 && t < TRIES; t++) {
    // Take some stops out, often neighbours, and put them back in another order.
    const many = Math.min(n, 1 + pick(Math.min(8, n))), seed = pick(n), near = roll() < 0.6;
    const order = stops.map((_, k) => k).filter((k) => k !== seed).map((k) => ({ k, by: near ? km[seed][k] * (0.6 + roll() * 0.8) : roll() })).sort((a, b) => a.by - b.by);
    const out = [seed, ...order.slice(0, many - 1).map((o) => o.k)];
    for (let i = out.length - 1; i > 0; i--) { const j = pick(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    const rounds = best.map((r) => r.filter((i) => !out.includes(i)));
    if (roll() < 0.25) { const r = pick(rounds.length); rounds[r].reverse(); }
    const scores = rounds.map(score);
    for (const i of out) insert(rounds, scores, i);
    const c = cost(scores);
    if (c < bestCost - 1e-9) { best = rounds; bestCost = c; }
  }

  const rounds = best.filter((r) => r.length > 0).map((round): Round => {
    let clock = terms.start, at = n, sum = 0;
    const visits = round.map((i): Visit => {
      const there = clock + time[at][i], arrive = Math.max(there, hours[i].from), d = km[at][i];
      clock = arrive + terms.minutes; at = i; sum += d;
      return { id: stops[i].id, arrive, wait: arrive - there, late: Math.max(0, arrive - hours[i].to), km: d };
    });
    const backKm = terms.back ? km[at][n] : 0;
    return { visits, km: sum + backKm, end: clock + (terms.back ? time[at][n] : 0), backKm };
  });
  return { rounds, km: rounds.reduce((s, r) => s + r.km, 0), end: Math.max(terms.start, ...rounds.map((r) => r.end)), late: rounds.reduce((s, r) => s + r.visits.filter((v) => v.late >= 1).length, 0) };
}
