import { describe, expect, it } from "vitest";
import { toCsv } from "./export";
import { keyOf, names, reconcile, refs, sum, type Match } from "./match";
import { cells, entries, guess, readAmount, readDate, UNIT, type Entry } from "./read";

const e = (id: number, amount: number, text: string, date: number | null = 100): Entry => ({ id, amount: Math.round(amount * UNIT), text, date });
const rules = { days: 60, fee: 25 * UNIT };
const run = (bank: Entry[], inv: Entry[], fixed: Match[] = [], banned: string[] = []) => reconcile(bank, inv, rules, fixed, banned);
const brief = (m: Match[]): string[] => m.map((x) => `${keyOf(x)} ${x.why}${x.sure ? "!" : "?"}`);

describe("reading cells", () => {
  it("understands the ways amounts are written", () => {
    const all: [string, number | null][] = [["1,250.00", 1250], ["SAR 1250", 1250], ["1,250.5 ر.س", 1250.5], ["(80.5)", -80.5], ["75.00 DR", -75], ["75.00 CR", 75], ["-80", -80], ["1.250,75", 1250.75], ["١٬٢٥٠٫٥٠", 1250.5], ["3.125", 3.125], ["12/03/2026", null], ["INV-1042", null], ["Noor 12", null], ["", null]];
    for (const [s, v] of all) expect(readAmount(s), s).toBe(v === null ? null : v * UNIT);
  });
  it("reads dates day first, unless told otherwise, and rejects impossible ones", () => {
    const d = Date.UTC(2026, 11, 3) / 86400000;
    for (const s of ["2026-12-03", "03/12/2026", "3.12.26", "3 Dec 2026", "03-December-2026", "٠٣/١٢/٢٠٢٦", "2026-12-03 14:20"]) expect(readDate(s), s).toBe(d);
    expect(readDate("12/03/2026", true)).toBe(d);
    expect(readDate("31/02/2026")).toBeNull();
    expect(readDate("1042")).toBeNull();
  });
  it("splits quoted CSV", () => {
    expect(cells('\ufeffa,"b, ""c""",d\r\n1,"2\n3",4\n\n')).toEqual([["a", 'b, "c"', "d"], ["1", "2\n3", "4"]]);
  });
});

describe("finding the columns", () => {
  it("takes deposits from a statement with details above the table, and leaves payments out", () => {
    const g = guess("Account 0012345\nDate,Description,Debit,Credit,Balance\n01/12/2026,Opening,,,500.00\n02/12/2026,Rent,300.00,,200.00\n03/12/2026,\"Transfer, Noor INV-1042\",,\"1,250.00\",\"1,450.00\"");
    expect([g.date, g.amount]).toEqual([0, 3]);
    expect(entries(g)).toMatchObject({ out: 2, list: [{ amount: 1250 * UNIT, text: "Transfer, Noor INV-1042" }] });
  });
  it("does not mistake the invoice number for the amount, with or without headings", () => {
    const rows = "1042\tNoor\t2026-12-01\t1250.00\n1043\tBadr\t2026-12-02\t80.50";
    expect(guess(rows)).toMatchObject({ date: 2, amount: 3, head: null });
    const g = guess(`رقم الفاتورة\tالعميل\tالتاريخ\tالإجمالي\n${rows}`);
    expect(g.amount).toBe(3);
    expect(entries(g).list[1]).toMatchObject({ amount: 80.5 * UNIT, text: "1043 Badr" });
  });
  it("spots month-first dates from the rest of the column", () => {
    const { list } = entries(guess("date,amount\n12/03/2026,5.00\n12/25/2026,6.00"));
    expect(list[1].date! - list[0].date!).toBe(22);
  });
});

describe("recognising who and what", () => {
  it("compares references and names across spellings", () => {
    expect([...refs("INV-01042 / 7")]).toEqual(["1042"]);
    expect([...names("حوالة من شركة الأَنوار التجارية")]).toEqual([...names("انوار")]);
    expect([...names("Transfer from Noor Trading Co")]).toEqual(["noor"]);
  });
});

