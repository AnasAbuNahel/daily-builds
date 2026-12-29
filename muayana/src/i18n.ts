import type { Charge, Kind, Part, Problem, Stage } from "./handover";

export type Lang = "ar" | "en";

const sides = (front: string, rear: string, side: (s: "left" | "right") => string, wing: string, door: string, wheel: string, join: (what: string, end: string, side: string) => string) => {
  const one = <S extends "left" | "right">(s: S) => ({
    [`${s}FrontWing`]: join(wing, front, side(s)), [`${s}FrontDoor`]: join(door, front, side(s)), [`${s}RearDoor`]: join(door, rear, side(s)),
    [`${s}RearWing`]: join(wing, rear, side(s)), [`${s}FrontWheel`]: join(wheel, front, side(s)), [`${s}RearWheel`]: join(wheel, rear, side(s)),
  });
  return { ...one("left"), ...one("right") } as Record<Exclude<Part, "frontBumper" | "hood" | "windshield" | "roof" | "rearWindow" | "trunk" | "rearBumper">, string>;
};

const en = {
  name: "Muayana", title: "Rental car handover", lang: "العربية", dark: "Dark mode", light: "Light mode",
  stages: { pickup: "Pickup", return: "Return" } satisfies Record<Stage, string>,
  handOver: "Check the car before handing it over", handOverText: "Choose what you see, then tap the place on the drawing. This is the record you compare with at return.",
  clean: "No new damage, and nothing to charge", refund: (m: string) => `Give back ${m}`, owes: (m: string) => `Customer owes ${m}`,
  found: (n: number) => (n === 0 ? "No new damage." : n === 1 ? "1 new mark since pickup." : `${n} new marks since pickup.`),
  after: (total: string, deposit: string) => `Charges are ${total} against a deposit of ${deposit}.`, whole: (deposit: string) => `The whole deposit of ${deposit} goes back.`, noDeposit: (total: string) => `Charges are ${total}, with no deposit taken.`,
  fix: "Check the return readings", problems: { time: "The return time is before pickup.", km: "The odometer shows less than at pickup." } satisfies Record<Problem, string>,
  tool: "What do you see?", kinds: { scratch: "Scratch", dent: "Dent", crack: "Crack", missing: "Missing part" } satisfies Record<Kind, string>,
  drawing: "Car drawing", front: "Front", rear: "Rear", sideNote: "Left and right as the driver sees them.", addTo: (kind: string, part: string) => `${kind}: ${part}`,
  parts: {
    frontBumper: "front bumper", hood: "bonnet", windshield: "windscreen", roof: "roof", rearWindow: "rear window", trunk: "boot", rearBumper: "rear bumper",
    ...sides("front", "rear", (s) => s, "wing", "door", "wheel", (what, end, side) => `${side} ${end} ${what}`),
  } satisfies Record<Part, string>,
  marks: "Marks on the car", noMarks: "None yet.", before: "Before pickup", isNew: "New", cost: "Repair cost", remove: "Remove", removeX: (n: number) => `Remove mark ${n}`, listed: (m: string) => `List price: ${m}`,
  readings: "Readings", time: "Date and time", km: "Odometer (km)", fuel: "Fuel", fuelText: (n: number) => (n === 0 ? "Empty" : n === 8 ? "Full" : `${n} of 8`), wasAt: (v: string) => `Pickup: ${v}`,
  charges: "Charges", what: { damage: "New damage", km: "Extra distance", fuel: "Missing fuel", late: "Late return" } satisfies Record<Charge["what"], string>,
  count: { damage: (n: number) => (n === 1 ? "1 mark" : `${n} marks`), km: (n: number) => `${n} km`, fuel: (n: number) => (n === 1 ? "1 eighth" : `${n} eighths`), late: (n: number) => (n === 1 ? "1 hour" : `${n} hours`) } satisfies Record<Charge["what"], (n: number) => string>,
  total: "Total", deposit: "Deposit", nothing: "Nothing to charge.", drove: (d: string, a: string | null) => (a === null ? `Drove ${d} km, unlimited.` : `Drove ${d} km of ${a} included.`), dueAt: (d: string) => `Due back ${d}.`,
  rental: "Rental", car: "Car", plate: "Plate", customer: "Customer", days: "Days", aCar: "the car",
  terms: "Prices and terms", currency: "Currency", kmPerDay: "Included km a day", kmHint: "0 means unlimited.", extraKm: "Each extra km", fuelEighth: "Each eighth of fuel", lateHour: "Each late hour", grace: "Grace period (minutes)", priceOf: (k: string) => `${k}, repair price`,
  print: "Print or save as PDF", send: "Send by WhatsApp", undo: "Undo", clear: "New handover", example: "Load the example", bad: "Enter a valid number",
  report: "Handover report", signCustomer: "Customer signature", signStaff: "Staff signature", toReturn: "Go to return", none: "None",
  footer: "Everything stays in this browser. Use the terms in your signed contract, with prices that include tax.", by: "Built by Anas Abu Nahel",
};

