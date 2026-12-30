/** Works out how cartons go into a container, wall by wall from the front to the doors. Knows nothing about the screen. */

export interface Carton {
  id: number; name: string;
  l: number; w: number; h: number; // cm
  kg: number; qty: number;
  upright: boolean; // must stay the right way up
  top: boolean; // others may stand on it
}
export interface Container { l: number; w: number; h: number; doorW: number; doorH: number; maxKg: number } // cm and kg

/** nx × ny × nz equal cartons standing together. x runs from the front to the doors, y across, z up; all in mm. */
export interface Block { id: number; x: number; y: number; z: number; a: number; b: number; c: number; nx: number; ny: number; nz: number }
/** `times` equal walls one behind the other. Blocks are those of the first, in the order they go in. */
export interface Step { x: number; depth: number; times: number; blocks: Block[] }
export interface Load { steps: Step[]; count: number; kg: number; volume: number; used: number; centre: number }
export type Reason = "size" | "weight";
export interface Plan { loads: Load[]; refused: { id: number; reason: Reason }[]; left: number }

export const MAX_LOADS = 12;
/** How far the centre of gravity may be from the middle, as a share of the container's length. */
export const OFF_CENTRE = 0.05;
const TRIES = 80;

interface Way { id: number; a: number; b: number; c: number; kg: number; top: boolean }
interface Space { x: number; y: number; z: number; l: number; w: number; h: number; limit: number }
interface State { left: Map<number, number>; kg: number }

export const countOf = (b: Block): number => b.nx * b.ny * b.nz;
export const litres = (c: Carton): number => (c.l * c.w * c.h) / 1000;
const mm = (cm: number): number => Math.round(cm * 10);

/** Every way a carton may stand and still pass through the doors. */
export function waysOf(c: Carton, box: Container): Way[] {
  const [l, w, h] = [mm(c.l), mm(c.w), mm(c.h)];
  const turns = c.upright ? [[l, w, h], [w, l, h]] : [[l, w, h], [w, l, h], [l, h, w], [h, l, w], [w, h, l], [h, w, l]];
  const seen = new Set<string>();
  return turns.filter(([a, b, z]) => {
    const key = `${a} ${b} ${z}`;
    if (seen.has(key)) return false;
    seen.add(key);
    // It is carried in along either side, so the shorter one has to pass.
    return a <= mm(box.l) && b <= mm(box.w) && z <= mm(box.h) && z <= mm(box.doorH) && Math.min(a, b) <= mm(box.doorW);
  }).map(([a, b, z]) => ({ id: c.id, a, b, c: z, kg: c.kg, top: c.top }));
}

/** The most cartons that stand together in a space, standing this way. */
function blockIn(s: Space, way: Way, state: State): Block | null {
  if (way.kg > s.limit) return null;
  const X = Math.floor(s.l / way.a), Y = Math.floor(s.w / way.b), Z = way.top ? Math.floor(s.h / way.c) : Math.min(1, Math.floor(s.h / way.c));
  const n = Math.min(state.left.get(way.id) ?? 0, way.kg > 0 ? Math.floor(state.kg / way.kg + 1e-9) : Infinity);
  if (X < 1 || Y < 1 || Z < 1 || n < 1) return null;
  let best = [0, 0, 0];
  for (let nz = 1; nz <= Z; nz++) for (let ny = Y; ny >= 1; ny--) {
    const nx = Math.min(X, Math.floor(n / (ny * nz)));
    if (nx * ny * nz > best[0] * best[1] * best[2]) best = [nx, ny, nz];
  }
  return { id: way.id, x: s.x, y: s.y, z: s.z, a: way.a, b: way.b, c: way.c, nx: best[0], ny: best[1], nz: best[2] };
}

const volume = (b: Block): number => b.a * b.b * b.c * countOf(b);

/** Fills a space, then what is left above, beside and in front of each block. That order is also the loading order. */
function fill(s: Space, ways: Way[], state: State, out: Block[], first?: Way): void {
  let best: Block | null = null, chosen: Way | null = null;
  for (const way of first ? [first] : ways) {
    const b = blockIn(s, way, state);
    if (b && (!best || volume(b) > volume(best))) { best = b; chosen = way; }
  }
  if (!best || !chosen) return;
  out.push(best);
  state.left.set(best.id, (state.left.get(best.id) ?? 0) - countOf(best));
  state.kg -= countOf(best) * chosen.kg;
  const l = best.nx * best.a, w = best.ny * best.b, h = best.nz * best.c;
  // Only on top of a full block, so nothing hangs over, and never heavier than what carries it.
  if (chosen.top) fill({ ...s, z: s.z + h, l, w, h: s.h - h, limit: chosen.kg }, ways, state, out);
  fill({ ...s, y: s.y + w, l, w: s.w - w }, ways, state, out);
  fill({ ...s, x: s.x + l, l: s.l - l }, ways, state, out);
}

interface Wall { depth: number; blocks: Block[]; state: State; full: number }

/** One container. `luck` makes different tries choose differently. */
function loadOnce(box: Container, ways: Way[], left: Map<number, number>, luck: () => number): { walls: Wall[]; state: State } {
  const [L, W, H] = [mm(box.l), mm(box.w), mm(box.h)];
  let state: State = { left: new Map(left), kg: box.maxKg };
  const walls: Wall[] = [];
  for (let x = 0; ;) {
    let best: Wall | null = null, score = 0;
    for (const way of ways) {
      if (way.a > L - x) continue;
      const next: State = { left: new Map(state.left), kg: state.kg }, blocks: Block[] = [];
      fill({ x, y: 0, z: 0, l: way.a, w: W, h: H, limit: Infinity }, ways, next, blocks, way);
      if (blocks.length === 0) continue;
      const full = blocks.reduce((n, b) => n + volume(b), 0) / (way.a * W * H), mark = full * luck();
      if (mark > score) { score = mark; best = { depth: way.a, blocks, state: next, full }; }
    }
    if (!best) return { walls, state };
    walls.push(best);
    state = best.state;
    x += best.depth;
  }
}

