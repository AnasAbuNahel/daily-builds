import { describe, expect, it } from "vitest";
import { readNumber } from "./format";
import { contents, countOf, MAX_LOADS, placed, plan, waysOf, type Block, type Carton, type Container, type Load } from "./pack";
import { T } from "./i18n";
import { boxOf, message, sample, SIZES, TYPICAL } from "./work";

const box: Container = { l: 400, w: 200, h: 200, doorW: 200, doorH: 200, maxKg: 10000 };
const carton = (change: Partial<Carton> = {}): Carton => ({ id: 1, name: "", l: 50, w: 50, h: 50, kg: 10, qty: 1, upright: true, top: true, ...change });
const all = (l: Load): Block[] => l.steps.flatMap(placed);
const loaded = (l: Load, id: number): number => all(l).filter((b) => b.id === id).reduce((n, b) => n + countOf(b), 0);

interface Solid { id: number; from: number[]; to: number[] }
const solids = (l: Load): Solid[] => all(l).map((b) => ({ id: b.id, from: [b.x, b.y, b.z], to: [b.x + b.nx * b.a, b.y + b.ny * b.b, b.z + b.nz * b.c] }));

/** Everything that must hold for any load. */
function check(l: Load, cartons: Carton[], c: Container): void {
  const s = solids(l), kind = (id: number): Carton => cartons.find((x) => x.id === id)!;
  s.forEach((p, i) => {
    [c.l, c.w, c.h].forEach((size, k) => { expect(p.from[k]).toBeGreaterThanOrEqual(0); expect(p.to[k]).toBeLessThanOrEqual(Math.round(size * 10)); });
    for (const q of s.slice(i + 1)) expect([0, 1, 2].some((k) => p.to[k] <= q.from[k] || q.to[k] <= p.from[k])).toBe(true);
    if (p.from[2] > 0) {
      const under = s.find((q) => q.to[2] === p.from[2] && [0, 1].every((k) => q.from[k] <= p.from[k] && q.to[k] >= p.to[k]));
      expect(under).toBeDefined();
      expect(kind(under!.id).top).toBe(true);
      expect(kind(under!.id).kg).toBeGreaterThanOrEqual(kind(p.id).kg);
    }
  });
  for (const b of all(l)) {
    if (kind(b.id).upright) expect(b.c).toBe(Math.round(kind(b.id).h * 10));
    if (!kind(b.id).top) expect(b.nz).toBe(1);
  }
  expect(l.kg).toBeLessThanOrEqual(c.maxKg + 1e-6);
  expect(all(l).reduce((n, b) => n + countOf(b), 0)).toBe(l.count);
}

