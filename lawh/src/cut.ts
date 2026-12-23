/** Sheet cutting for a panel saw: every cut runs edge to edge across the piece on the table. All sizes in millimetres. */
export interface Part { id: number; name: string; l: number; w: number; qty: number; lock: boolean }
export interface Stock { l: number; w: number; kerf: number; trim: number }
export interface Rect { x: number; y: number; l: number; w: number }
export interface Placed extends Rect { part: number; turned: boolean }
/** One pass of the saw. `size` is the measurement to set, `span` the length of the cut, `done` the piece it finishes. */
export interface Cut { across: boolean; at: number; size: number; span: number; panel: Rect; done: number | null }
export interface Sheet { pieces: Placed[]; cuts: Cut[]; offcuts: Rect[] }
export interface Plan { sheets: Sheet[]; tooBig: number[]; used: number; atLeast: number; offcut: Rect | null }

export const MAX_PIECES = 400;
const EPS = 0.001;
const SHUFFLE_BUDGET = 24000;
const MAX_SHUFFLES = 300;
const SEED = 7;

interface Item { part: number; l: number; w: number; lock: boolean }
interface Node { rect: Rect; piece: Placed | null; across: boolean; kids: Node[] }
type Fit = (r: Rect, l: number, w: number) => number;
type Split = (r: Rect, l: number, w: number) => boolean;

const area = (r: { l: number; w: number }): number => r.l * r.w;

const FITS: Fit[] = [
  (r, l, w) => area(r) - l * w,
  (r, l, w) => Math.min(r.l - l, r.w - w),
  (r, l, w) => Math.max(r.l - l, r.w - w),
];
/** true: first cut along the length of the sheet, keeping the strip beside the piece narrow. */
const SPLITS: Split[] = [
  (r, l, w) => r.l - l > r.w - w,
  (r, l, w) => r.l - l <= r.w - w,
  (r, l, w) => (r.l - l) * w < l * (r.w - w),
  () => true,
  () => false,
];
const ORDERS: ((a: Item, b: Item) => number)[] = [
  (a, b) => area(b) - area(a),
  (a, b) => Math.max(b.l, b.w) - Math.max(a.l, a.w) || area(b) - area(a),
  (a, b) => b.w - a.w || b.l - a.l,
  (a, b) => b.l - a.l || b.w - a.w,
  (a, b) => b.l + b.w - a.l - a.w,
];

const fits = (r: Rect, l: number, w: number): boolean => l <= r.l + EPS && w <= r.w + EPS;
const leaf = (rect: Rect): Node => ({ rect, piece: null, across: false, kids: [] });

/** Puts the piece in the corner of a free panel and splits what is left into two panels. */
function cutInto(node: Node, item: Item, l: number, w: number, lengthwise: boolean, kerf: number): Node[] {
  const { x, y } = node.rect;
  const restL = node.rect.l - l - kerf;
  const restW = node.rect.w - w - kerf;
  node.piece = { x, y, l, w, part: item.part, turned: l !== item.l };
  node.across = !lengthwise;
  const beside: Rect = { x: x + l + kerf, y, l: restL, w: lengthwise ? w : node.rect.w };
  const below: Rect = { x, y: y + w + kerf, l: lengthwise ? node.rect.l : l, w: restW };
  node.kids = [beside, below].filter((r) => r.l > EPS && r.w > EPS).map(leaf);
  return node.kids;
}

function pack(items: Item[], usable: Rect, kerf: number, fit: Fit, split: Split, limit: number): Node[] | null {
  const roots: Node[] = [];
  const free: Node[] = [];
  for (const item of items) {
    const ways = item.lock || item.l === item.w ? [[item.l, item.w]] : [[item.l, item.w], [item.w, item.l]];
    let best: { i: number; l: number; w: number; score: number } | null = null;
    for (let i = 0; i < free.length; i += 1) {
      for (const [l, w] of ways) {
        if (!fits(free[i].rect, l, w)) continue;
        const score = fit(free[i].rect, l, w);
        if (!best || score < best.score) best = { i, l, w, score };
      }
    }
    if (!best) {
      if (roots.length === limit) return null;
      const root = leaf(usable);
      roots.push(root);
      free.push(root);
      const way = ways.filter(([l, w]) => fits(usable, l, w)).sort((a, b) => fit(usable, a[0], a[1]) - fit(usable, b[0], b[1]))[0];
      best = { i: free.length - 1, l: way[0], w: way[1], score: 0 };
    }
    const [node] = free.splice(best.i, 1);
    free.push(...cutInto(node, item, best.l, best.w, split(node.rect, best.l, best.w), kerf));
  }
  return roots;
}