/** Repeatable "random" numbers, so the same cartons always give the same plan. */
function dice(seed: number): () => number {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const shape = (w: Wall, x: number): string => w.blocks.map((b) => [b.id, b.x - x, b.y, b.z, b.a, b.b, b.c, b.nx, b.ny, b.nz].join()).join(";");

function summarise(walls: Wall[], byId: Map<number, Carton>, box: Container): Load {
  const steps: Step[] = [];
  let x = 0, last = "", count = 0, kg = 0, vol = 0, moment = 0;
  for (const wall of walls) {
    const key = shape(wall, x);
    if (key === last) steps[steps.length - 1].times++;
    else steps.push({ x, depth: wall.depth, times: 1, blocks: wall.blocks });
    for (const b of wall.blocks) {
      const heavy = countOf(b) * (byId.get(b.id)?.kg ?? 0);
      count += countOf(b); kg += heavy; vol += volume(b); moment += heavy * (b.x + (b.nx * b.a) / 2);
    }
    last = key; x += wall.depth;
  }
  return { steps, count, kg, volume: vol / 1e9, used: x / 10, centre: kg > 0 ? moment / kg / mm(box.l) : 0.5 };
}

const moved = (w: Wall, by: number): Wall => ({ ...w, blocks: w.blocks.map((b) => ({ ...b, x: b.x + by })) });

/** Walls stand on their own, so they can change places. Swaps groups of equal walls while that brings the weight nearer the middle. */
function balance(walls: Wall[], byId: Map<number, Carton>, box: Container): Load {
  const inOrder = (groups: Wall[][]): Load => {
    let x = 0;
    return summarise(groups.flat().map((w) => { const at = moved(w, x); x += w.depth; return at; }), byId, box);
  };
  const same = new Map<string, Wall[]>();
  let x = 0;
  for (const w of walls) {
    const own = moved(w, -x), key = shape(own, 0);
    same.set(key, [...(same.get(key) ?? []), own]);
    x += w.depth;
  }
  const off = (l: Load): number => Math.abs(l.centre - 0.5);
  const arrange = (groups: Wall[][]): Load => {
    let best = inOrder(groups);
    for (let better = true; better;) {
      better = false;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        if (off(best) < 0.01) return best;
        const next = [...groups];
        [next[i], next[j]] = [next[j], next[i]];
        const load = inOrder(next);
        if (off(load) < off(best) - 1e-6) { groups = next; best = load; better = true; }
      }
    }
    return best;
  };
  const whole = arrange([...same.values()]);
  if (off(whole) <= OFF_CENTRE) return whole;
  // Still off: let each group stand in two places.
  const split = arrange([...same.values()].flatMap((g) => (g.length < 2 ? [g] : [g.slice(0, g.length >> 1), g.slice(g.length >> 1)])));
  return off(split) < off(whole) - 0.01 ? split : whole;
}

/** Loads containers of one size until everything is in, or MAX_LOADS is reached. */
export function plan(cartons: Carton[], box: Container): Plan {
  const byId = new Map(cartons.map((c) => [c.id, c]));
  const refused: Plan["refused"] = [], ways: Way[] = [], left = new Map<number, number>();
  for (const c of cartons) {
    if (c.qty < 1 || c.l <= 0 || c.w <= 0 || c.h <= 0) continue;
    const w = waysOf(c, box);
    if (w.length === 0) refused.push({ id: c.id, reason: "size" });
    else if (c.kg > box.maxKg) refused.push({ id: c.id, reason: "weight" });
    else { ways.push(...w); left.set(c.id, c.qty); }
  }
  const loads: Load[] = [];
  let rest = left;
  const remaining = (): number => [...rest.values()].reduce((n, q) => n + q, 0);
  while (remaining() > 0 && loads.length < MAX_LOADS) {
    const roll = dice(loads.length + 1);
    let best: { load: Load; walls: Wall[]; state: State } | null = null;
    for (let i = 0; i < TRIES; i++) {
      const { walls, state } = loadOnce(box, ways, rest, () => 1 - (i / TRIES) * 0.4 * roll());
      const load = summarise(walls, byId, box);
      // More goods first; for the same goods, the shorter load.
      if (!best || load.volume > best.load.volume + 1e-9 || (load.volume > best.load.volume - 1e-9 && load.used < best.load.used)) best = { load, walls, state };
    }
    if (!best || best.load.count === 0) break;
    loads.push(balance(best.walls, byId, box));
    rest = best.state.left;
  }
  return { loads, refused, left: remaining() };
}

/** The blocks of a step with all its equal walls joined, for drawing. */
export function placed(step: Step): Block[] {
  if (step.blocks.length === 1 && step.blocks[0].nx * step.blocks[0].a === step.depth) return [{ ...step.blocks[0], nx: step.blocks[0].nx * step.times }];
  return Array.from({ length: step.times }, (_, i) => step.blocks.map((b) => ({ ...b, x: b.x + i * step.depth }))).flat();
}

/** How many of each carton a step holds, in loading order. */
export function contents(step: Step): { id: number; n: number }[] {
  const sum = new Map<number, number>();
  for (const b of step.blocks) sum.set(b.id, (sum.get(b.id) ?? 0) + countOf(b) * step.times);
  return [...sum].map(([id, n]) => ({ id, n }));
}
