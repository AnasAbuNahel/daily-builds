import type { Why } from "./match";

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
const deposits = (n: number): string => count(n, { one: "إيداع واحد", two: "إيداعان", few: "إيداعات", many: "إيداعاً", other: "إيداع" });
const invoices = (n: number): string => count(n, { one: "فاتورة واحدة", two: "فاتورتان", few: "فواتير", many: "فاتورة", other: "فاتورة" });
const s = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

const en = {
  name: "Mutabaqa", title: "Match deposits to invoices", lang: "العربية", dark: "Dark mode", light: "Light mode",
  done: (a: number, b: number) => (a === b ? (b === 1 ? "The deposit is matched" : `All ${b} deposits matched`) : `${a} of ${s(b, "deposit")} matched`),
  start: "Which invoices were paid?", startText: "Add your bank statement and your invoices to find out.",
  toCheck: (n: number) => (n === 0 ? "Nothing left to check." : `${s(n, "suggestion")} for you to check.`),
  unpaid: (n: number, v: string) => (n === 0 ? "Every invoice has a payment." : `${s(n, "invoice")} still unpaid, ${v} in total.`),
  part: (v: string) => `Part payments leave ${v} to collect.`,
  save: "Download the result", clear: "Clear both lists", example: "Load the example",
  bank: "Bank statement", inv: "Invoices", nDeposits: (n: number) => s(n, "deposit"), nInvoices: (n: number) => s(n, "invoice"), none: "Nothing added yet",
  out: (n: number) => `${s(n, "line")} without money coming in left out`, replace: "Replace", add: "Add",
  paste: "Paste the rows from Excel, headings included", file: "Or choose a CSV file", badFile: "This file can't be read. In Excel, save it as CSV first, or copy the rows and paste them here.",
  dateCol: "Date column", amountCol: "Amount column", noCol: "None", col: (n: number) => `Column ${n}`, found: (n: number) => (n === 0 ? "No amounts found. Choose the amount column." : `${s(n, "line")} found. The first ones:`),
  use: "Use this list", cancel: "Cancel", limit: (n: number) => `Only the first ${n} are used.`,
  check: "To check", matched: "Matched", left: "Not matched", view: "Show",
  yes: "Accept", noLink: "Not a match", undo: "Unlink", diff: "Unpaid", over: "Overpaid",
  why: { ref: "Same invoice number and amount", refs: "The deposit names these invoices, and they add up", parts: "These deposits add up to the invoice", name: "Same customer and amount", fee: "Same customer, small difference such as a bank fee",
    sum: "Invoices of this customer that add up to the deposit", partial: "The deposit names this invoice, but the amount differs", amount: "Same amount, but nothing else in common", hand: "Linked by you" } satisfies Record<Why, string>,
  noCheck: "No suggestions left to check.", noMatched: "No matches yet.", allLeft: "Everything is matched.",
  pick: "Choose deposits and the invoices they paid, then link them.", picked: (a: string, b: string) => `Deposits ${a}, invoices ${b}`, link: "Link them", noDep: "No deposits left.", noInv: "No invoices left.",
  settings: "Matching rules", fee: "Largest bank fee to accept", days: "Days allowed from invoice to payment",
  head: ["Status", "Deposit date", "Deposit", "Deposit amount", "Invoice date", "Invoice", "Invoice amount", "Difference"], sSure: "Matched", sCheck: "To check", sBank: "Deposit without invoice", sInv: "Unpaid", fileName: "matching-result",
  footer: "Your statement is read in this browser and is never sent anywhere.", by: "Built by Anas Abu Nahel",
};

const ar: typeof en = {
  name: "مطابقة", title: "الإيداعات مع الفواتير", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  done: (a, b) => (a === b ? (b === 1 ? "طوبق الإيداع" : `طوبقت كل الإيداعات، وعددها ${b}`) : `طوبق ${a} من أصل ${b === 2 ? "إيداعين" : deposits(b)}`),
  start: "أي الفواتير سُدّدت؟", startText: "أضف كشف البنك والفواتير لتعرف.",
  toCheck: (n) => (n === 0 ? "لا شيء ينتظر المراجعة." : `اقتراحات تنتظر مراجعتك: ${n}.`),
  unpaid: (n, v) => (n === 0 ? "لكل فاتورة دفعة تقابلها." : `بلا سداد حتى الآن ${invoices(n)} بمجموع ${v}.`),
  part: (v) => `والمتبقي من فواتير سُدّد جزء منها ${v}.`,
  save: "نزّل النتيجة", clear: "أفرغ القائمتين", example: "حمّل المثال",
  bank: "كشف البنك", inv: "الفواتير", nDeposits: deposits, nInvoices: invoices, none: "لم تُضف بعد",
  out: (n) => `أسطر استُبعدت لأنها ليست إيداعاً: ${n}`, replace: "استبدل", add: "أضف",
  paste: "الصق الصفوف من Excel مع العناوين", file: "أو اختر ملف CSV", badFile: "تعذّرت قراءة الملف. احفظه من Excel بصيغة CSV، أو انسخ الصفوف والصقها هنا.",
  dateCol: "عمود التاريخ", amountCol: "عمود المبلغ", noCol: "لا يوجد", col: (n) => `العمود ${n}`, found: (n) => (n === 0 ? "لا توجد مبالغ. اختر عمود المبلغ." : `الأسطر المقروءة: ${n}. هذه أولها:`),
  use: "اعتمد القائمة", cancel: "إلغاء", limit: (n) => `تُستخدم أول ${n} فقط.`,
  check: "للمراجعة", matched: "المتطابقة", left: "غير المتطابقة", view: "العرض",
  yes: "اعتمد", noLink: "ليست مطابقة", undo: "ألغِ الربط", diff: "المتبقي", over: "الزيادة",
  why: { ref: "رقم الفاتورة والمبلغ متطابقان", refs: "الإيداع يذكر هذه الفواتير، ومجموعها يساويه", parts: "مجموع هذه الإيداعات يساوي الفاتورة", name: "العميل والمبلغ متطابقان", fee: "العميل نفسه مع فرق بسيط، كرسوم البنك",
    sum: "فواتير لهذا العميل مجموعها يساوي الإيداع", partial: "الإيداع يذكر هذه الفاتورة، لكن المبلغ مختلف", amount: "المبلغ نفسه، ولا شيء آخر مشترك", hand: "ربطتها أنت" },
  noCheck: "لا اقتراحات تنتظر المراجعة.", noMatched: "لا توجد مطابقات بعد.", allLeft: "كل شيء متطابق.",
  pick: "اختر إيداعات والفواتير التي سدّدتها، ثم اربطها.", picked: (a, b) => `الإيداعات ${a}، والفواتير ${b}`, link: "اربطها", noDep: "لا إيداعات متبقية.", noInv: "لا فواتير متبقية.",
  settings: "قواعد المطابقة", fee: "أعلى رسوم بنكية مقبولة", days: "أقصى عدد أيام بين الفاتورة والسداد",
  head: ["الحالة", "تاريخ الإيداع", "الإيداع", "مبلغ الإيداع", "تاريخ الفاتورة", "الفاتورة", "مبلغ الفاتورة", "الفرق"], sSure: "متطابقة", sCheck: "للمراجعة", sBank: "إيداع بلا فاتورة", sInv: "غير مسددة", fileName: "نتيجة-المطابقة",
  footer: "يُقرأ كشفك داخل هذا المتصفح ولا يُرسل إلى أي مكان.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
