import { describe, expect, it } from "vitest";
import { makePlan, MAX_PIECES, parseList, type Part, type Plan, type Rect, type Stock } from "./cut";

const STOCK: Stock = { l: 2440, w: 1220, kerf: 3, trim: 10 };
const part = (id: number, l: number, w: number, qty = 1, lock = false): Part => ({ id, name: `P${id}`, l, w, qty, lock });
const KITCHEN = [part(1, 720, 560, 8, true), part(2, 564, 560, 4), part(3, 716, 296, 8, true), part(4, 564, 300, 6), part(5, 2100, 100, 3), part(6, 450, 500, 5)];
const count = (p: Plan): number => p.sheets.reduce((n, s) => n + s.pieces.length, 0);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

/** Saws the sheet by following the plan, and fails if a cut is not edge to edge on a panel that exists. */
function saw(plan: Plan, stock: Stock): void {
  for (const sheet of plan.sheets) {
    const panels: Rect[] = [{ x: stock.trim, y: stock.trim, l: stock.l - 2 * stock.trim, w: stock.w - 2 * stock.trim }];
    for (const c of sheet.cuts) {
      const i = panels.findIndex((p) => near(p.x, c.panel.x) && near(p.y, c.panel.y) && near(p.l, c.panel.l) && near(p.w, c.panel.w));
      expect(i, "the panel being cut is on the table").toBeGreaterThanOrEqual(0);
      const [p] = panels.splice(i, 1);
      expect(near(c.span, c.across ? p.w : p.l)).toBe(true);
      const cutEnd = c.at + stock.kerf;
      if (c.across) panels.push({ ...p, l: c.at - p.x }, { ...p, x: cutEnd, l: p.x + p.l - cutEnd });
      else panels.push({ ...p, w: c.at - p.y }, { ...p, y: cutEnd, w: p.y + p.w - cutEnd });
    }
    for (const piece of sheet.pieces) {
      expect(panels.some((p) => near(p.x, piece.x) && near(p.y, piece.y) && near(p.l, piece.l) && near(p.w, piece.w)), "every piece comes out at its exact size").toBe(true);
    }
  }
}

describe("makePlan", () => {
  it("places every piece and can really be sawn, edge to edge", () => {
    const plan = makePlan(KITCHEN, STOCK);
    expect(count(plan)).toBe(34);
    saw(plan, STOCK);
  });
  it("holds for many random lists", () => {
    let s = 3;
    const r = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; };
    for (let k = 0; k < 40; k += 1) {
      const parts = Array.from({ length: 1 + r(6) }, (_, i) => part(i, 60 + r(1100), 60 + r(1100), 1 + r(5), r(2) === 0));
      const stock = { ...STOCK, kerf: [0, 3, 4.5][r(3)], trim: [0, 10][r(2)] };
      const plan = makePlan(parts, stock);
      expect(count(plan)).toBe(parts.reduce((n, p) => n + p.qty, 0));
      saw(plan, stock);
    }
  });
  it("marks each piece as finished exactly once", () => {
    for (const s of makePlan(KITCHEN, STOCK).sheets) {
      const done = s.cuts.flatMap((c) => (c.done === null ? [] : [c.done]));
      expect(new Set(done).size).toBe(done.length);
      expect(done.length).toBe(s.pieces.length);
    }
  });
  it("counts the width of the blade", () => {
    const four = [part(1, 1220, 610, 4)];
    expect(makePlan(four, { ...STOCK, kerf: 0, trim: 0 }).sheets).toHaveLength(1);
    expect(makePlan(four, { ...STOCK, kerf: 3, trim: 0 }).sheets).toHaveLength(2);
  });
  it("leaves out the trimmed edge", () => {
    const full = [part(1, 2440, 1220)];
    expect(makePlan(full, { ...STOCK, trim: 0 }).sheets).toHaveLength(1);
    expect(makePlan(full, STOCK).tooBig).toEqual([1]);
  });
  it("turns a piece only when the grain allows it", () => {
    expect(makePlan([part(1, 600, 2000)], STOCK).sheets[0].pieces[0].turned).toBe(true);
    expect(makePlan([part(1, 600, 2000, 1, true)], STOCK).tooBig).toEqual([1]);
    expect(makePlan(KITCHEN, STOCK).sheets.flatMap((s) => s.pieces).filter((p) => p.part === 1).every((p) => !p.turned)).toBe(true);
  });
  it("never uses fewer sheets than the wood needs, and reports the share used", () => {
    const plan = makePlan(KITCHEN, STOCK);
    expect(plan.sheets.length).toBeGreaterThanOrEqual(plan.atLeast);
    const wood = KITCHEN.reduce((n, p) => n + p.l * p.w * p.qty, 0);
    expect(plan.used).toBeCloseTo(wood / (plan.sheets.length * STOCK.l * STOCK.w));
  });
  it("still plans the other pieces when one is too big, and accepts an empty list", () => {
    const plan = makePlan([part(1, 3000, 500), part(2, 500, 500)], STOCK);
    expect([plan.tooBig, count(plan)]).toEqual([[1], 1]);
    expect(makePlan([], STOCK).sheets).toEqual([]);
  });
  it("gives the same plan for the same list, quickly even at the limit", () => {
    expect(makePlan(KITCHEN, STOCK)).toEqual(makePlan(KITCHEN, STOCK));
    const t = performance.now();
    expect(count(makePlan([part(1, 300, 200, 250), part(2, 410, 130, 250)], STOCK))).toBe(MAX_PIECES);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

describe("parseList", () => {
  it("reads spreadsheet rows, typed rows and Arabic digits", () => {
    expect(parseList("Side panel\t720\t560\t2\nDoor 2 716x296 4\nرف ٥٦٤ × ٣٠٠ × ٣").rows.map((r) => [r.name, r.l, r.w, r.qty])).toEqual([
      ["Side panel", 720, 560, 2], ["Door 2", 716, 296, 4], ["رف", 564, 300, 3]]);
  });
  it("converts units, assumes one piece, and counts the lines it could not read", () => {
    const { rows, skipped } = parseList("name,length,width,qty\nTop,120.5,60\n\nnotes", 10);
    expect(rows).toEqual([{ name: "Top", l: 1205, w: 600, qty: 1, lock: false }]);
    expect(skipped).toBe(2);
  });
});
