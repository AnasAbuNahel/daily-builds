import type { Lang, Text } from "./i18n";
import { contents, type Carton, type Container, type Plan } from "./pack";

export const SIZES = ["c20", "c40", "hc40", "own"] as const;
export type Size = (typeof SIZES)[number];

/** Typical inside sizes. Weight limits are on the low side of what shipping lines publish. */
export const TYPICAL: Record<Exclude<Size, "own">, Container> = {
  c20: { l: 589, w: 235, h: 239, doorW: 234, doorH: 228, maxKg: 25000 },
  c40: { l: 1203, w: 235, h: 239, doorW: 234, doorH: 228, maxKg: 26600 },
  hc40: { l: 1203, w: 235, h: 269, doorW: 234, doorH: 258, maxKg: 26600 },
};

export interface Own { l: number; w: number; h: number; maxKg: number }
/** One shipment. `limit` lowers or raises the weight limit of the three standard sizes. */
export interface Work { ref: string; cartons: Carton[]; size: Size; own: Own; limit: number | null }

export const MAX_KINDS = 20;
export const OWN: Own = { l: 420, w: 200, h: 210, maxKg: 3000 };

export const boxOf = (w: Work, size: Size): Container =>
  size === "own" ? { l: w.own.l, w: w.own.w, h: w.own.h, doorW: w.own.w, doorH: w.own.h, maxKg: w.own.maxKg } : { ...TYPICAL[size], maxKg: w.limit ?? TYPICAL[size].maxKg };

export const newCarton = (cartons: Carton[]): Carton => ({ id: Math.max(0, ...cartons.map((c) => c.id)) + 1, name: "", l: 60, w: 40, h: 40, kg: 10, qty: 10, upright: true, top: true });

/** An invented order of household goods. */
export const sample = (lang: Lang): Work => {
  const names = lang === "ar" ? ["بلاط أرضيات", "خلاطات مطبخ", "كراسي قابلة للطي", "أطقم قدور", "مصابيح زجاجية"] : ["Floor tiles", "Kitchen blenders", "Folding chairs", "Cookware sets", "Glass lamps"];
  const rows: Omit<Carton, "id" | "name">[] = [
    { l: 62, w: 32, h: 26, kg: 28, qty: 260, upright: true, top: true },
    { l: 48, w: 36, h: 40, kg: 9, qty: 220, upright: true, top: true },
    { l: 96, w: 50, h: 22, kg: 14, qty: 120, upright: false, top: true },
    { l: 58, w: 58, h: 34, kg: 16, qty: 110, upright: true, top: true },
    { l: 45, w: 45, h: 60, kg: 6, qty: 36, upright: true, top: false },
  ];
  return { ref: lang === "ar" ? "طلبية تجريبية" : "Example order", cartons: rows.map((r, i) => ({ id: i + 1, name: names[i], ...r })), size: "hc40", own: OWN, limit: null };
};

export const blank = (old: Work): Work => ({ ...old, ref: "", cartons: [newCarton([])] });

/** The message for the warehouse. Line by line, so it reads well in a chat. */
export function message(t: Text, w: Work, p: Plan, nameOf: (id: number) => string): string {
  const lines = [[t.sheet, w.ref].filter(Boolean).join(": "), p.refused.length > 0 ? t.partly : t.need(p.loads.length, w.size), ...p.refused.map((r) => t.refused[r.reason](nameOf(r.id)))];
  p.loads.forEach((load, i) => {
    if (p.loads.length > 1) lines.push("", t.containerN(i + 1, w.size));
    let wall = 1;
    for (const s of load.steps) {
      lines.push(`${t.walls(wall, s.times)}: ${contents(s).map((c) => `${c.n} × ${nameOf(c.id)}`).join(t.comma)}`);
      wall += s.times;
    }
  });
  return lines.join("\n");
}
