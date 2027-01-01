export type Lang = "ar" | "en";

const s = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const en = {
  name: "Tasleem", title: "Handover planner for fit-out work", lang: "العربية", dark: "Dark mode", light: "Light mode", comma: ", ", bad: "Enter a valid number",
  headline: (d: string) => `Handover on ${d}`, empty: "Add tasks to find the handover date",
  behind: (n: number) => `That is ${s(n, "working day", "working days")} after the agreed date. Only the orange tasks can win time back.`, ahead: (n: number) => `That is ${s(n, "working day", "working days")} before the agreed date.`, onDate: "That is exactly the agreed date.", noDate: "Set the agreed date to compare.",
  starts: "Work starts", agreed: "Agreed handover", agreedMark: "Agreed", handover: "Handover", today: "Today",
  tasks: "Tasks", legendHot: "Holds up the handover", legendFree: "Can slip", legendLate: "Ran over", legendWait: "Drying or waiting", legendOff: "Day off",
  hot: "Any delay moves the handover", slack: (n: number) => `Can slip ${s(n, "working day", "working days")}`, costs: (n: number) => `Running over here moved the handover by ${s(n, "working day", "working days")}`, free: "Running over here did not move the handover",
  span: (a: string, b: string) => `${a} to ${b}`,
  taskName: "Task", crew: "Who does it", days: "Working days", late: "Days over", wait: "Then wait (calendar days)", after: "Starts after", afterNone: "Nothing else can come before this task.", remove: "Remove task", close: "Done", unnamed: (n: number) => `Task ${n}`,
  add: "Add a task", sort: "Sort by start date", undo: "Undo", clear: "New project", example: "Load the example", print: "Print", full: (n: number) => `Up to ${n} tasks in a project.`,
  crews: "Dates for each crew", crewsHelp: "Send each crew its own dates. Tasks with nobody named are not listed.", send: "Send by WhatsApp", sendTo: (c: string) => `Send by WhatsApp to ${c}`, hello: (p: string) => (p ? `Your dates on ${p}:` : "Your dates:"),
  project: "The project", projectName: "Project name", weekend: "Weekly days off", off: "Other days off", addOff: "Add a day off", removeOff: (d: string) => `Remove ${d}`,
  footer: "Everything stays in this browser until you send a message yourself.", by: "Built by Anas Abu Nahel",
};

const days = (n: number): string => (n === 1 ? "يوم عمل واحد" : n === 2 ? "يومي عمل" : n % 100 >= 3 && n % 100 <= 10 ? `${n} أيام عمل` : `${n} يوم عمل`);

const ar: typeof en = {
  name: "تسليم", title: "جدول أعمال التشطيب حتى التسليم", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري", comma: "، ", bad: "أدخل رقماً صحيحاً",
  headline: (d) => `التسليم يوم ${d}`, empty: "أضف الأعمال لمعرفة موعد التسليم",
  behind: (n) => `بعد الموعد المتفق عليه بـ${days(n)}. لا يُعوَّض الوقت إلا في الأعمال البرتقالية.`, ahead: (n) => `قبل الموعد المتفق عليه بـ${days(n)}.`, onDate: "في الموعد المتفق عليه تماماً.", noDate: "حدّد الموعد المتفق عليه للمقارنة.",
  starts: "بداية العمل", agreed: "موعد التسليم المتفق عليه", agreedMark: "المتفق عليه", handover: "التسليم", today: "اليوم",
  tasks: "الأعمال", legendHot: "يؤخّر التسليم", legendFree: "يحتمل التأخير", legendLate: "أيام تأخير", legendWait: "جفاف أو انتظار", legendOff: "يوم عطلة",
  hot: "أي تأخير هنا يؤخّر التسليم", slack: (n) => `يحتمل تأخير ${days(n)}`, costs: (n) => `التأخير هنا أخّر التسليم ${days(n)}`, free: "التأخير هنا لم يؤخّر التسليم",
  span: (a, b) => `${a} إلى ${b}`,
  taskName: "العمل", crew: "من ينفّذه", days: "أيام العمل", late: "أيام التأخير", wait: "ثم انتظار (أيام تقويمية)", after: "يبدأ بعد", afterNone: "لا يوجد عمل يمكن أن يسبق هذا.", remove: "احذف العمل", close: "تم", unnamed: (n) => `عمل ${n}`,
  add: "أضف عملاً", sort: "رتّب حسب البداية", undo: "تراجع", clear: "مشروع جديد", example: "حمّل المثال", print: "اطبع", full: (n) => `الحد الأعلى ${n} عملاً في المشروع.`,
  crews: "مواعيد كل فريق", crewsHelp: "أرسل لكل فريق مواعيده وحده. الأعمال التي لم تحدّد منفّذها لا تظهر هنا.", send: "أرسل عبر واتساب", sendTo: (c) => `أرسل عبر واتساب إلى ${c}`, hello: (p) => (p ? `مواعيدك في ${p}:` : "مواعيدك:"),
  project: "المشروع", projectName: "اسم المشروع", weekend: "العطلة الأسبوعية", off: "أيام عطلة أخرى", addOff: "أضف يوم عطلة", removeOff: (d) => `احذف ${d}`,
  footer: "يبقى كل شيء في هذا المتصفح إلى أن ترسل رسالة بنفسك.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
export type Text = typeof en;

/** Dates in words, with Western digits and the Gregorian calendar in both languages. */
export function dates(lang: Lang) {
  const make = (o: Intl.DateTimeFormatOptions): ((day: number) => string) => { const f = new Intl.DateTimeFormat(lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB", { ...o, timeZone: "UTC" }); return (day) => f.format(day * 86400000); };
  const weekday = make({ weekday: "long" }), dayMonth = make({ day: "numeric", month: "long" }), shortDay = make({ weekday: "short" }), shortMonth = make({ day: "numeric", month: lang === "ar" ? "long" : "short" });
  return { full: (d: number): string => `${weekday(d)} ${dayMonth(d)}`, short: (d: number): string => `${shortDay(d)} ${shortMonth(d)}`, tick: shortMonth, weekday };
}
