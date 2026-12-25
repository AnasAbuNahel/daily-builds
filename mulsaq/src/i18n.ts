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
const labels = (n: number): string => count(n, { one: "ملصق واحد", two: "ملصقان", few: "ملصقات", many: "ملصقاً", other: "ملصق" });
const sheets = (n: number): string => count(n, { one: "ورقة واحدة", two: "ورقتين", few: "ورقات", many: "ورقة", other: "ورقة" });
const s = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

const en = {
  name: "Mulsaq", title: "Price and barcode labels", lang: "العربية", dark: "Dark mode", light: "Light mode",
  ready: (n: number, p: number) => `${s(n, "label")} on ${s(p, "sheet")}`, readyRoll: (n: number) => `${s(n, "label")} on a roll`,
  none: "Nothing to print yet", noneText: "Add a product, or paste your list from Excel.", noQty: "Set how many labels you need for each product.",
  left: (n: number) => (n === 0 ? "The last sheet is full." : `${s(n, "label")} left over on the last sheet.`),
  how: "Print at 100% size, without fitting to the page.", limit: (n: number) => `Only the first ${n} labels are printed.`,
  fix: (n: number) => (n === 1 ? "One product needs a correct barcode." : `${n} products need a correct barcode.`), print: "Print labels",
  products: "Products", add: "Add a product", paste: "Paste a list", example: "Load the example", clear: "Clear the list",
  ar: "Arabic name", en: "English name", price: "Price", was: "Old price", code: "Barcode", qty: "Labels", make: "Create a number", remove: (name: string) => `Remove ${name}`, unnamed: "product",
  check: "The last digit doesn't match. Check the number.", useFix: (c: string) => `Use ${c}`, letters: "Use English letters, digits and symbols only.", long: "Use 24 characters or fewer.",
  small: "This barcode is too long for the chosen label. Pick a wider one.",
  shopNote: "A number you create starts with 20, the range kept for a shop's own products.",
  pasteLabel: "One product per line", pasteHint: "Names, price, barcode and number of labels, in any order. Copy the columns from Excel, or put semicolons between them.",
  pasteAdd: "Add to the list", pasteReplace: "Replace the list", cancel: "Cancel", pasteBad: "No products found. Each line needs a name with a price or a barcode.",
  skipped: (n: number) => `${n === 1 ? "One line was" : `${n} lines were`} skipped.`, full: (n: number) => `The list holds up to ${n} products.`,
  paper: "Paper", labelSize: "Label size", a4: "A4 sheet", rollName: "Label printer", per: (n: number, w: number, h: number) => `${n} labels, ${w} × ${h} mm`, size: (w: number, h: number) => `${w} × ${h} mm`,
  skip: "Start at label", skipHint: "Using a sheet that is already started? Click the first free label on it.",
  shiftX: "Move right (mm)", shiftY: "Move down (mm)", shiftHint: "If the print lands slightly off the labels, move it here.",
  show: "On the label", shop: "Shop name", currency: "Currency", showAr: "Arabic name", showEn: "English name", showPrice: "Price", showCode: "Barcode", vat: "“Includes VAT”", vatText: "Incl. VAT",
  preview: "Preview", pageOf: (i: number, n: number) => `Sheet ${i} of ${n}`, labelOf: (i: number, n: number) => `Label ${i} of ${n}`, next: "Next", back: "Back",
  footer: "Your products stay in this browser and are never sent anywhere.", by: "Built by Anas Abu Nahel", sampleShop: "Example Shop",
  cur: { SAR: "SAR", AED: "AED", KWD: "KWD", QAR: "QAR", BHD: "BHD", OMR: "OMR" },
};

