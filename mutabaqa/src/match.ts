import { latin, type Entry } from "./read";

/** Why a deposit and an invoice belong together, strongest first. */
export type Why = "ref" | "refs" | "parts" | "name" | "fee" | "sum" | "partial" | "amount" | "hand";
export interface Match { bank: number[]; inv: number[]; why: Why; sure: boolean; diff: number }
export interface Rules { days: number; fee: number }
export interface Outcome { matches: Match[]; bank: Entry[]; inv: Entry[] }

const EARLY = 7; // days a payment may come before its invoice
const MAX_PARTS = 6;
const MAX_POOL = 24;

export const keyOf = (m: Pick<Match, "bank" | "inv">): string => `${[...m.bank].sort((a, b) => a - b).join("+")}=${[...m.inv].sort((a, b) => a - b).join("+")}`;
export const sum = (list: Entry[]): number => list.reduce((n, e) => n + e.amount, 0);

const COMMON = new Set(("transfer from payment inv invoice company trading establishment est ltd llc co the for ref and deposit local incoming customer account bank "
  + "حواله تحويل من الي سداد دفعه دفع فاتوره فواتير شركه موسسه تجاره تجاريه ايداع وارد وارده حساب بنك رقم عميل محليه نقدي مصنع مكتب").split(" "));
const plain = (s: string): string => latin(s).toLowerCase().normalize("NFKD").replace(/\p{M}|\u0640/gu, "")
  .replace(/[أإآٱ]/g, "ا").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه").replace(/ى/g, "ي");
/** Numbers of three digits or more, without leading zeros: invoice numbers survive "INV-01042" and "inv 1042". */
export const refs = (s: string): Set<string> => new Set([...plain(s).matchAll(/\d+/g)].map((m) => m[0].replace(/^0+/, "")).filter((d) => d.length >= 3));
/** Words that can identify a customer. */
export const names = (s: string): Set<string> => new Set([...plain(s).matchAll(/\p{L}+/gu)].map((m) => m[0]).map((w) => (w.length > 4 ? w.replace(/^(وال|بال|لل|ال)/, "") : w))
  .filter((w) => w.length >= 3 && !COMMON.has(w) && !COMMON.has(`ال${w}`)));
const meet = (a: Set<string>, b: Set<string>): number => [...a].filter((x) => b.has(x)).length;

/** Every way to reach a total with 2 to 6 of the entries, stopping at the second one found. */
function ways(pool: Entry[], total: number): Entry[][] {
  const list = pool.filter((e) => e.amount < total).sort((a, b) => b.amount - a.amount).slice(0, MAX_POOL);
  const rest = list.map((_, i) => sum(list.slice(i)));
  const found: Entry[][] = [];
  const go = (i: number, left: number, taken: Entry[]): void => {
    if (found.length > 1) return;
    if (left === 0) { found.push(taken); return; }
    if (i === list.length || taken.length === MAX_PARTS || rest[i] < left) return;
    if (list[i].amount <= left) go(i + 1, left - list[i].amount, [...taken, list[i]]);
    go(i + 1, left, taken);
  };
  go(0, total, []);
  return found;
}

