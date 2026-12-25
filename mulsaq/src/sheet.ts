import { encode, type Bars } from "./barcode";

/** Paper sizes in millimetres, and where each label lands on them. */
export interface Paper { id: string; roll: boolean; page: [number, number]; label: [number, number]; cols: number; rows: number; gap: number }
export interface Product { id: number; ar: string; en: string; price: number; was: number; code: string; qty: number }
export interface Spot { x: number; y: number }

const A4: [number, number] = [210, 297];
const sheet = (cols: number, rows: number, w: number, h: number, gap: number): Paper => ({ id: `${cols * rows}`, roll: false, page: A4, label: [w, h], cols, rows, gap });
const roll = (w: number, h: number): Paper => ({ id: `r${w}`, roll: true, page: [w, h], label: [w, h], cols: 1, rows: 1, gap: 0 });
export const PAPERS: Paper[] = [
  sheet(2, 4, 99.1, 67.7, 2.5), sheet(3, 7, 63.5, 38.1, 2.5), sheet(3, 8, 70, 37, 0), sheet(4, 10, 52.5, 29.7, 0), sheet(5, 13, 38.1, 21.2, 2.5),
  roll(50, 30), roll(40, 25),
];
export const MAX_LABELS = 1000;
export const MAX_QTY = 500;

/** Label positions on one page. The grid sits in the middle of the paper, as label sheets are cut. */
export function spots(p: Paper): Spot[] {
  const [w, h] = p.label;
  const left = (p.page[0] - p.cols * w - (p.cols - 1) * p.gap) / 2;
  const top = (p.page[1] - p.rows * h) / 2;
  return Array.from({ length: p.cols * p.rows }, (_, i) => ({ x: left + (i % p.cols) * (w + p.gap), y: top + Math.floor(i / p.cols) * h }));
}

/** Pages of product ids. `null` marks a label that is left empty, such as those already used on the first sheet. */
export function pages(products: Product[], p: Paper, skip: number): (number | null)[][] {
  const each = p.cols * p.rows;
  const labels = products.flatMap((x) => Array.from({ length: Math.min(x.qty, MAX_QTY) }, () => x.id)).slice(0, MAX_LABELS);
  if (labels.length === 0) return [];
  const all: (number | null)[] = [...Array.from({ length: p.roll ? 0 : Math.min(skip, each - 1) }, () => null), ...labels];
  return Array.from({ length: Math.ceil(all.length / each) }, (_, i) => all.slice(i * each, (i + 1) * each));
}

const WIDEST = 0.33;
export const NARROWEST = 0.2;
/** Width of the thinnest bar in millimetres for a barcode of so many modules, quiet zones included. */
export const barWidth = (modules: number, room: number): number => Math.min(WIDEST, room / modules);
export const modulesOf = (b: Bars): number => b.modules.length + b.quiet[0] + b.quiet[1];
const PAD = 1;
/** The width left for a barcode on a label, in millimetres. */
export const roomFor = (p: Paper): number => p.label[0] - 2 * PAD;
export const tooLong = (code: string, p: Paper): boolean => { const r = encode(code); return r.ok && barWidth(modulesOf(r.bars), roomFor(p)) < NARROWEST; };

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const latin = (s: string): string => s.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))).replace(/٫/g, ".").replace(/٬/g, "");
const amount = (s: string): number | null => (/^\d{1,3}(,\d{3})+(\.\d+)?$|^\d+(\.\d+)?$/.test(s) ? Number(s.replace(/,/g, "")) : null);
const MIN_CODE_DIGITS = 7;

/**
 * Reads rows copied from a spreadsheet, whatever the order of the columns: Arabic text is the Arabic name, other text is
 * the English name, a long number is the barcode, then the first short number is the price and the second the label count.
 */
export function parseProducts(text: string): { rows: Omit<Product, "id">[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows = lines.flatMap((line) => {
    const row = { ar: "", en: "", price: 0, was: 0, code: "", qty: 1 };
    let numbers = 0;
    for (const cell of line.split(line.includes("\t") ? "\t" : /[;؛،]|,(?!\d{3}\b)/).map((c) => latin(c.trim())).filter(Boolean)) {
      const n = amount(cell);
      if (!row.code && (new RegExp(`^\\d{${MIN_CODE_DIGITS},}$`).test(cell) || /^(?=.*\d)(?=.*[A-Za-z-])[\w-]+$/.test(cell))) row.code = cell;
      else if (n !== null) { if (numbers === 0) row.price = n; else if (numbers === 1) row.qty = Math.min(Math.round(n), MAX_QTY); numbers += 1; }
      else if (/[\u0600-\u06FF]/.test(cell)) row.ar ||= cell;
      else row.en ||= cell;
    }
    return (row.ar || row.en) && (numbers > 0 || row.code) ? [row] : [];
  });
  return { rows, skipped: lines.length - rows.length };
}
