import { describe, expect, it } from "vitest";
import { checkDigit, CODE128, encode, shopCode, symbols128 } from "./barcode";
import { barWidth, MAX_LABELS, pages, PAPERS, parseProducts, spots, type Product } from "./sheet";

const bars = (code: string) => { const r = encode(code); if (!r.ok) throw new Error(r.why); return r.bars; };
const product = (id: number, qty: number): Product => ({ id, ar: "", en: "", price: 1, was: 0, code: "", qty });

/** Reads Code 128 bars back to text, the way a scanner does. */
function scan128(modules: string): string {
  const widths = [...modules.matchAll(/1+|0+/g)].map((m) => m[0].length).join("");
  const found = Array.from({ length: (widths.length - 7) / 6 }, (_, i) => CODE128.indexOf(widths.slice(i * 6, i * 6 + 6)));
  const check = found.pop()!;
  expect(found.reduce((n, v, i) => n + v * Math.max(i, 1), 0) % 103).toBe(check);
  let pairs = found[0] === 105;
  return found.slice(1).map((v) => {
    if (pairs && v === 100) { pairs = false; return ""; }
    if (!pairs && v === 99) { pairs = true; return ""; }
    return pairs ? String(v).padStart(2, "0") : String.fromCharCode(v + 32);
  }).join("");
}

describe("retail barcodes", () => {
  it("works out check digits", () => {
    expect(checkDigit("400638133393")).toBe(1);
    expect(checkDigit("03600029145")).toBe(2);
    expect(checkDigit("9638507")).toBe(4);
  });
  it("draws EAN-13 and EAN-8 bar for bar", () => {
    expect(bars("4006381333931").modules).toBe("10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101");
    expect(bars("96385074").modules).toBe("1010001011010111101111010110111010101001110111001010001001011100101");
  });
  it("reads a 12-digit UPC number as EAN-13 with a leading zero", () => {
    expect(bars("036000291452")).toMatchObject({ kind: "EAN-13", text: "036000291452", modules: bars("0036000291452").modules });
  });
  it("catches a mistyped number and offers the right last digit", () => {
    expect(encode("4006381333932")).toEqual({ ok: false, why: "check", fix: "4006381333931" });
  });
  it("numbers the shop's own products without repeating one", () => {
    const list: string[] = [];
    for (let i = 0; i < 50; i += 1) list.push(shopCode(list));
    expect(new Set(list).size).toBe(50);
    expect(list.every((c) => c.startsWith("20") && bars(c).kind === "EAN-13")).toBe(true);
  });
});

describe("Code 128", () => {
  it("has a full table of different symbols, each 11 modules wide", () => {
    expect(new Set(CODE128).size).toBe(106);
    expect(CODE128.every((s) => [...s].reduce((n, w) => n + Number(w), 0) === 11)).toBe(true);
  });
  it("reads back exactly what went in", () => {
    let s = 9;
    const r = (n: number): number => { s = (s * 48271) % 2147483647; return s % n; };
    const all = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
    const codes = Array.from({ length: 300 }, () => Array.from({ length: 1 + r(20) }, () => (r(2) ? String(r(10)) : all[r(95)])).join("")).map((c) => `#${c}#`);
    for (const c of ["7", "42", "123", "1234", "12345", "AB123456", "AB1234567", "123456AB", all.slice(1, 25), ...codes]) if (c.length <= 24) expect(scan128(bars(c).modules)).toBe(c);
  });
  it("packs digits in pairs, and refuses Arabic letters and long codes", () => {
    expect(symbols128("123456")).toHaveLength(5);
    expect(encode("قهوة")).toMatchObject({ ok: false, why: "letters" });
    expect(encode("X".repeat(25))).toMatchObject({ ok: false, why: "long" });
  });
});

describe("label sheets", () => {
  it("keeps every label on the paper without overlaps", () => {
    for (const p of PAPERS) {
      const at = spots(p);
      expect(new Set(at.map((s) => `${s.x},${s.y}`)).size).toBe(p.cols * p.rows);
      for (const s of at) {
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeGreaterThanOrEqual(0);
        expect(s.x + p.label[0]).toBeLessThanOrEqual(p.page[0] + 1e-9);
        expect(s.y + p.label[1]).toBeLessThanOrEqual(p.page[1] + 1e-9);
      }
    }
  });
  it("skips labels already used, starts new pages, and stops at the limit", () => {
    const p = PAPERS[1];
    const out = pages([product(1, 20), product(2, 3), product(3, 0)], p, 4);
    expect(out.map((x) => x.length)).toEqual([21, 6]);
    expect(out[0].slice(0, 5)).toEqual([null, null, null, null, 1]);
    expect(out[1]).toEqual([1, 1, 1, 2, 2, 2]);
    expect(pages([product(1, 0)], p, 4)).toEqual([]);
    expect(pages([product(1, 2)], PAPERS[5], 4)).toEqual([[1], [1]]);
    expect(pages([1, 2, 3].map((i) => product(i, 9999)), PAPERS[5], 0)).toHaveLength(MAX_LABELS);
  });
  it("fits an EAN-13 on the smallest label at a size scanners accept", () => {
    expect(barWidth(95 + 18, Math.min(...PAPERS.map((p) => p.label[0])) - 2)).toBeGreaterThan(0.264);
  });
});

describe("parseProducts", () => {
  it("finds the columns in any order", () => {
    const { rows, skipped } = parseProducts("Barcode\tName\tPrice\n2000000000015\tقهوة عربية\tArabic coffee\t38.5\t12\nTea ،٤٫٢٥،٣\nLamp; 1,250.00; LMP-7\nno price here");
    expect(rows).toEqual([
      { ar: "قهوة عربية", en: "Arabic coffee", price: 38.5, was: 0, code: "2000000000015", qty: 12 },
      { ar: "", en: "Tea", price: 4.25, was: 0, code: "", qty: 3 },
      { ar: "", en: "Lamp", price: 1250, was: 0, code: "LMP-7", qty: 1 }]);
    expect(skipped).toBe(2);
  });
});
