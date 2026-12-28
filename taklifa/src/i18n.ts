import type { Unit } from "./cost";

export type Lang = "ar" | "en";

const en = {
  name: "Taklifa", title: "What a dish costs, and what to charge", lang: "العربية", dark: "Dark mode", light: "Light mode",
  menu: "Your menu", addDish: "Add a dish", newDish: "New dish", over: (n: number) => `cost is ${n}% before tax`, loss: "sells at a loss", noLines: "no ingredients yet",
  sell: (dish: string, price: string) => `Sell ${dish} for ${price}`, selling: (dish: string, price: string) => `You sell ${dish} for ${price}`, empty: (dish: string) => `What goes into ${dish}?`,
  emptyText: "Add its ingredients below to see the cost and a price.", noDish: "What does a dish really cost you?", noDishText: "Add your ingredients as you buy them, then your dishes.",
  keep: (cost: string, left: string) => `One portion costs ${cost}. ${left} is left for rent, wages and profit.`, lose: (cost: string, left: string) => `One portion costs ${cost}, so you lose ${left} on each one.`,
  tooLow: (price: string) => `To stay within your target, charge ${price}.`, use: (price: string) => `Use ${price}`,
  shop: "In the shop", app: "On a delivery app", appWhy: "This price leaves you the same after the app's fee.", appNone: "Tax and the app's fee take the whole price, so no price can work.",
  parts: { food: "Ingredients", packaging: "Packaging", tax: "Tax", fee: "App fee", left: "Left for you" }, loses: "Loss",
  recipe: "Recipe", dishName: "Dish name", portions: "Portions it makes", packaging: "Packaging per portion", own: "Your price", auto: (p: string) => `Suggested: ${p}`,
  item: "Ingredient", amount: "Amount", unit: "Unit", cost: "Cost", addLine: "Add an ingredient", remove: "Remove", removeX: (n: string) => `Remove ${n}`, removeDish: "Remove this dish",
  items: "Ingredients as you buy them", itemsText: "Change a price here and every dish updates.", addItem: "Add to the list", newItem: "New ingredient", itemPrice: "Price", size: "Pack size", usable: "Usable %", usableText: "Usable % is what's left after peeling, boning or draining.",
  usedIn: "If it goes up 10%", usedNone: "Not used yet", more: (dish: string, n: string) => `${dish} +${n}`,
  rules: "Prices and tax", currency: "Currency", vat: "Tax %", fee: "App fee %", target: "Highest cost %", targetText: "Ingredients and packaging as a share of the price before tax.", round: "Round prices up to", exact: "No rounding",
  csv: "Download for Excel", undo: "Undo", clear: "Clear all", example: "Load the example", csvHead: ["Dish", "Ingredients", "Packaging", "Shop price", "Cost %", "Left for you", "App price"], bad: "Enter a number",
  footer: "Your prices stay in this browser. Enter ingredient prices as you pay them, and the app fee with any tax on it.", by: "Built by Anas Abu Nahel",
  units: { g: "g", kg: "kg", ml: "ml", l: "litre", pc: "piece" } satisfies Record<Unit, string>,
};

const ar: typeof en = {
  name: "تكلفة", title: "كم يكلّفك الطبق وبكم تبيعه", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  menu: "قائمتك", addDish: "أضف طبقاً", newDish: "طبق جديد", over: (n) => `التكلفة ${n}% قبل الضريبة`, loss: "يُباع بخسارة", noLines: "بلا مكونات بعد",
  sell: (dish, price) => `بِع ${dish} بسعر ${price}`, selling: (dish, price) => `تبيع ${dish} بسعر ${price}`, empty: (dish) => `ما مكونات ${dish}؟`,
  emptyText: "أضف المكونات في الأسفل لتظهر التكلفة والسعر المقترح.", noDish: "كم يكلّفك الطبق فعلاً؟", noDishText: "أضف مكوناتك كما تشتريها، ثم أضف أطباقك.",
  keep: (cost, left) => `تكلفة الحصة ${cost}، ويبقى لك ${left} للإيجار والرواتب والربح.`, lose: (cost, left) => `تكلفة الحصة ${cost}، فتخسر ${left} في كل حصة.`,
  tooLow: (price) => `السعر الذي يبقيك ضمن النسبة التي حددتها: ${price}.`, use: (price) => `اعتمد ${price}`,
  shop: "في المحل", app: "على تطبيق التوصيل", appWhy: "بهذا السعر يبقى لك المبلغ نفسه بعد عمولة التطبيق.", appNone: "الضريبة وعمولة التطبيق تأخذان السعر كله، فلا يوجد سعر مناسب.",
  parts: { food: "المكونات", packaging: "التغليف", tax: "الضريبة", fee: "عمولة التطبيق", left: "يبقى لك" }, loses: "خسارة",
  recipe: "الوصفة", dishName: "اسم الطبق", portions: "عدد الحصص", packaging: "تغليف الحصة", own: "سعرك", auto: (p) => `المقترح: ${p}`,
  item: "المكوّن", amount: "الكمية", unit: "الوحدة", cost: "التكلفة", addLine: "أضف مكوّناً", remove: "احذف", removeX: (n) => `احذف ${n}`, removeDish: "احذف هذا الطبق",
  items: "المكونات كما تشتريها", itemsText: "غيّر أي سعر هنا فتتحدث كل الأطباق.", addItem: "أضف إلى القائمة", newItem: "مكوّن جديد", itemPrice: "السعر", size: "حجم العبوة", usable: "الصافي %", usableText: "الصافي % هو ما يبقى بعد التقشير أو نزع العظم أو التصفية.",
  usedIn: "إذا ارتفع سعره 10%", usedNone: "غير مستخدم بعد", more: (dish, n) => `${dish} +${n}`,
  rules: "الأسعار والضريبة", currency: "العملة", vat: "الضريبة %", fee: "عمولة التطبيق %", target: "أعلى نسبة تكلفة %", targetText: "نسبة المكونات والتغليف من السعر قبل الضريبة.", round: "قرّب السعر إلى أعلى", exact: "بلا تقريب",
  csv: "نزّل لبرنامج Excel", undo: "تراجع", clear: "أفرغ الكل", example: "حمّل المثال", csvHead: ["الطبق", "المكونات", "التغليف", "سعر المحل", "نسبة التكلفة %", "يبقى لك", "سعر التطبيق"], bad: "أدخل رقماً",
  footer: "تبقى أسعارك في هذا المتصفح. أدخل أسعار المكونات كما تدفعها، وعمولة التطبيق مع ضريبتها إن وُجدت.", by: "بناء أنس أبو نحل",
  units: { g: "غرام", kg: "كيلو", ml: "مل", l: "لتر", pc: "حبة" },
};

export const T: Record<Lang, typeof en> = { en, ar };
