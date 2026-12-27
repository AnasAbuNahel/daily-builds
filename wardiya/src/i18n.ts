import type { Block } from "./plan";

export type Lang = "ar" | "en";
type Forms = Record<"one" | "two" | "few" | "many" | "other", string>;

const rules = new Intl.PluralRules("ar");
/** Arabic counting: 1, 2, 3 to 10, 11 to 99 and 100 all take a different form. */
const count = (n: number, f: Forms): string => {
  const form = rules.select(n);
  if (form === "one") return f.one;
  if (form === "two") return f.two;
  return `${n} ${form === "zero" ? f.other : f[form]}`;
};
const s = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

const en = {
  name: "Wardiya", title: "Weekly shift planner", lang: "العربية", dark: "Dark mode", light: "Light mode",
  full: "Every shift is covered", short: (n: number) => (n === 1 ? "One shift still needs someone" : `${n} places still need someone`), start: "Who works when this week?",
  startText: "Add your team and your shifts below, then plan the week.", stale: "The team or the shifts have changed since the last plan. Plan again to update it.",
  summary: (people: number, hours: string) => `${s(people, "person")}`.replace("persons", "people") + `, ${hours} hours in total.`,
  broken: (n: number) => (n === 1 ? "One day breaks a rule. It is marked in the table." : `${n} days break a rule. They are marked in the table.`),
  plan: "Plan the week", copy: "Copy for WhatsApp", copied: "Copied", print: "Print", clear: "Clear all", undo: "Undo",
  prev: "Previous week", next: "Next week", week: (a: string, b: string) => `${a} to ${b}`, first: "Week starts on", day: "Day",
  person: "Name", load: (n: number, h: string) => `${s(n, "shift")}, ${h} h`, off: "Off", free: "Rest", unpin: "Unpin", pinned: "pinned", over: "Too many people", hint: "Click a day to change it. Days you choose stay fixed when you plan again.",
  need: (have: number, need: number) => `${have} of ${need}`, gapsTitle: "Open places", gap: (shift: string, day: string, n: number) => `${shift}, ${day}${n > 1 ? ` (${n} people)` : ""}`,
  canTake: "Free to take it", nobody: "Nobody is free", why: { off: "day off", cannot: "doesn't work this shift", busy: "on another shift", max: "has reached the weekly limit", rest: "too little rest" } satisfies Record<Block, string>,
  team: "Team", max: "Shifts a week", offDays: "Days off", works: "Shifts they work", addPerson: "Add a person", newPerson: "New person", remove: (n: string) => `Remove ${n}`,
  shifts: "Shifts", from: "From", to: "To", people: "People needed", addShift: "Add a shift", newShift: "New shift", length: (h: string) => `${h} hours`,
  rest: "Hours of rest between two shifts", example: "Load the example", footer: "Your team's names stay in this browser.", by: "Built by Anas Abu Nahel", limit: "Check the plan against the labour rules of your country.",
};

const ar: typeof en = {
  name: "وردية", title: "جدول الورديات الأسبوعي", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  full: "كل الورديات مغطاة", short: (n) => (n === 1 ? "مكان واحد ما زال شاغراً" : n === 2 ? "مكانان ما زالا شاغرين" : `الأماكن الشاغرة: ${n}`), start: "من يعمل ومتى هذا الأسبوع؟",
  startText: "أضف فريقك وورديّاتك في الأسفل، ثم وزّع الأسبوع.", stale: "تغيّر الفريق أو الورديات بعد آخر توزيع. وزّع من جديد لتحديث الجدول.",
  summary: (people, hours) => `${count(people, { one: "موظف واحد", two: "موظفان", few: "موظفين", many: "موظفاً", other: "موظف" })}، ومجموع الساعات ${hours}.`,
  broken: (n) => (n === 1 ? "يوم واحد يخالف القواعد، وهو معلّم في الجدول." : `أيام تخالف القواعد، وهي معلّمة في الجدول: ${n}.`),
  plan: "وزّع الأسبوع", copy: "انسخ لواتساب", copied: "نُسخ", print: "اطبع", clear: "أفرغ الكل", undo: "تراجع",
  prev: "الأسبوع السابق", next: "الأسبوع التالي", week: (a, b) => `من ${a} إلى ${b}`, first: "يبدأ الأسبوع يوم", day: "اليوم",
  person: "الاسم", load: (n, h) => `${count(n, { one: "وردية", two: "ورديتان", few: "ورديات", many: "وردية", other: "وردية" })}، ${h} س`, off: "إجازة", free: "راحة", unpin: "ألغِ التثبيت", pinned: "مثبّت", over: "العدد زائد", hint: "اضغط على أي يوم لتغييره. ما تختاره بنفسك يبقى ثابتاً عند إعادة التوزيع.",
  need: (have, need) => `${have} من ${need}`, gapsTitle: "الأماكن الشاغرة", gap: (shift, day, n) => `${shift}، ${day}${n > 1 ? ` (العدد ${n})` : ""}`,
  canTake: "متاح لها", nobody: "لا أحد متاح", why: { off: "يوم إجازة", cannot: "خارج هذه الوردية", busy: "في وردية أخرى", max: "اكتملت ورديات الأسبوع", rest: "الراحة غير كافية" },
  team: "الفريق", max: "ورديات في الأسبوع", offDays: "أيام الإجازة", works: "الورديات المتاحة", addPerson: "أضف موظفاً", newPerson: "موظف جديد", remove: (n) => `احذف ${n}`,
  shifts: "الورديات", from: "من", to: "إلى", people: "العدد المطلوب", addShift: "أضف وردية", newShift: "وردية جديدة", length: (h) => `المدة بالساعات: ${h}`,
  rest: "ساعات الراحة بين ورديتين", example: "حمّل المثال", footer: "تبقى أسماء فريقك في هذا المتصفح.", by: "بناء أنس أبو نحل", limit: "راجع الجدول وفق نظام العمل في بلدك.",
};

export const T: Record<Lang, typeof en> = { en, ar };
