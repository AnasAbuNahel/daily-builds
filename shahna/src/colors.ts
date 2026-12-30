/** Carton colours in the drawings. The letter says the same thing, so colour is never the only sign. */
const FILLS = ["#d9a05b", "#efe9da", "#3f9279", "#d9582f", "#e894aa", "#8462ae", "#8d5c3c", "#74c3c9", "#78838e", "#a9c14c"];
const DARK = new Set([2, 3, 5, 6, 8]);

export interface Look { letter: string; fill: string; ink: string }
export const lookAt = (i: number): Look => ({ letter: String.fromCharCode(65 + (i % 26)), fill: FILLS[i % FILLS.length], ink: DARK.has(i % FILLS.length) ? "#fff" : "#1b1b1b" });

/** Mixes two #rrggbb colours. */
export function mix(a: string, b: string, part: number): string {
  const one = (s: string, i: number): number => parseInt(s.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(one(a, i) * (1 - part) + one(b, i) * part).toString(16).padStart(2, "0")).join("")}`;
}
