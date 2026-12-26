/** Reads a bank statement or an invoice list copied from Excel or saved as CSV. */
export interface Entry { id: number; date: number | null; amount: number; text: string }
export interface Guess { rows: string[][]; head: string[] | null; width: number; date: number; amount: number }

/** Amounts are whole thousandths, so that sums are exact and Gulf currencies with three decimals fit. */
export const UNIT = 1000;
export const MAX_ROWS = 1000;
const DAY = 86400000;

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const latin = (s: string): string => s.replace(/[٠-٩]/g, (d) => String(DIGITS.indexOf(d))).replace(/٫/g, ".").replace(/٬/g, ",");

const CURRENCY = "sar|aed|kwd|kd|qar|bhd|bd|omr|usd|eur|gbp|egp|jod|sr|dhs?|cr|[$€£]|ر\\.?س|د\\.?إ|د\\.?ك|ر\\.?ق|د\\.?ب|ر\\.?ع|ريال|درهم|دينار";
const EDGE = new RegExp(`^(${CURRENCY})\\.?(?=[-+(\\d])|(${CURRENCY})\\.?$`, "gi");
/** "1,250.00", "SAR 1250", "(80.5)", "1.250,75" and Arabic digits. Null when the cell is not an amount. */
export function readAmount(cell: string): number | null {
  let s = latin(cell).replace(/[\u200e\u200f\u2066-\u2069\s]/g, "").replace(EDGE, "").replace(/(.+)dr$/i, "-$1");
  const minus = /^-|-$|^\(.*\)$/.test(s);
  s = s.replace(/^[-+(]|[-)]$/g, "");
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$|^\d+,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  if (!/^\d{1,12}(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s) * UNIT) * (minus ? -1 : 1);
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const dayOf = (y: number, m: number, d: number): number | null => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return y > 1990 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.getTime() / DAY : null;
};
/** Day number for a date. `monthFirst` settles dates such as 03/04/2026. */
export function readDate(cell: string, monthFirst = false): number | null {
  const s = latin(cell).trim().toLowerCase();
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[t ].*)?$/.exec(s);
  if (iso) return dayOf(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const named = /^(\d{1,2})[- /]([a-z]{3})[a-z]*[- /,]+(\d{4}|\d{2})$/.exec(s);
  if (named) return dayOf(Number(named[3]) + (named[3].length === 2 ? 2000 : 0), MONTHS.indexOf(named[2]) + 1, Number(named[1]));
  const p = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?: .*)?$/.exec(s);
  if (!p) return null;
  const [a, b, y] = [Number(p[1]), Number(p[2]), Number(p[3]) + (p[3].length === 2 ? 2000 : 0)];
  return monthFirst ? dayOf(y, a, b) : dayOf(y, b, a);
}

/** Splits delimited text into cells, honouring quotes. The separator is whichever appears most in the first lines. */
export function cells(text: string): string[][] {
  const start = text.replace(/^\ufeff/, "").split(/\r?\n/).slice(0, 5).join("\n").replace(/"[^"]*"/g, "");
  const sep = ["\t", ";", ",", "؛"].map((c) => [c, start.split(c).length] as const).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const rows: string[][] = [[""]];
  let quoted = false;
  const body = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    const row = rows[rows.length - 1];
    if (c === '"' && quoted && body[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; }
    else if (c === '"' && (quoted || row[row.length - 1].trim() === "")) quoted = !quoted;
    else if (c === sep && !quoted) row.push("");
    else if (c === "\n" && !quoted) rows.push([""]);
    else row[row.length - 1] += c;
  }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

const IN = /credit|deposit|paid in|money in|دائن|إيداع|ايداع|وارد/i;
const SUM = /amount|total|value|المبلغ|مبلغ|الإجمالي|اجمالي|إجمالي|القيمة|قيمة/i;
const NOT_TEXT = /balance|debit|withdraw|vat|tax|رصيد|مدين|سحب|ضريبة/i;
const NUMBER = /\bno\b|no\.|number|\bid\b|رقم/i;
const WHEN = /date|تاريخ/i;
const DUE = /due|استحقاق/i;

/** Finds the heading and guesses which columns hold the date and the amount. */
export function guess(text: string): Guess {
  const all = cells(text);
  const width = Math.max(0, ...all.map((r) => r.length));
  const isHead = (r: string[]): boolean => r.filter(Boolean).length > 1 && r.every((c) => readAmount(c) === null && readDate(c) === null) && r.some((c) => WHEN.test(c) || SUM.test(c) || IN.test(c));
  const at = all.slice(0, 15).findIndex(isHead); // banks often print a few lines of details above the table
  const head = at >= 0 ? all[at] : null;
  const rows = all.slice(at + 1);
  const share = (i: number, test: (c: string) => boolean): number => rows.filter((r) => test(r[i] ?? "")).length / Math.max(rows.length, 1);
  const best = (score: (i: number) => number): number => {
    const scored = Array.from({ length: width }, (_, i) => score(i));
    const top = Math.max(0, ...scored);
    return top > 0 ? scored.indexOf(top) : -1;
  };
  const title = (i: number): string => head?.[i] ?? "";
  const date = best((i) => share(i, (c) => readDate(c) !== null) * (DUE.test(title(i)) ? 0.5 : 1));
  const amount = best((i) => {
    const some = share(i, (c) => readAmount(c) !== null && readDate(c) === null);
    if (some === 0 || i === date || NOT_TEXT.test(title(i))) return 0;
    if (NUMBER.test(title(i)) && !SUM.test(title(i))) return some * 0.01;
    return some + (IN.test(title(i)) ? 20 : SUM.test(title(i)) ? 10 : 0) + share(i, (c) => /[.,٫]\d{2,3}\D*$/.test(c)) * 2 + i * 0.001;
  });
  return { rows, head, width, date, amount };
}

/** Turns the rows into entries. Rows without money coming in are left out and counted. */
export function entries(g: Guess): { list: Entry[]; out: number } {
  if (g.amount < 0) return { list: [], out: g.rows.length };
  const dates = g.date < 0 ? [] : g.rows.map((r) => latin(r[g.date] ?? ""));
  const monthFirst = dates.some((d) => /^\d{1,2}[-/.](1[3-9]|2\d|3[01])[-/.]/.test(d)) && !dates.some((d) => /^(1[3-9]|2\d|3[01])[-/.]/.test(d));
  const skip = (i: number): boolean => i === g.date || i === g.amount || Boolean(g.head && (NOT_TEXT.test(g.head[i] ?? "") || WHEN.test(g.head[i] ?? "")));
  const list = g.rows.flatMap((r, i): Entry[] => {
    const amount = readAmount(r[g.amount] ?? "");
    if (amount === null || amount <= 0) return [];
    const text = r.filter((c, k) => c && !skip(k)).join(" ").replace(/\s+/g, " ");
    return [{ id: i + 1, amount, date: g.date < 0 ? null : readDate(r[g.date] ?? "", monthFirst), text }];
  });
  return { list: list.slice(0, MAX_ROWS), out: g.rows.length - Math.min(list.length, MAX_ROWS) };
}