describe("plan", () => {
  it("fills a container that cartons divide exactly", () => {
    const p = plan([carton({ qty: 128 })], box);
    expect(p.loads).toHaveLength(1);
    expect(p.loads[0]).toMatchObject({ count: 128, kg: 1280, used: 400, centre: 0.5 });
    expect(p.loads[0].volume).toBeCloseTo(16);
    expect(p.loads[0].steps).toHaveLength(1);
    expect(p.loads[0].steps[0].times).toBe(8);
  });
  it("opens another container for the one that doesn't fit", () => {
    expect(plan([carton({ qty: 129 })], box).loads.map((l) => l.count)).toEqual([128, 1]);
  });
  it("stops at the weight limit", () => {
    const p = plan([carton({ qty: 100, kg: 200 })], box);
    expect(p.loads.map((l) => l.count)).toEqual([50, 50]);
  });
  it("refuses what is too big or too heavy, and still loads the rest", () => {
    const p = plan([carton({ id: 1, l: 500 }), carton({ id: 2, kg: 20000 }), carton({ id: 3, qty: 4 })], box);
    expect(p.refused).toEqual([{ id: 1, reason: "size" }, { id: 2, reason: "weight" }]);
    expect(p.loads[0].count).toBe(4);
  });
  it("measures cartons against the door, not only the inside", () => {
    expect(plan([carton({ h: 235 })], TYPICAL.c40).refused).toHaveLength(1);
    expect(plan([carton({ h: 235 })], TYPICAL.hc40).refused).toHaveLength(0);
  });
  it("lays a carton on its side only when allowed", () => {
    const tall = { l: 40, w: 40, h: 210 };
    expect(waysOf(carton({ ...tall, upright: true }), box)).toHaveLength(0);
    expect(plan([carton({ ...tall, upright: false })], box).loads[0].count).toBe(1);
  });
  it("puts nothing on cartons that can't carry", () => {
    const p = plan([carton({ qty: 64, top: false })], box);
    expect(p.loads.map((l) => l.count)).toEqual([32, 32]);
  });
  it("puts the light on the heavy", () => {
    const cartons = [carton({ id: 1, kg: 5, qty: 64 }), carton({ id: 2, kg: 30, qty: 64 })];
    const p = plan(cartons, box);
    expect(p.loads).toHaveLength(1);
    check(p.loads[0], cartons, box);
  });
  it("gives up after the most containers it plans", () => {
    const p = plan([carton({ qty: 128 * (MAX_LOADS + 1) })], box);
    expect(p.loads).toHaveLength(MAX_LOADS);
    expect(p.left).toBe(128);
  });
  it("has nothing to do without cartons", () => {
    expect(plan([carton({ qty: 0 }), carton({ id: 2, l: 0 })], box)).toEqual({ loads: [], refused: [], left: 0 });
  });
  it("finds the centre of gravity of a short load near the front", () => {
    expect(plan([carton({ qty: 16 })], box).loads[0].centre).toBeCloseTo(0.0625);
  });
  it("moves heavy walls towards the middle", () => {
    // Heavy cartons fill walls best, so on their own they would all end up at the front.
    const cartons = [carton({ id: 1, kg: 60, qty: 64 }), carton({ id: 2, l: 48, w: 48, h: 48, kg: 5, qty: 48, top: false, upright: true })];
    const p = plan(cartons, { ...box, l: 600 });
    check(p.loads[0], cartons, { ...box, l: 600 });
    expect(Math.abs(p.loads[0].centre - 0.5)).toBeLessThan(0.1);
  });
  it("gives the same plan every time", () => {
    const w = sample("en");
    expect(plan(w.cartons, boxOf(w, "c20"))).toEqual(plan(w.cartons, boxOf(w, "c20")));
  });
  it("keeps every rule for the example in every size, and loses nothing", () => {
    const w = sample("en");
    for (const size of SIZES) {
      const c = boxOf(w, size), p = plan(w.cartons, c);
      p.loads.forEach((l) => check(l, w.cartons, c));
      expect(p.loads.reduce((n, l) => n + l.count, 0) + p.left).toBe(w.cartons.reduce((n, x) => n + x.qty, 0));
    }
  });
  it("keeps every rule for 60 made-up orders", () => {
    let seed = 7;
    const roll = (from: number, to: number): number => { seed = (seed * 48271) % 2147483647; return from + (seed % (to - from + 1)); };
    for (let i = 0; i < 60; i++) {
      const cartons = Array.from({ length: roll(1, 6) }, (_, k) => carton({ id: k + 1, l: roll(150, 1200) / 10, w: roll(150, 900) / 10, h: roll(100, 900) / 10, kg: roll(1, 60), qty: roll(1, 80), upright: roll(0, 1) === 1, top: roll(0, 3) > 0 }));
      const p = plan(cartons, TYPICAL.c20);
      p.loads.forEach((l) => check(l, cartons, TYPICAL.c20));
      for (const c of cartons) if (p.left === 0) expect(p.loads.reduce((n, l) => n + loaded(l, c.id), 0)).toBe(c.qty);
    }
  });
});

describe("contents", () => {
  it("adds up equal walls", () => {
    const [step] = plan([carton({ qty: 128 })], box).loads[0].steps;
    expect(contents(step)).toEqual([{ id: 1, n: 128 }]);
  });
});

describe("message", () => {
  it("numbers the walls and says what stayed out", () => {
    const w = { ...sample("en"), size: "own" as const, own: { l: 400, w: 200, h: 200, maxKg: 10000 }, cartons: [carton({ name: "Books", qty: 128 }), carton({ id: 2, name: "Mast", l: 900 })] };
    expect(message(T.en, w, plan(w.cartons, box), (id) => w.cartons[id - 1].name).split("\n")).toEqual(["Loading sheet: Example order", "Some cartons can't be loaded", "Mast doesn't fit through the doors or inside.", "Walls 1 to 8: 128 × Books"]);
  });
});

describe("readNumber", () => {
  it("reads Arabic digits and commas", () => { expect(readNumber("١٢٫٥")).toBe(12.5); expect(readNumber("1,200")).toBe(1200); });
  it("refuses what isn't a number", () => { expect(readNumber("12 cm")).toBeNull(); });
});
