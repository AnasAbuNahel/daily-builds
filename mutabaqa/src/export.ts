import { sum, type Match, type Outcome } from "./match";
import { UNIT, type Entry } from "./read";

const DAY = 86400000;
const iso = (day: number | null): string => (day === null ? "" : new Date(day * DAY).toISOString().slice(0, 10));
const plain = (v: number): string => (v / UNIT).toFixed(v % 10 === 0 ? 2 : 3);
/** Quotes a cell, and stops text that starts like a formula from running when the file is opened in Excel. */
const text = (s: string): string => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

/** One line for each match, then the deposits and invoices left over. */
export function toCsv(o: Outcome, bank: Entry[], inv: Entry[], head: string[], status: (m: Match) => string, left: [string, string]): string {
  const side = (list: Entry[]): string[] => (list.length === 0 ? ["", "", ""] : [[...new Set(list.map((e) => iso(e.date)))].filter(Boolean).join(" + "), text(list.map((e) => e.text).join(" + ")), plain(sum(list))]);
  const row = (state: string, b: Entry[], i: Entry[], diff: string): string => [text(state), ...side(b), ...side(i), diff].join(",");
  const lines = [
    head.map(text).join(","),
    ...o.matches.map((m) => row(status(m), bank.filter((e) => m.bank.includes(e.id)), inv.filter((e) => m.inv.includes(e.id)), plain(m.diff))),
    ...o.bank.map((e) => row(left[0], [e], [], "")),
    ...o.inv.map((e) => row(left[1], [], [e], "")),
  ];
  return `\ufeff${lines.join("\r\n")}\r\n`;
}
