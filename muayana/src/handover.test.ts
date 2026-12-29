import { describe, expect, it } from "vitest";
import { readNumber } from "./format";
import { KINDS, PARTS, settle, type Mark, type Reading, type Terms } from "./handover";
import { T } from "./i18n";
import { blank, message, sample, TERMS } from "./work";

const out: Reading = { time: "2027-01-10T10:00", km: 1000, fuel: 8 };
const same: Reading = { time: "2027-01-13T10:00", km: 1500, fuel: 8 };
const terms: Terms = TERMS; // 3 days, 250 km a day
const mark = (change: Partial<Mark> = {}): Mark => ({ id: 1, part: "hood", kind: "dent", x: 0, y: 0, stage: "return", cost: null, ...change });

describe("damage", () => {
  it("never charges for what was there at pickup", () => {
    const r = settle(out, same, [mark({ stage: "pickup", cost: 900 })], terms);
    expect(r).toMatchObject({ total: 0, refund: 1000, owed: 0, charges: [] });
  });
  it("uses the price list unless a cost was entered, and zero is a real cost", () => {
    expect(settle(out, same, [mark()], terms).total).toBe(350);
    expect(settle(out, same, [mark(), mark({ cost: 99.5 })], terms).total).toBe(449.5);
    expect(settle(out, same, [mark({ cost: 0 })], terms).charges).toEqual([{ what: "damage", count: 1, amount: 0 }]);
  });
});

describe("distance and fuel", () => {
  it("charges only the kilometres above what is included", () => {
    expect(settle(out, { ...same, km: 1750 }, [], terms).total).toBe(0);
    expect(settle(out, { ...same, km: 1751 }, [], terms).charges).toEqual([{ what: "km", count: 1, amount: 0.5 }]);
  });
  it("treats zero included kilometres as unlimited", () => {
    expect(settle(out, { ...same, km: 90000 }, [], { ...terms, kmPerDay: 0 })).toMatchObject({ total: 0, allowed: null, driven: 89000 });
  });
  it("charges missing fuel but gives nothing for extra fuel", () => {
    expect(settle(out, { ...same, fuel: 5 }, [], terms).total).toBe(60);
    expect(settle({ ...out, fuel: 2 }, same, [], terms).total).toBe(0);
  });
});

describe("late return", () => {
  it.each([["10:00", 0], ["11:00", 0], ["11:01", 2], ["12:00", 2], ["12:01", 3]])("back at %s counts %i hours", (time, hours) => {
    const r = settle(out, { ...same, time: `2027-01-13T${time}` }, [], terms);
    expect(r.charges.find((c) => c.what === "late")?.count ?? 0).toBe(hours);
  });
  it("works out the due time across a month's end", () => {
    expect(settle({ ...out, time: "2028-02-27T23:30" }, { ...same, time: "2028-03-01T23:30" }, [], terms)).toMatchObject({ due: "2028-03-01T23:30", total: 0, problems: [] });
  });
});

describe("the deposit", () => {
  it("splits into what goes back and what is still owed, never both", () => {
    for (let cost = 0; cost <= 2000; cost += 125) {
      const r = settle(out, same, [mark({ cost })], terms);
      expect(r.refund - r.owed).toBe(1000 - cost);
      expect(Math.min(r.refund, r.owed)).toBe(0);
    }
  });
  it("adds decimals without leftovers", () => {
    expect(settle(out, same, [mark({ cost: 0.1 }), mark({ cost: 0.2 })], { ...terms, deposit: 0.3 })).toMatchObject({ total: 0.3, refund: 0, owed: 0 });
  });
});

it("reports readings that can't be right instead of charging for them", () => {
  const r = settle(out, { time: "2027-01-09T10:00", km: 900, fuel: 8 }, [], terms);
  expect(r).toMatchObject({ problems: ["km", "time"], total: 0, driven: 0 });
});

it("settles the example with every kind of charge", () => {
  const w = sample("en");
  const r = settle(w.pickup, w.back, w.marks, w.terms);
  expect(r.charges.map((c) => [c.what, c.count, c.amount])).toEqual([["damage", 2, 480], ["km", 120, 60], ["fuel", 2, 40], ["late", 3, 75]]);
  expect(r).toMatchObject({ total: 655, refund: 345 });
});

it("writes the customer's message from the same numbers", () => {
  const w = sample("en");
  const text = message(T.en, w, settle(w.pickup, w.back, w.marks, w.terms), (n) => `${n} SAR`);
  expect(text).toContain("- Scratch: left front door: 200 SAR");
  expect(text).toContain("- Late return (3 hours): 75 SAR");
  expect(text).toContain("Total: 655 SAR\nGive back 345 SAR");
  expect(text).not.toContain("front bumper");
});

it("starts a new handover empty but keeps the company's terms", () => {
  const w = blank("2027-02-01T09:00", sample("ar"));
  expect(w).toMatchObject({ car: "", marks: [], terms: TERMS, currency: "SAR" });
  expect(settle(w.pickup, w.back, w.marks, w.terms)).toMatchObject({ total: 0, problems: [] });
});

it("names every part and kind of damage differently in both languages", () => {
  for (const t of [T.ar, T.en]) {
    expect(new Set(PARTS.map((p) => t.parts[p])).size).toBe(PARTS.length);
    expect(new Set(KINDS.map((k) => t.kinds[k])).size).toBe(KINDS.length);
    expect(Object.values(t.parts).join()).not.toContain("undefined");
  }
});

it("reads Arabic digits and separators", () => {
  expect(["٤٢٬١٥٠", "42,150", "0,5", "٠٫٥", "x", ""].map(readNumber)).toEqual([42150, 42150, 0.5, 0.5, null, null]);
});
