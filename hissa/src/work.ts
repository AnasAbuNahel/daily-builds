import { money, monthName, type Currency, type Lang, type Text } from "./i18n";
import { building, share, type Bill, type Cost, type Flat } from "./shares";

export interface Work { name: string; /** "2027-01" */ month: string; currency: Currency; flats: Flat[]; costs: Cost[] }

export const thisMonth = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
export const addMonth = (month: string, n: number): string => { const [y, m] = month.split("-").map(Number), all = y * 12 + m - 1 + n; return `${Math.floor(all / 12)}-${String((all % 12) + 1).padStart(2, "0")}`; };
export const isMonth = (s: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/** An invented building, part of the way through its month. */
export function sample(lang: Lang, month = thisMonth()): Work {
  const pick = (ar: string, en: string): string => (lang === "ar" ? ar : en);
  const names: [string, string][] = [["أبو سامي", "Sami"], ["أم ريم", "Reem"], ["يوسف", "Yousef"], ["هالة", "Hala"], ["أبو كريم", "Karim"], ["منى", "Mona"], ["طارق", "Tariq"], ["", ""], ["أم جنى", "Jana"], ["باسل", "Basel"], ["نادية", "Nadia"], ["أبو آدم", "Adam"], ["ليلى", "Layla"], ["زياد", "Ziad"], ["دانا", "Dana"]];
  const costs: Cost[] = [
    { id: 1, name: pick("الماء", "Water"), amount: 94000, rule: "people", vacantToo: false }, { id: 2, name: pick("كهرباء الدرج", "Stairs electricity"), amount: 31550, rule: "equal", vacantToo: true }, { id: 3, name: pick("صيانة المصعد", "Lift maintenance"), amount: 60000, rule: "floor", vacantToo: true },
    { id: 4, name: pick("الحارس", "Guard"), amount: 180000, rule: "area", vacantToo: true }, { id: 5, name: pick("النظافة", "Cleaning"), amount: 75000, rule: "equal", vacantToo: false },
  ];
  const people = [4, 2, 5, 3, 6, 1, 4, 0, 5, 2, 3, 7, 2, 4, 1], owed: Record<number, number> = { 5: 12000, 11: -5000 };
  const flats = building(5, 3, 130, false).map((f, i): Flat => ({ ...f, area: i % 3 === 1 ? 95 : i % 3 === 2 ? 160 : 130, resident: pick(...names[i]), people: people[i], vacant: i === 7, before: owed[i] ?? 0 }));
  const due = share(flats, costs).bills;
  // Most have paid, and one has paid half.
  const paid = new Set([0, 1, 3, 4, 6, 8, 9, 11, 13]);
  return { name: pick("عمارة الياسمين", "Jasmine building"), month, currency: "SAR", costs, flats: flats.map((f, i) => ({ ...f, paid: paid.has(i) ? due[i].due : i === 10 ? Math.round(due[i].due / 200) * 100 : 0 })) };
}

/** The bill as a message. */
export function message(t: Text, lang: Lang, w: Work, b: Bill): string {
  const m = money(lang, w.currency);
  const lines = [t.hello(b.flat.door, b.flat.resident.trim()), [w.name.trim(), monthName(lang, w.month)].filter(Boolean).join(t.comma), "", ...b.lines.map((l) => `${l.cost.name.trim() || t.unnamedCost}: ${m(l.amount)}`)];
  if (b.flat.before !== 0) lines.push(`${b.flat.before > 0 ? t.before : t.credit}: ${m(Math.abs(b.flat.before))}`);
  lines.push("", `${t.total}: ${m(b.due)}`);
  if (b.flat.paid > 0) lines.push(`${t.received}: ${m(b.flat.paid)}`, `${b.left < 0 ? t.extra : t.left}: ${m(Math.abs(b.left))}`);
  return lines.join("\n");
}