const count = (n: number, one: string, two: string, few: string, many: string): string => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`);

const ar: typeof en = {
  name: "معاينة", title: "تسليم سيارات الإيجار وإرجاعها", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  stages: { pickup: "عند التسليم", return: "عند الإرجاع" },
  handOver: "عاين السيارة قبل التسليم", handOverText: "اختر ما تراه ثم المس مكانه على الرسم. هذا هو السجل الذي تقارن به عند الإرجاع.",
  clean: "لا ضرر جديد ولا شيء على العميل", refund: (m) => `أعِد للعميل ${m}`, owes: (m) => `على العميل ${m}`,
  found: (n) => (n === 0 ? "لا ضرر جديد." : `${count(n, "ضرر جديد واحد", "ضرران جديدان", "أضرار جديدة", "ضرراً جديداً")} منذ التسليم.`),
  after: (total, deposit) => `المستحق ${total} من تأمين قدره ${deposit}.`, whole: (deposit) => `يعود التأمين كاملاً، وقدره ${deposit}.`, noDeposit: (total) => `المستحق ${total}، ولم يُؤخذ تأمين.`,
  fix: "راجع قراءات الإرجاع", problems: { time: "وقت الإرجاع يسبق وقت التسليم.", km: "العداد يُظهر أقل مما كان عند التسليم." },
  tool: "ماذا ترى؟", kinds: { scratch: "خدش", dent: "انبعاج", crack: "كسر", missing: "قطعة ناقصة" },
  drawing: "رسم السيارة", front: "الأمام", rear: "الخلف", sideNote: "اليمين واليسار كما يراهما السائق.", addTo: (kind, part) => `${kind}: ${part}`,
  parts: {
    frontBumper: "الصدام الأمامي", hood: "غطاء المحرك", windshield: "الزجاج الأمامي", roof: "السقف", rearWindow: "الزجاج الخلفي", trunk: "صندوق الأمتعة", rearBumper: "الصدام الخلفي",
    ...sides("الأمامي", "الخلفي", (s) => (s === "left" ? "الأيسر" : "الأيمن"), "الرفرف", "الباب", "الإطار", (what, end, side) => `${what} ${end} ${side}`),
  },
  marks: "العلامات على السيارة", noMarks: "لا شيء بعد.", before: "قبل التسليم", isNew: "جديد", cost: "تكلفة الإصلاح", remove: "احذف", removeX: (n) => `احذف العلامة ${n}`, listed: (m) => `سعر القائمة: ${m}`,
  readings: "القراءات", time: "التاريخ والوقت", km: "العداد (كم)", fuel: "الوقود", fuelText: (n) => (n === 0 ? "فارغ" : n === 8 ? "ممتلئ" : `${n} من 8`), wasAt: (v) => `عند التسليم: ${v}`,
  charges: "المستحق على العميل", what: { damage: "أضرار جديدة", km: "مسافة زائدة", fuel: "وقود ناقص", late: "تأخر في الإرجاع" },
  count: { damage: (n) => count(n, "علامة واحدة", "علامتان", "علامات", "علامة"), km: (n) => `${n} كم`, fuel: (n) => count(n, "ثُمن خزان", "ثُمنا خزان", "أثمان خزان", "ثُمن خزان"), late: (n) => count(n, "ساعة واحدة", "ساعتان", "ساعات", "ساعة") },
  total: "المجموع", deposit: "التأمين", nothing: "لا شيء مستحق.", drove: (d, a) => (a === null ? `قطع ${d} كم، والمسافة مفتوحة.` : `قطع ${d} كم من أصل ${a} كم مشمولة.`), dueAt: (d) => `موعد الإرجاع ${d}.`,
  rental: "بيانات الإيجار", car: "السيارة", plate: "اللوحة", customer: "العميل", days: "عدد الأيام", aCar: "السيارة",
  terms: "الأسعار والشروط", currency: "العملة", kmPerDay: "الكيلومترات اليومية المشمولة", kmHint: "صفر يعني مسافة مفتوحة.", extraKm: "كل كم زائد", fuelEighth: "كل ثُمن وقود ناقص", lateHour: "كل ساعة تأخير", grace: "مهلة السماح (دقيقة)", priceOf: (k) => `سعر إصلاح: ${k}`,
  print: "اطبع أو احفظ PDF", send: "أرسل عبر واتساب", undo: "تراجع", clear: "معاينة جديدة", example: "حمّل المثال", bad: "أدخل رقماً صحيحاً",
  report: "محضر تسليم وإرجاع", signCustomer: "توقيع العميل", signStaff: "توقيع الموظف", toReturn: "انتقل إلى الإرجاع", none: "لا يوجد",
  footer: "يبقى كل شيء في هذا المتصفح. استخدم شروط العقد الموقّع، وأدخل الأسعار شاملة الضريبة.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
export type Text = typeof en;