describe("matching", () => {
  it("is sure about an invoice number with the right amount, whatever the date", () => {
    expect(brief(run([e(1, 100, "inv1042", 900)], [e(1, 100, "INV-1041 A"), e(2, 100, "INV-1042 B")]).matches)).toEqual(["1=2 ref!"]);
  });
  it("is sure about a name only when there is no other choice", () => {
    expect(brief(run([e(1, 100, "Noor")], [e(1, 100, "701 Noor")]).matches)).toEqual(["1=1 name!"]);
    expect(brief(run([e(1, 100, "Noor", 130)], [e(1, 100, "701 Noor", 90), e(2, 100, "702 Noor", 120)]).matches), "oldest first").toEqual(["1=1 name?"]);
    const twice = run([e(1, 100, "Noor", 108), e(2, 100, "Noor", 124)], [e(1, 100, "701 Noor", 115), e(2, 100, "702 Noor", 94)]);
    expect(brief(twice.matches), "a payment goes to the invoice that came before it").toEqual(["1=2 name?", "2=1 name?"]);
  });
  it("joins one deposit to several invoices, and several deposits to one", () => {
    expect(brief(run([e(1, 300, "701 and 702")], [e(1, 100, "701"), e(2, 200, "702")]).matches)).toEqual(["1=1+2 refs!"]);
    expect(brief(run([e(1, 300, "Noor")], [e(1, 100, "701 Noor"), e(2, 200, "702 Noor"), e(3, 50, "703 Noor")]).matches)).toEqual(["1=1+2 sum?"]);
    expect(brief(run([e(1, 40, "Noor"), e(2, 60, "Noor")], [e(1, 100, "701 Noor")]).matches)).toEqual(["1+2=1 parts?"]);
    expect(run([e(1, 300, "Noor")], [e(1, 100, "701 Noor"), e(2, 200, "702 Noor"), e(3, 200, "703 Noor")]).matches, "two ways to reach 300").toEqual([]);
  });
  it("asks about bank fees, part payments and lone amounts instead of deciding", () => {
    const { matches } = run([e(1, 985, "Noor"), e(2, 400, "702"), e(3, 77, "cash")], [e(1, 1000, "701 Noor"), e(2, 900, "702 Badr"), e(3, 77, "703 Huda")]);
    expect(brief(matches)).toEqual(["1=1 fee?", "2=2 partial?", "3=3 amount?"]);
    expect(matches.map((m) => m.diff / UNIT)).toEqual([15, 500, 0]);
    expect(run([e(1, 77, "cash")], [e(1, 77, "a"), e(2, 77, "b")]).matches).toEqual([]);
    expect(run([e(1, 77, "cash", 300)], [e(1, 77, "a", 100)]).matches, "too long after").toEqual([]);
  });
  it("keeps what you linked and never offers again what you refused", () => {
    const bank = [e(1, 100, "701"), e(2, 100, "Noor")];
    const inv = [e(1, 100, "701 Noor"), e(2, 100, "702 Noor")];
    expect(brief(run(bank, inv).matches)).toEqual(["1=1 ref!", "2=2 name!"]);
    expect(brief(run(bank, inv, [], ["1=1"]).matches)).not.toContain("1=1 ref!");
    const hand: Match = { bank: [1], inv: [2], why: "hand", sure: true, diff: 0 };
    expect(brief(run(bank, inv, [hand]).matches)).toEqual(["1=2 hand!", "2=1 name!"]);
  });
  it("uses every line once and loses no money, on random lists", () => {
    let s = 3;
    const r = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; };
    const who = ["Noor", "Badr", "Huda", "Salma", ""];
    for (let k = 0; k < 60; k += 1) {
      const make = (n: number) => Array.from({ length: n }, (_, i) => e(i + 1, 10 * (1 + r(12)), `${r(2) ? 700 + r(20) : ""} ${who[r(5)]}`, 100 + r(40)));
      const [bank, inv] = [make(r(30)), make(r(30))];
      const o = run(bank, inv);
      const seen = [...o.matches.flatMap((m) => m.bank), ...o.bank.map((x) => x.id)].sort((a, b) => a - b);
      expect(seen).toEqual(bank.map((x) => x.id));
      expect([...o.matches.flatMap((m) => m.inv), ...o.inv.map((x) => x.id)].sort((a, b) => a - b)).toEqual(inv.map((x) => x.id));
      for (const m of o.matches) {
        expect(m.diff).toBe(sum(inv.filter((x) => m.inv.includes(x.id))) - sum(bank.filter((x) => m.bank.includes(x.id))));
        if (m.sure) expect(m.diff).toBe(0);
      }
    }
  });
  it("handles a thousand lines on each side quickly", () => {
    const make = (shift: number) => Array.from({ length: 1000 }, (_, i) => e(i + 1, 100 + ((i * 37) % 400), `${i % 3 ? 5000 + i : ""} ${["Noor", "Badr", "Huda"][i % 3]}`, 100 + (i % 90) + shift));
    const t = performance.now();
    expect(run(make(5), make(0)).matches.length).toBeGreaterThan(600);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

describe("the exported file", () => {
  it("lists every line once and cannot run as a formula in Excel", () => {
    const bank = [e(1, 300, "701, 702"), e(2, 5, "=HYPERLINK(1)")];
    const inv = [e(1, 100, "701 \"A\""), e(2, 200, "702"), e(3, 9.125, "703")];
    const csv = toCsv(run(bank, inv), bank, inv, ["Status", "Bank date", "Bank", "Deposit", "Invoice date", "Invoice", "Total", "Difference"], () => "ok", ["no invoice", "unpaid"]);
    expect(csv.startsWith("\ufeff")).toBe(true);
    expect(cells(csv)).toEqual([
      ["Status", "Bank date", "Bank", "Deposit", "Invoice date", "Invoice", "Total", "Difference"],
      ["ok", "1970-04-11", "701, 702", "300.00", "1970-04-11", '701 "A" + 702', "300.00", "0.00"],
      ["no invoice", "1970-04-11", "'=HYPERLINK(1)", "5.00", "", "", "", ""], ["unpaid", "", "", "", "1970-04-11", "703", "9.125", ""]]);
  });
});