/** Walks the panels in the order they are cut, so each cut is made on a panel that already exists. */
function toSheet(root: Node): Sheet {
  const sheet: Sheet = { pieces: [], cuts: [], offcuts: [] };
  const walk = (n: Node): void => {
    const p = n.piece;
    if (!p) { sheet.offcuts.push(n.rect); return; }
    const r = n.rect;
    const index = sheet.pieces.push(p) - 1;
    const trimL = r.l - p.l > EPS;
    const trimW = r.w - p.w > EPS;
    const across = (panel: Rect, done: boolean): Cut => ({ across: true, at: r.x + p.l, size: p.l, span: panel.w, panel, done: done ? index : null });
    const along = (panel: Rect, done: boolean): Cut => ({ across: false, at: r.y + p.w, size: p.w, span: panel.l, panel, done: done ? index : null });
    if (n.across) {
      if (trimL) sheet.cuts.push(across(r, !trimW));
      if (trimW) sheet.cuts.push(along({ ...r, l: p.l }, true));
    } else {
      if (trimW) sheet.cuts.push(along(r, !trimL));
      if (trimL) sheet.cuts.push(across({ ...r, w: p.w }, true));
    }
    n.kids.forEach(walk);
  };
  walk(root);
  return sheet;
}

const biggest = (rects: Rect[]): Rect | null => rects.reduce<Rect | null>((m, r) => (!m || area(r) > area(m) ? r : m), null);

function random(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

/** Tries many cutting orders and keeps the one with the fewest sheets, then the largest offcut to reuse, then the fewest cuts. */
export function makePlan(parts: Part[], stock: Stock): Plan {
  const usable: Rect = { x: stock.trim, y: stock.trim, l: stock.l - 2 * stock.trim, w: stock.w - 2 * stock.trim };
  const real = parts.filter((p) => p.l > 0 && p.w > 0 && p.qty > 0);
  const ok = (p: Part): boolean => fits(usable, p.l, p.w) || (!p.lock && fits(usable, p.w, p.l));
  const tooBig = real.filter((p) => !ok(p)).map((p) => p.id);
  const items: Item[] = real.filter(ok).flatMap((p) => Array.from({ length: p.qty }, () => ({ part: p.id, l: p.l, w: p.w, lock: p.lock }))).slice(0, MAX_PIECES);
  const empty: Plan = { sheets: [], tooBig, used: 0, atLeast: 0, offcut: null };
  if (items.length === 0) return empty;

  let best: { sheets: Sheet[]; offcut: Rect | null; cuts: number } | null = null;
  const attempt = (order: Item[], fit: Fit, split: Split): void => {
    const roots = pack(order, usable, stock.kerf, fit, split, best?.sheets.length ?? Infinity);
    if (!roots) return;
    const sheets = roots.map(toSheet);
    const offcut = biggest(sheets.flatMap((s) => s.offcuts));
    const cuts = sheets.reduce((n, s) => n + s.cuts.length, 0);
    const gain = best ? best.sheets.length - sheets.length || (offcut ? area(offcut) : 0) - (best.offcut ? area(best.offcut) : 0) || best.cuts - cuts : 1;
    if (gain > 0) best = { sheets, offcut, cuts };
  };
  for (const order of ORDERS) {
    const sorted = [...items].sort(order);
    for (const fit of FITS) for (const split of SPLITS) attempt(sorted, fit, split);
  }
  // Then small random changes to the order, always the same ones, so the same list gives the same plan.
  const rnd = random(SEED);
  const base = [...items].sort(ORDERS[0]);
  const tries = Math.min(MAX_SHUFFLES, Math.floor(SHUFFLE_BUDGET / items.length));
  for (let i = 0; i < tries; i += 1) {
    const jittered = base.map((item) => ({ item, key: area(item) * (0.6 + 0.8 * rnd()) })).sort((a, b) => b.key - a.key).map((k) => k.item);
    attempt(jittered, FITS[i % FITS.length], SPLITS[i % SPLITS.length]);
  }

  const { sheets, offcut } = best!;
  const wood = items.reduce((n, i) => n + area(i), 0);
  return { sheets, tooBig, offcut, used: wood / (sheets.length * area(stock)), atLeast: Math.ceil(wood / area(usable) - EPS) };
}

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const latin = (s: string): string => s.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))).replace(/٫/g, ".");

/** Reads rows copied from a spreadsheet or typed as "Door 600x400 2": name, length, width, quantity. */
export function parseList(text: string, scale = 1): { rows: Omit<Part, "id">[]; skipped: number } {
  const lines = latin(text).split(/\r?\n/).filter((l) => l.trim());
  const rows = lines.flatMap((line) => {
    const cells = line.replace(/(\d)\s*[x×*]\s*(?=\d)/gi, "$1\t");
    const tokens = (/[\t;,]/.test(cells) ? cells.split(/[\t;,]+/).flatMap((c) => (/\d\s+\d/.test(c) || /\D\s+\d+(\.\d+)?$/.test(c) ? c.trim().split(/\s+/) : [c.trim()])) : cells.trim().split(/\s+/)).filter(Boolean);
    let n = 0;
    while (n < 3 && n < tokens.length && /^\d+(\.\d+)?$/.test(tokens[tokens.length - 1 - n])) n += 1;
    const [l, w, qty = 1] = tokens.slice(tokens.length - n).map(Number);
    if (n < 2 || !(l > 0) || !(w > 0) || !(qty >= 1)) return [];
    return [{ name: tokens.slice(0, tokens.length - n).join(" "), l: l * scale, w: w * scale, qty: Math.floor(qty), lock: false }];
  });
  return { rows, skipped: lines.length - rows.length };
}
