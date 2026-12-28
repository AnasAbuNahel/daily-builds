import { describe, expect, it } from "vitest";
import { costDish, impact, lineCost, roundUp, split, unitsLike, type Dish, type Item, type Rules, type Split } from "./cost";
import { cell, csv, readNumber } from "./format";

const rice: Item = { id: 1, name: "Rice", price: 40, size: 5, unit: "kg", usable: 100 };
const onion: Item = { id: 2, name: "Onion", price: 4, size: 1, unit: "kg", usable: 80 };
const egg: Item = { id: 3, name: "Egg", price: 18, size: 30, unit: "pc", usable: 100 };
const rules: Rules = { vat: 15, fee: 20, target: 30, step: 0.5 };
const dish = (more: Partial<Dish> = {}): Dish => ({ id: 1, name: "Rice bowl", portions: 4, lines: [{ item: 1, amount: 500, unit: "g" }, { item: 2, amount: 200, unit: "g" }, { item: 3, amount: 4, unit: "pc" }], packaging: 0.5, price: null, ...more });
const sum = (s: Split): number => s.food + s.packaging + s.tax + s.fee + s.left;

describe("ingredients", () => {
  it("costs an amount across units", () => {
    expect(lineCost(rice, 500, "g")).toBeCloseTo(4);
    expect(lineCost(rice, 0.5, "kg")).toBeCloseTo(4);
    expect(lineCost(egg, 4, "pc")).toBeCloseTo(2.4);
  });
  it("counts what is thrown away", () => {
    expect(lineCost(onion, 200, "g")).toBeCloseTo(1);
  });
  it("refuses what can't be worked out", () => {
    expect(lineCost(rice, 1, "l")).toBeNull();
    expect(lineCost(undefined, 1, "g")).toBeNull();
    expect(lineCost({ ...rice, size: 0 }, 1, "g")).toBeNull();
    expect(lineCost({ ...rice, usable: 0 }, 1, "g")).toBeNull();
    expect(unitsLike("ml")).toEqual(["ml", "l"]);
  });
});

describe("prices", () => {
  it("suggests a price that keeps the cost at the target, tax included", () => {
    const r = costDish(dish(), [rice, onion, egg], rules);
    expect(r.food).toBeCloseTo(7.4 / 4);
    expect((2.35 / 0.3) * 1.15).toBeCloseTo(9.008, 2);
    expect(r.suggested).toBe(9.5);
    expect(r.share).toBeLessThanOrEqual(30);
  });
  it("rounds up without jumping a step on decimal noise", () => {
    expect(roundUp(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(roundUp(9, 0.5)).toBe(9);
    expect(roundUp(9.01, 0.5)).toBe(9.5);
    expect(roundUp(1.2341, 0.001)).toBe(1.235);
  });
  it("splits a price into parts that add up to it", () => {
    const s = split(23, 5, 1, 15, 10);
    expect([s.tax, s.fee, s.left].map((n) => Math.round(n * 100) / 100)).toEqual([3, 2.3, 11.7]);
    expect(sum(s)).toBeCloseTo(23);
  });
  it("shows a loss when your own price is too low", () => {
    const r = costDish(dish({ price: 2 }), [rice, onion, egg], rules);
    expect(r.shop.left).toBeLessThan(0);
    expect(r.share).toBeGreaterThan(100);
    expect(sum(r.shop)).toBeCloseTo(2);
  });
  it("on an app, leaves at least what the shop leaves and less than one step more", () => {
    for (let k = 1; k <= 300; k += 1) {
      const own = k % 3 ? null : 4 + (k % 17);
      const rule: Rules = { vat: k % 2 ? 15 : 5, fee: 5 + (k % 30), target: 20 + (k % 25), step: [0.01, 0.25, 0.5, 1][k % 4] };
      const r = costDish(dish({ portions: 1 + (k % 6), packaging: k % 5, price: own }), [rice, onion, egg], rule);
      const app = r.app as Split;
      expect(app.left - r.shop.left).toBeGreaterThan(-1e-4);
      expect(app.left - r.shop.left).toBeLessThan(rule.step + 1e-6);
      expect(sum(app)).toBeCloseTo(app.price);
      if (own === null) expect(r.share).toBeLessThanOrEqual(rule.target + 1e-3);
    }
  });
  it("gives no app price when there is no fee, or when tax and fee take it all", () => {
    expect(costDish(dish(), [rice], { ...rules, fee: 0 }).app).toBeNull();
    expect(costDish(dish(), [rice], { ...rules, fee: 90 }).app).toBeNull();
  });
  it("copes with an empty dish and zero portions", () => {
    const r = costDish(dish({ lines: [], packaging: 0 }), [], rules);
    expect([r.food, r.suggested, r.share]).toEqual([0, 0, 0]);
    expect(costDish(dish({ portions: 0 }), [rice, onion, egg], rules).food).toBe(0);
  });
  it("shows which dishes a dearer ingredient touches", () => {
    const other = dish({ id: 2, lines: [{ item: 3, amount: 1, unit: "pc" }] });
    const hit = impact(rice, 10, [dish(), other], [rice, onion, egg], rules);
    expect(hit.map((h) => h.dish.id)).toEqual([1]);
    expect(hit[0].more).toBeCloseTo(0.1);
  });
});

describe("reading and saving", () => {
  it("reads numbers as people type them", () => {
    expect(["12.5", "١٢٫٥", "12,5", "1,250", "۱۲", " 1 000 ", ".5", "3."].map(readNumber)).toEqual([12.5, 12.5, 12.5, 1250, 12, 1000, 0.5, 3]);
    expect(["", "abc", "-4", "1.2.3", "1e5"].map(readNumber)).toEqual([null, null, null, null, null]);
  });
  it("writes a safe file for Excel", () => {
    expect(cell("=1+1")).toBe(`"'=1+1"`);
    expect(csv([['Say "hi"', 2.5]])).toBe('\ufeff"Say ""hi""",2.5\r\n');
  });
});
