import { describe, expect, it } from "vitest";
import { autoSeat, blocked, issues, MAX_PARTIES, MAX_TABLES, parseGuests, partiesAt, people, type Party, type Table } from "./seat";

const party = (id: number, size: number, group = "", extra: Partial<Party> = {}): Party => ({ id, name: `P${id}`, size, group, front: false, apart: [], ...extra });
const tables = (n: number, seats = 10): Table[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, seats }));

describe("autoSeat", () => {
  it("never overfills a table or seats rivals together, on many random lists", () => {
    let s = 5;
    const r = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; };
    for (let k = 0; k < 40; k += 1) {
      const list = Array.from({ length: 5 + r(35) }, (_, i) => party(i + 1, 1 + r(7), ["", "a", "b", "c"][r(4)], { front: r(6) === 0, apart: r(4) === 0 ? [1 + r(5)].filter((x) => x !== i + 1) : [] }));
      const hall = Array.from({ length: 1 + r(12) }, (_, i) => ({ id: i + 1, seats: 4 + r(9) }));
      const seating = autoSeat(list, hall);
      expect(issues(list, hall, seating)).toEqual([]);
      for (const p of list.filter((q) => !(q.id in seating))) {
        for (const t of hall) expect(blocked(p, t, list, seating), "a party waits only when no table can take it").not.toBeNull();
      }
    }
  });
  it("gives each group its own table when the numbers allow it", () => {
    const list = ["a", "b", "c"].flatMap((g, i) => [4, 3, 2, 1].map((size, j) => party(i * 10 + j, size, g)));
    const seating = autoSeat(list, tables(3));
    expect(Object.keys(seating)).toHaveLength(12);
    for (const t of tables(3)) expect(new Set(partiesAt(list, seating, t.id).map((p) => p.group)).size).toBe(1);
  });
  it("finds the exact fit when every chair is needed", () => {
    const list = [6, 6, 5, 5, 4, 4, 3, 3, 2, 2].map((n, i) => party(i + 1, n));
    expect(people(list.filter((p) => p.id in autoSeat(list, tables(4))))).toBe(40);
  });
  it("seats guests of honour closest to the stage", () => {
    const list = Array.from({ length: 12 }, (_, i) => party(i + 1, 5, "", { front: i > 9 }));
    const seating = autoSeat(list, tables(8));
    expect([seating[11], seating[12]]).toEqual([1, 1]);
  });
  it("leaves parties that already have a table where they are", () => {
    const list = Array.from({ length: 10 }, (_, i) => party(i + 1, 4, i % 2 ? "a" : "b"));
    expect(autoSeat(list, tables(5), { 1: 5, 2: 5 })).toMatchObject({ 1: 5, 2: 5 });
  });
  it("gives the same answer every time, quickly even for a full hall", () => {
    const list = Array.from({ length: MAX_PARTIES }, (_, i) => party(i + 1, 1 + (i % 4), `g${i % 8}`));
    const t = performance.now();
    const seating = autoSeat(list, tables(MAX_TABLES, 14));
    expect(performance.now() - t).toBeLessThan(2000);
    expect(people(list.filter((p) => p.id in seating))).toBe(750);
    expect(autoSeat(list, tables(MAX_TABLES, 14))).toEqual(seating);
  });
  it("copes with no tables, no guests and a party larger than any table", () => {
    expect(autoSeat([party(1, 3)], [])).toEqual({});
    expect(autoSeat([], tables(2))).toEqual({});
    expect(autoSeat([party(1, 12), party(2, 3)], tables(1))).toEqual({ 2: 1 });
  });
});

describe("rules for seating by hand", () => {
  const list = [party(1, 6), party(2, 5), party(3, 2, "", { apart: [1] })];
  it("says why a party cannot join a table", () => {
    expect(blocked(list[1], tables(1)[0], list, { 1: 1 })).toEqual({ why: "full", free: 4, other: null });
    expect(blocked(list[2], tables(1)[0], list, { 1: 1 })).toMatchObject({ why: "apart", other: 1 });
    expect(blocked(list[0], tables(1)[0], list, { 1: 1 }), "a party does not block itself").toBeNull();
  });
  it("reports a table that later becomes too small, and rivals already together", () => {
    expect(issues(list, [{ id: 1, seats: 7 }], { 1: 1, 3: 1 })).toEqual([
      { table: 1, why: "over", by: 1, pair: null }, { table: 1, why: "apart", by: 0, pair: [1, 3] }]);
  });
});

describe("parseGuests", () => {
  it("reads spreadsheet rows, Arabic digits and commas, and skips a heading", () => {
    const { rows, skipped } = parseGuests("Name\tGuests\tGroup\nSalem family\t4\tFriends\nعائلة الحربي، ٥، الأهل\nNoura\nOmar, Work\n\t3\nNobody, 0");
    expect(rows).toEqual([
      { name: "Salem family", size: 4, group: "Friends" }, { name: "عائلة الحربي", size: 5, group: "الأهل" },
      { name: "Noura", size: 1, group: "" }, { name: "Omar", size: 1, group: "Work" }]);
    expect(skipped).toBe(3);
  });
});
