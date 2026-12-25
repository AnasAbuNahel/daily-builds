/** Turns a product code into bars. Widths count modules, the narrowest bar a symbol uses. */
export interface Bars { kind: "EAN-13" | "EAN-8" | "Code 128"; modules: string; quiet: [number, number]; text: string }
export type Problem = "check" | "letters" | "long";
export type Result = { ok: true; bars: Bars } | { ok: false; why: Problem; fix: string | null };

export const MAX_CODE = 24;

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const flip = (s: string): string => [...s].map((b) => (b === "1" ? "0" : "1")).join("");
const R = L.map(flip);
const G = R.map((s) => [...s].reverse().join(""));
/** Which of the six left digits use the G set: this is how EAN-13 carries its first digit. */
const FIRST = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** The last digit of an EAN or UPC number, worked out from the digits before it. */
export function checkDigit(body: string): number {
  const sum = [...body].reverse().reduce((n, d, i) => n + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}
const valid = (s: string): boolean => checkDigit(s.slice(0, -1)) === Number(s.at(-1));

function ean13(code: string): Bars {
  const d = [...code].map(Number);
  const left = d.slice(1, 7).map((n, i) => (FIRST[d[0]][i] === "L" ? L[n] : G[n])).join("");
  return { kind: "EAN-13", modules: `101${left}01010${d.slice(7).map((n) => R[n]).join("")}101`, quiet: [11, 7], text: code };
}
function ean8(code: string): Bars {
  const d = [...code].map(Number);
  return { kind: "EAN-8", modules: `101${d.slice(0, 4).map((n) => L[n]).join("")}01010${d.slice(4).map((n) => R[n]).join("")}101`, quiet: [7, 7], text: code };
}

/** Code 128 symbols 0 to 105, as six widths each: bar, space, bar, space, bar, space. */
export const CODE128 = ("212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 "
  + "223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 "
  + "112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 "
  + "311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 "
  + "122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 "
  + "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232").split(" ");
const STOP = "2331112";
const START_B = 104;
const START_C = 105;
const TO_B = 100;
const TO_C = 99;
const SPACE = 32;

const draw = (widths: string): string => [...widths].map((w, i) => (i % 2 === 0 ? "1" : "0").repeat(Number(w))).join("");

/** Symbol numbers for a text: pairs of digits share one symbol where that makes the code shorter. */
export function symbols128(text: string): number[] {
  const run = (i: number): number => /^\d*/.exec(text.slice(i))![0].length;
  const out: number[] = [];
  let pairs = run(0) >= 4 || (text.length === 2 && run(0) === 2);
  out.push(pairs ? START_C : START_B);
  let i = 0;
  while (i < text.length) {
    if (pairs) {
      if (run(i) >= 2) { out.push(Number(text.slice(i, i + 2))); i += 2; } else { out.push(TO_B); pairs = false; }
      continue;
    }
    const digits = run(i);
    const worth = i + digits === text.length ? digits >= 4 : digits >= 6;
    if (worth && digits % 2 === 0) { out.push(TO_C); pairs = true; continue; }
    out.push(text.charCodeAt(i) - SPACE);
    i += 1;
  }
  return [...out, out.reduce((n, v, k) => n + v * Math.max(k, 1), 0) % 103];
}

/** Picks the kind of barcode for a code: retail numbers become EAN, anything else becomes Code 128. */
export function encode(raw: string): Result {
  const code = raw.trim();
  if (!/^[ -~]+$/.test(code)) return { ok: false, why: "letters", fix: null };
  if (code.length > MAX_CODE) return { ok: false, why: "long", fix: null };
  if (/^\d{13}$/.test(code)) return valid(code) ? { ok: true, bars: ean13(code) } : { ok: false, why: "check", fix: code.slice(0, 12) + checkDigit(code.slice(0, 12)) };
  if (/^\d{12}$/.test(code) && valid(code)) return { ok: true, bars: { ...ean13(`0${code}`), text: code } };
  if (/^\d{8}$/.test(code) && valid(code)) return { ok: true, bars: ean8(code) };
  return { ok: true, bars: { kind: "Code 128", modules: symbols128(code).map((n) => draw(CODE128[n])).join("") + draw(STOP), quiet: [10, 10], text: code } };
}

/** The next unused number in the range kept for a shop's own products (EAN-13 numbers that start with 20). */
export function shopCode(used: string[]): string {
  const taken = new Set(used.map((c) => c.trim()));
  for (let n = 1; ; n += 1) {
    const body = `20${String(n).padStart(10, "0")}`;
    const code = body + checkDigit(body);
    if (!taken.has(code)) return code;
  }
}
