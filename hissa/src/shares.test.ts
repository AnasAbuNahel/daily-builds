import { describe, expect, it } from "vitest";
import { T, money } from "./i18n";
import { building, nextMonth, share, split, RULES, type Cost, type Flat } from "./shares";
import { addMonth, message, sample } from "./work";

const flat = (id: number, more: Partial<Flat> = {}): Flat => ({ id, door: `${id}`, floor: 1, resident: "", area: 100, people: 4, vacant: false, before: 0, paid: 0, ...more });
const cost = (amount: number, more: Partial<Cost> = {}): Cost => ({ id: 1, name: "Cost", amount, rule: "equal", vacantToo: true, ...more });
const sum = (n: number[]): number => n.reduce((a, b) => a + b, 0);
const shares = (flats: Flat[], ...costs: Cost[]): number[] => share(flats, costs).bills.map((b) => b.share);

let seed = 5;
const roll = (n: number): number => { seed = (seed * 48271) % 2147483647; return seed % n; };

describe("split", () => {
  it("gives the left-over units to those rounded down the most", () => {
    expect(split(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(split(10, [1, 2, 4])).toEqual([1, 3, 6]);
  });
  it("never loses or invents a unit, and is never off by a whole one, on 2,000 made-up splits", () => {
    for (let i = 0; i < 2000; i++) {
      const weights = Array.from({ length: 1 + roll(40) }, () => roll(3) === 0 ? 0 : roll(30000) / 100), amount = roll(5_000_000), whole = sum(weights), parts = split(amount, weights);
      if (whole === 0) continue;
      expect(sum(parts)).toBe(amount);
      parts.forEach((p, k) => { expect(Math.abs(p - (amount * weights[k]) / whole)).toBeLessThan(1); if (weights[k] === 0) expect(p).toBe(0); });
    }
  });
  it("charges nobody when nobody has a weight", () => { expect(split(100, [0, 0])).toEqual([0, 0]); });
});

describe("share", () => {
  const flats = [flat(1, { floor: 0, area: 100, people: 2 }), flat(2, { floor: 1, area: 150, people: 6 }), flat(3, { floor: 3, area: 250, people: 0, vacant: true })];
  it("splits equally, by area, by people and by floor", () => {
    expect(shares(flats, cost(300))).toEqual([100, 100, 100]);
    expect(shares(flats, cost(1000, { rule: "area" }))).toEqual([200, 300, 500]);
    expect(shares(flats, cost(800, { rule: "people" }))).toEqual([200, 600, 0]);
    expect(shares(flats, cost(400, { rule: "floor" }))).toEqual([0, 100, 300]);
  });
  it("lets empty flats off when asked to", () => {
    expect(shares(flats, cost(300, { vacantToo: false }))).toEqual([150, 150, 0]);
    expect(shares(flats, cost(1000, { rule: "area", vacantToo: false }))).toEqual([400, 600, 0]);
  });
  it("says which costs nobody can be charged for", () => {
    const lift = cost(500, { rule: "floor" });
    expect(share([flat(1, { floor: 0 })], [lift]).stuck).toEqual([lift]);
    expect(share([flat(1)], [lift]).stuck).toEqual([]);
  });
  it("adds what is owed from before, and takes off what was received", () => {
    const [a, b] = share([flat(1, { before: 50, paid: 30 }), flat(2, { before: -20, paid: 100 })], [cost(200)]).bills;
    expect([a.due, a.left, b.due, b.left]).toEqual([150, 120, 80, -20]);
  });
  it("bills exactly what the building spent, for any mix of rules", () => {
    for (let i = 0; i < 200; i++) {
      const many = Array.from({ length: 2 + roll(30) }, (_, k) => flat(k, { floor: roll(9), area: 60 + roll(200), people: roll(8), vacant: roll(6) === 0 }));
      const costs = Array.from({ length: 1 + roll(8) }, (_, k) => cost(roll(900_000), { id: k, rule: RULES[roll(4)], vacantToo: roll(2) === 0 }));
      const s = share(many, costs);
      expect(sum(s.bills.map((b) => b.share))).toBe(sum(costs.map((c) => c.amount)) - sum(s.stuck.map((c) => c.amount)));
    }
  });
});

describe("a new month", () => {
  it("carries over what is left, both ways", () => {
    expect(nextMonth([flat(1, { paid: 40 }), flat(2, { paid: 130 })], [cost(200)]).map((f) => [f.before, f.paid])).toEqual([[60, 0], [-30, 0]]);
  });
  it("follows December with January", () => { expect(addMonth("2026-12", 1)).toBe("2027-01"); expect(addMonth("2027-01", -1)).toBe("2026-12"); });
});

describe("building", () => {
  it("numbers the flats by floor", () => {
    expect(building(2, 2, 120, false).map((f) => f.door)).toEqual(["101", "102", "201", "202"]);
    expect(building(1, 2, 120, true).map((f) => [f.door, f.floor])).toEqual([["1", 0], ["2", 0], ["101", 1], ["102", 1]]);
  });
});

describe("messages", () => {
  it("writes money with the decimals of its currency, and only when needed", () => {
    expect(money("en", "SAR")(123450)).toBe("1,234.50 SAR");
    expect(money("en", "SAR")(5000)).toBe("50 SAR");
    expect(money("en", "KWD")(1005)).toBe("1.005 KWD");
    expect(money("ar", "SAR")(123450)).toBe("1,234.50 ريال");
  });
  it("lists every cost on the bill, and the total", () => {
    const w = sample("en", "2027-01"), b = share(w.flats, w.costs).bills.find((x) => x.lines.length === w.costs.length)!, text = message(T.en, "en", w, b);
    for (const l of b.lines) expect(text).toContain(`${l.cost.name}: ${money("en", w.currency)(l.amount)}`);
    expect(text).toContain(money("en", w.currency)(b.due));
    expect(text).toContain("January 2027");
  });
});
