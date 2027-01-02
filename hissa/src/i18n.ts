import type { Rule } from "./shares";

export type Lang = "ar" | "en";

/** Currencies with their decimals and short names. */
export const CURRENCIES = {
  SAR: { digits: 2, en: "SAR", ar: "ريال" }, AED: { digits: 2, en: "AED", ar: "درهم" }, QAR: { digits: 2, en: "QAR", ar: "ريال قطري" }, KWD: { digits: 3, en: "KWD", ar: "دينار كويتي" }, BHD: { digits: 3, en: "BHD", ar: "دينار بحريني" }, OMR: { digits: 3, en: "OMR", ar: "ريال عماني" },
  JOD: { digits: 3, en: "JOD", ar: "دينار أردني" }, EGP: { digits: 2, en: "EGP", ar: "جنيه" }, ILS: { digits: 2, en: "ILS", ar: "شيكل" }, USD: { digits: 2, en: "USD", ar: "دولار" },
} as const;
export type Currency = keyof typeof CURRENCIES;

const locale = (lang: Lang): string => (lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB");

/** Writes minor units as money. Whole amounts go without decimals. `bare` leaves the currency out. */
export function money(lang: Lang, currency: Currency, bare = false): (minor: number) => string {
  const c = CURRENCIES[currency], unit = 10 ** c.digits;
  return (minor) => {
    const digits = minor % unit === 0 ? 0 : c.digits;
    return `${(minor / unit).toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${bare ? "" : ` ${c[lang]}`}`;
  };
}

/** "2027-01" in words. */
export const monthName = (lang: Lang, month: string): string => new Intl.DateTimeFormat(locale(lang), { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(`${month}-01T00:00:00Z`));

const en = {
  name: "Hissa", title: "Shared costs for apartment buildings", lang: "العربية", dark: "Dark mode", light: "Light mode", comma: ", ", bad: "Enter a valid number",
  waiting: (n: number) => (n === 1 ? "1 flat still has to pay" : `${n} flats still have to pay`), done: "Every flat has paid", empty: "Set up your building", noCosts: "Add this month's costs",
  lead: (got: string, all: string, month: string) => `${got} of ${all} received for ${month}.`, emptyLead: "Enter the floors and flats once. You can change each flat later.",
  stuck: (c: string) => `No flat can be charged for ${c}. Choose another way to split it, or check the flats.`,
  facade: "The building", hint: "A window lights up as its flat pays. Choose a flat to see its bill.", ground: "Ground", floorN: (n: number) => `Floor ${n}`, vacant: "Empty", paid: "Paid", toPay: (m: string) => `${m} to pay`, nothing: "Nothing to pay",
  flat: (d: string) => `Flat ${d}`, bill: "Bill", before: "Owed from before", credit: "Paid too much before", total: "Total", received: "Received", left: "Still to pay", extra: "Paid too much", exempt: "No costs this month",
  how: { equal: (_: string, w: string) => `1 of ${w} flats`, area: (p: string, w: string) => `${p} of ${w} m²`, people: (p: string, w: string) => `${p} of ${w} people`, floor: (p: string, w: string) => `${p} of ${w} parts, by floor` } satisfies Record<Rule, (part: string, whole: string) => string>,
  markPaid: "Mark as paid", unmark: "Undo payment", send: "Send by WhatsApp", edit: "Flat details",
  costs: "This month's costs", costName: "Cost", amount: "Amount", rule: "Split", vacantToo: "Empty flats pay too", addCost: "Add a cost", removeX: (s: string) => `Remove ${s}`, remove: "Remove", unnamedCost: "Cost",
  rules: { equal: "Equally", area: "By area", people: "By people", floor: "By floor" } satisfies Record<Rule, string>, floorHelp: "By floor suits the lift: the third floor pays three times the first, and the ground floor nothing.",
  door: "Flat number", floor: "Floor", resident: "Resident", area: "Area (m²)", people: "People", isVacant: "Empty flat", beforeField: "Owed from before", addFlat: "Add a flat", removeFlat: "Remove flat",
  settings: "The building", buildingName: "Name", month: "Month", currency: "Currency", newMonth: (m: string) => `Start ${m}`, newMonthHelp: "What is still owed moves to the next month. The costs stay, ready for new amounts.",
  floors: "Floors", each: "Flats on each floor", sameArea: "Area of a flat (m²)", hasGround: "There are flats on the ground floor", make: "Make the building", full: (n: number) => `Up to ${n} flats.`,
  undo: "Undo", clear: "New building", example: "Load the example", print: "Print the statement", hello: (d: string, r: string) => (r ? `Hello ${r}, this is the bill for flat ${d}.` : `This is the bill for flat ${d}.`),
  footer: "Everything stays in this browser until you send a message yourself.", by: "Built by Anas Abu Nahel",
};

const flats = (n: number): string => (n === 1 ? "شقة واحدة لم تدفع بعد" : n === 2 ? "شقتان لم تدفعا بعد" : n % 100 >= 3 && n % 100 <= 10 ? `${n} شقق لم تدفع بعد` : `${n} شقة لم تدفع بعد`);

const ar: typeof en = {
  name: "حصة", title: "مصاريف العمارة المشتركة", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري", comma: "، ", bad: "أدخل رقماً صحيحاً",
  waiting: flats, done: "كل الشقق دفعت", empty: "جهّز عمارتك", noCosts: "أضف مصاريف هذا الشهر",
  lead: (got, all, month) => `وصل ${got} من أصل ${all} عن ${month}.`, emptyLead: "أدخل الطوابق والشقق مرة واحدة، ويمكنك تعديل كل شقة لاحقاً.",
  stuck: (c) => `لا توجد شقة تتحمّل ${c}. اختر طريقة تقسيم أخرى أو راجع بيانات الشقق.`,
  facade: "العمارة", hint: "تضيء نافذة الشقة حين تدفع. اختر شقة لترى فاتورتها.", ground: "الأرضي", floorN: (n) => `الطابق ${n}`, vacant: "خالية", paid: "دفعت", toPay: (m) => `عليها ${m}`, nothing: "لا شيء عليها",
  flat: (d) => `شقة ${d}`, bill: "الفاتورة", before: "باقٍ من قبل", credit: "زيادة مدفوعة من قبل", total: "المجموع", received: "المستلم", left: "الباقي", extra: "زيادة مدفوعة", exempt: "لا مصاريف عليها هذا الشهر",
  how: { equal: (_, w) => `حصة واحدة من ${w}`, area: (p, w) => `المساحة: ${p} من ${w} م²`, people: (p, w) => `السكان: ${p} من ${w}`, floor: (p, w) => `حسب الطابق: ${p} من ${w}` },
  markPaid: "سجّل الدفع", unmark: "ألغِ الدفع", send: "أرسل عبر واتساب", edit: "بيانات الشقة",
  costs: "مصاريف هذا الشهر", costName: "المصروف", amount: "المبلغ", rule: "التقسيم", vacantToo: "تشمل الشقق الخالية", addCost: "أضف مصروفاً", removeX: (s) => `احذف ${s}`, remove: "احذف", unnamedCost: "مصروف",
  rules: { equal: "بالتساوي", area: "حسب المساحة", people: "حسب السكان", floor: "حسب الطابق" }, floorHelp: "التقسيم حسب الطابق يناسب المصعد: يدفع الطابق الثالث ثلاثة أضعاف الأول، ولا يدفع الأرضي شيئاً.",
  door: "رقم الشقة", floor: "الطابق", resident: "الساكن", area: "المساحة (م²)", people: "عدد السكان", isVacant: "شقة خالية", beforeField: "باقٍ من قبل", addFlat: "أضف شقة", removeFlat: "احذف الشقة",
  settings: "بيانات العمارة", buildingName: "الاسم", month: "الشهر", currency: "العملة", newMonth: (m) => `ابدأ ${m}`, newMonthHelp: "ينتقل الباقي على كل شقة إلى الشهر التالي، وتبقى المصاريف لتعدّل مبالغها.",
  floors: "عدد الطوابق", each: "الشقق في كل طابق", sameArea: "مساحة الشقة (م²)", hasGround: "توجد شقق في الطابق الأرضي", make: "أنشئ العمارة", full: (n) => `الحد الأعلى ${n} شقة.`,
  undo: "تراجع", clear: "عمارة جديدة", example: "حمّل المثال", print: "اطبع الكشف", hello: (d, r) => (r ? `مرحباً ${r}، هذه فاتورة شقة ${d}.` : `هذه فاتورة شقة ${d}.`),
  footer: "يبقى كل شيء في هذا المتصفح إلى أن ترسل رسالة بنفسك.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
export type Text = typeof en;