/** Matches deposits to invoices. `fixed` matches are kept as they are, and pairs in `banned` are never offered again. */
export function reconcile(bank: Entry[], inv: Entry[], rules: Rules, fixed: Match[] = [], banned: string[] = []): Outcome {
  const no = new Set(banned);
  const matches = [...fixed];
  const freeB = new Map(bank.map((e) => [e.id, e]));
  const freeI = new Map(inv.map((e) => [e.id, e]));
  const known = (list: Entry[]) => new Map(list.map((e) => [e.id, { refs: refs(e.text), names: names(e.text) }]));
  const kb = known(bank);
  const ki = known(inv);
  for (const m of fixed) { m.bank.forEach((id) => freeB.delete(id)); m.inv.forEach((id) => freeI.delete(id)); }

  const add = (bs: Entry[], is: Entry[], why: Why, sure: boolean): void => {
    const m: Match = { bank: bs.map((e) => e.id), inv: is.map((e) => e.id), why, sure, diff: sum(is) - sum(bs) };
    if (no.has(keyOf(m)) || bs.some((e) => !freeB.has(e.id)) || is.some((e) => !freeI.has(e.id))) return;
    matches.push(m);
    m.bank.forEach((id) => freeB.delete(id));
    m.inv.forEach((id) => freeI.delete(id));
  };
  const gap = (b: Entry, i: Entry): number => (b.date === null || i.date === null ? 0 : b.date - i.date);
  const near = (b: Entry, i: Entry): boolean => gap(b, i) >= -EARLY && gap(b, i) <= rules.days;
  const cites = (b: Entry, i: Entry): boolean => meet(kb.get(b.id)!.refs, ki.get(i.id)!.refs) > 0;
  const named = (b: Entry, i: Entry): number => meet(kb.get(b.id)!.names, ki.get(i.id)!.names);
  const offered = (b: Entry, i: Entry): boolean => !no.has(keyOf({ bank: [b.id], inv: [i.id] }));
  const B = (): Entry[] => [...freeB.values()];
  const I = (): Entry[] => [...freeI.values()];
  const pairs = (test: (b: Entry, i: Entry) => boolean): [Entry, Entry][] => {
    const is = I();
    return B().flatMap((b) => is.filter((i) => test(b, i) && offered(b, i)).map((i): [Entry, Entry] => [b, i]));
  };
  /** Takes the best name match first, then pays the oldest invoice first. A pair is sure only when neither side had a choice. */
  const settle = (list: [Entry, Entry][], why: Why, sure: boolean): void => {
    const choices = new Map<string, number>();
    for (const [b, i] of list) for (const k of [`b${b.id}`, `i${i.id}`]) choices.set(k, (choices.get(k) ?? 0) + 1);
    const ranked = list.map(([b, i]) => ({ b, i, names: named(b, i), early: gap(b, i) < 0 ? 1 : 0 }))
      .sort((x, y) => y.names - x.names || x.early - y.early || (x.i.date ?? 0) - (y.i.date ?? 0) || (x.b.date ?? 0) - (y.b.date ?? 0));
    for (const { b, i } of ranked) add([b], [i], why, sure && choices.get(`b${b.id}`) === 1 && choices.get(`i${i.id}`) === 1);
  };

  settle(pairs((b, i) => b.amount === i.amount && cites(b, i)), "ref", true);
  for (const b of B()) {
    const cited = I().filter((i) => cites(b, i));
    if (cited.length > 1 && sum(cited) === b.amount) add([b], cited, "refs", true);
  }
  for (const i of I()) {
    const paid = B().filter((b) => cites(b, i));
    if (paid.length > 1 && sum(paid) === i.amount) add(paid, [i], "parts", true);
  }
  settle(pairs((b, i) => b.amount === i.amount && near(b, i) && named(b, i) > 0), "name", true);
  settle(pairs((b, i) => i.amount > b.amount && i.amount - b.amount <= rules.fee && (cites(b, i) || (near(b, i) && named(b, i) > 0))), "fee", false);
  for (const b of B()) {
    const found = ways(I().filter((i) => named(b, i) > 0 && near(b, i)), b.amount);
    if (found.length === 1) add([b], found[0], "sum", false);
  }
  for (const i of I()) {
    const found = ways(B().filter((b) => named(b, i) > 0 && near(b, i)), i.amount);
    if (found.length === 1) add(found[0], [i], "parts", false);
  }
  settle(pairs((b, i) => cites(b, i)), "partial", false);
  const same = pairs((b, i) => b.amount === i.amount && near(b, i));
  settle(same.filter(([b, i]) => same.filter((p) => p[0] === b).length === 1 && same.filter((p) => p[1] === i).length === 1), "amount", false);
  return { matches, bank: B(), inv: I() };
}
