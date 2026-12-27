import type { Lang } from "./i18n";
import type { Person, Shift } from "./plan";

const NAMES: Record<Lang, string[]> = { en: ["Sara", "Khalid", "Noura", "Omar", "Layan", "Yousef", "Reem", "Fahad"], ar: ["سارة", "خالد", "نورة", "عمر", "ليان", "يوسف", "ريم", "فهد"] };
const SHIFTS: Record<Lang, string[]> = { en: ["Morning", "Evening", "Peak"], ar: ["صباحية", "مسائية", "ذروة"] };

/** A made-up café team. Weekday lists start on Sunday. */
export const sample = (lang: Lang): { people: Person[]; shifts: Shift[] } => ({
  shifts: [
    { id: 1, name: SHIFTS[lang][0], start: "07:00", end: "15:00", need: [2, 2, 2, 2, 2, 1, 2] },
    { id: 2, name: SHIFTS[lang][1], start: "15:00", end: "23:00", need: [2, 2, 2, 2, 3, 3, 3] },
    { id: 3, name: SHIFTS[lang][2], start: "18:00", end: "00:00", need: [0, 0, 0, 0, 1, 2, 1] },
  ],
  people: ([[5, [5], []], [5, [0], []], [5, [5, 6], []], [5, [1], []], [4, [], [2]], [5, [2], []], [3, [5], [1]], [5, [3], [1]]] as [number, number[], number[]][])
    .map(([max, off, not], i) => ({ id: i + 1, name: NAMES[lang][i], max, off, not })),
});
