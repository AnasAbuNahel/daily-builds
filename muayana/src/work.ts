import { costOf, newMarks, type Mark, type Reading, type Result, type Terms } from "./handover";
import type { Lang, Text } from "./i18n";

/** One handover, from pickup to return. */
export interface Work { car: string; plate: string; customer: string; pickup: Reading; back: Reading; marks: Mark[]; terms: Terms; currency: string }

export const TERMS: Terms = { days: 3, kmPerDay: 250, extraKm: 0.5, fuelEighth: 20, lateHour: 25, graceMinutes: 60, deposit: 1000, damage: { scratch: 200, dent: 350, crack: 500, missing: 400 } };

/** An invented rental that shows every kind of charge. */
export const sample = (lang: Lang): Work => ({
  car: lang === "ar" ? "سيدان بيضاء" : "White sedan", plate: "DEMO 1234", customer: lang === "ar" ? "عميل تجريبي" : "Example customer",
  pickup: { time: "2027-01-10T10:00", km: 42150, fuel: 8 }, back: { time: "2027-01-13T12:20", km: 43020, fuel: 6 },
  marks: [
    { id: 1, part: "frontBumper", kind: "scratch", x: 188, y: 40, stage: "pickup", cost: null },
    { id: 2, part: "rightRearDoor", kind: "dent", x: 280, y: 306, stage: "pickup", cost: null },
    { id: 3, part: "leftFrontDoor", kind: "scratch", x: 74, y: 214, stage: "return", cost: null },
    { id: 4, part: "trunk", kind: "dent", x: 158, y: 412, stage: "return", cost: 280 },
  ],
  terms: TERMS, currency: "SAR",
});

export const blank = (now: string, old: Work): Work => ({
  car: "", plate: "", customer: "", pickup: { time: now, km: 0, fuel: 8 }, back: { time: now, km: 0, fuel: 8 }, marks: [], terms: old.terms, currency: old.currency,
});

/** The message for the customer. Line by line, so it reads well in a chat. */
export function message(t: Text, w: Work, r: Result, money: (n: number) => string): string {
  const fresh = newMarks(w.marks);
  return [
    `${t.report}: ${[w.car || t.aCar, w.plate].filter(Boolean).join(" ")}`,
    t.found(fresh.length),
    ...fresh.map((m) => `- ${t.addTo(t.kinds[m.kind], t.parts[m.part])}: ${money(costOf(m, w.terms))}`),
    ...r.charges.filter((c) => c.what !== "damage").map((c) => `- ${t.what[c.what]} (${t.count[c.what](c.count)}): ${money(c.amount)}`),
    `${t.total}: ${money(r.total)}`,
    r.owed > 0 ? t.owes(money(r.owed)) : r.refund > 0 ? t.refund(money(r.refund)) : "",
  ].filter(Boolean).join("\n");
}