const ar: typeof en = {
  name: "ملصق", title: "ملصقات الأسعار والباركود", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  ready: (n, p) => `${labels(n)} على ${sheets(p)}`, readyRoll: (n) => `${labels(n)} على لفّة`,
  none: "لا شيء للطباعة بعد", noneText: "أضف منتجاً، أو الصق قائمتك من Excel.", noQty: "حدّد عدد الملصقات لكل منتج.",
  left: (n) => (n === 0 ? "الورقة الأخيرة ممتلئة." : `يبقى في الورقة الأخيرة ${labels(n)}.`),
  how: "اطبع بالحجم الحقيقي 100% دون ملاءمة الصفحة.", limit: (n) => `تُطبع أول ${n} ملصق فقط.`,
  fix: (n) => (n === 1 ? "باركود أحد المنتجات يحتاج إلى تصحيح." : `منتجات تحتاج إلى تصحيح الباركود: ${n}.`), print: "اطبع الملصقات",
  products: "المنتجات", add: "أضف منتجاً", paste: "الصق قائمة", example: "حمّل المثال", clear: "أفرغ القائمة",
  ar: "الاسم بالعربية", en: "الاسم بالإنجليزية", price: "السعر", was: "قبل الخصم", code: "الباركود", qty: "الملصقات", make: "أنشئ رقماً", remove: (name) => `احذف ${name}`, unnamed: "المنتج",
  check: "الرقم الأخير غير مطابق. راجع الرقم.", useFix: (c) => `استخدم ${c}`, letters: "استخدم الأحرف الإنجليزية والأرقام والرموز فقط.", long: "الحد الأقصى 24 خانة.",
  small: "هذا الباركود أطول من أن يتسع له الملصق. اختر ملصقاً أعرض.",
  shopNote: "الرقم الذي تنشئه يبدأ بـ 20، وهو نطاق مخصّص للمنتجات الداخلية في المتاجر.",
  pasteLabel: "كل منتج في سطر", pasteHint: "الأسماء والسعر والباركود وعدد الملصقات، بأي ترتيب. انسخ الأعمدة من Excel، أو افصل بينها بفاصلة منقوطة.",
  pasteAdd: "أضف إلى القائمة", pasteReplace: "استبدل القائمة", cancel: "إلغاء", pasteBad: "لا توجد منتجات. يحتاج كل سطر إلى اسم مع سعر أو باركود.",
  skipped: (n) => `أسطر لم تُقرأ: ${n}.`, full: (n) => `تتسع القائمة لغاية ${n} منتج.`,
  paper: "الورق", labelSize: "مقاس الملصق", a4: "ورقة A4", rollName: "طابعة ملصقات", per: (n, w, h) => `${labels(n)}، \u2066${w} × ${h}\u2069 مم`, size: (w, h) => `\u2066${w} × ${h}\u2069 مم`,
  skip: "ابدأ من الملصق", skipHint: "لديك ورقة استُخدم بعضها؟ اضغط على أول ملصق فارغ فيها.",
  shiftX: "إزاحة لليمين (مم)", shiftY: "إزاحة للأسفل (مم)", shiftHint: "إن خرجت الطباعة منحرفة قليلاً عن الملصقات، فعدّلها هنا.",
  show: "محتوى الملصق", shop: "اسم المتجر", currency: "العملة", showAr: "الاسم بالعربية", showEn: "الاسم بالإنجليزية", showPrice: "السعر", showCode: "الباركود", vat: "«شامل الضريبة»", vatText: "شامل الضريبة",
  preview: "المعاينة", pageOf: (i, n) => `الورقة ${i} من ${n}`, labelOf: (i, n) => `الملصق ${i} من ${n}`, next: "التالي", back: "السابق",
  footer: "تبقى منتجاتك في هذا المتصفح ولا تُرسل إلى أي مكان.", by: "بناء أنس أبو نحل", sampleShop: "متجر المثال",
  cur: { SAR: "ر.س", AED: "د.إ", KWD: "د.ك", QAR: "ر.ق", BHD: "د.ب", OMR: "ر.ع" },
};

export type Currency = keyof typeof en.cur;
export const T: Record<Lang, typeof en> = { en, ar };
