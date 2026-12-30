import type { Reason } from "./pack";
import type { Size } from "./work";

export type Lang = "ar" | "en";

const en = {
  name: "Shahna", title: "Container loading planner", lang: "العربية", dark: "Dark mode", light: "Light mode", comma: ", ",
  need: (n: number, size: Size) => {
    if (size === "own") return n === 1 ? "Everything fits in your vehicle" : `You need ${n} trips with your vehicle`;
    const name = { c20: "20 ft container", c40: "40 ft container", hc40: "40 ft high cube" }[size];
    return n === 1 ? `Everything fits in one ${name}` : `You need ${n} × ${name}${size === "hc40" ? "" : "s"}`;
  },
  empty: "Add cartons to see how they load", tooMany: (n: number) => `It takes more than ${n} containers`, none: "None of the cartons can be loaded", partly: "Some cartons can't be loaded", working: "Planning the load",
  lead: (count: string, volume: string, kg: string) => `${count} cartons, ${volume} m³ and ${kg} kg in all.`,
  refused: { size: (name: string) => `${name} doesn't fit through the doors or inside.`, weight: (name: string) => `One carton of ${name} is over the weight limit.` } satisfies Record<Reason, (n: string) => string>,
  choose: "Container", sizes: { c20: "20 ft", c40: "40 ft", hc40: "40 ft high cube", own: "Your vehicle" } satisfies Record<Size, string>,
  takes: (n: number, size: Size) => (size === "own" ? (n === 1 ? "1 trip" : `${n} trips`) : n === 1 ? "1 container" : `${n} containers`), more: (n: number) => `Over ${n}`, cannot: "Doesn't fit",
  containerN: (n: number, size: Size) => (size === "own" ? `Trip ${n}` : `Container ${n}`),
  drawing: (n: string) => `Loaded container, ${n} cartons shown`, step: "Loading step", back: "Back", next: "Next", play: "Play loading", stop: "Stop", stepOf: (n: number, all: number) => `Step ${n} of ${all}`,
  volume: "Space used", weight: "Weight", of: (a: string, b: string) => `${a} of ${b}`, free: "Free at the doors", balance: "Weight balance",
  centred: "Centred", towards: (side: "front" | "doors", p: string) => `${p} towards the ${side}`,
  offFront: "The weight sits too far forward. Move the load towards the middle or spread the heavy cartons, then brace it.", offDoors: "The weight sits too close to the doors. Spread the heavy cartons and brace the load.",
  walls: (from: number, times: number) => (times === 1 ? `Wall ${from}` : `Walls ${from} to ${from + times - 1}`), face: "Seen from the doors", each: (n: number) => `Build this wall ${n} times. The quantities are for all of them.`, order: "Put in",
  cartons: "Cartons", carton: "Carton", itemName: "Goods", l: "Length (cm)", w: "Width (cm)", h: "Height (cm)", kg: "Weight (kg)", qty: "Quantity",
  upright: "Keep upright", top: "Others can go on top", add: "Add a carton", remove: "Remove", removeX: (name: string) => `Remove ${name}`, unnamed: (letter: string) => `Carton ${letter}`,
  shipment: "Shipment and limits", ref: "Name or number", limit: "Weight limit of the container (kg)", ownL: "Your vehicle: length (cm)", ownW: "Your vehicle: width (cm)", ownH: "Your vehicle: height (cm)", ownKg: "Your vehicle: weight limit (kg)",
  limitNote: "Container sizes are typical ones, and they differ a little between lines. Use the weight limit on your container's door, or the road limit if it is lower.",
  print: "Print the loading sheet", send: "Send by WhatsApp", sheet: "Loading sheet", undo: "Undo", clear: "New shipment", example: "Load the example", bad: "Enter a valid number",
  footer: "A plan to load by. Check it on the ground, and secure the load as your carrier asks.", by: "Built by Anas Abu Nahel",
};

const count = (n: number, one: string, two: string, few: string, many: string): string => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`);

const ar: typeof en = {
  name: "شحنة", title: "ترتيب البضاعة في الحاويات", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري", comma: "، ",
  need: (n, size) => {
    if (size === "own") return n === 1 ? "تكفي مركبتك في رحلة واحدة" : `تحتاج إلى ${count(n, "رحلة واحدة", "رحلتين", "رحلات", "رحلة")} بمركبتك`;
    const name = { c20: "20 قدماً", c40: "40 قدماً", hc40: "40 قدماً عالية" }[size];
    return n === 1 ? `تكفيها حاوية واحدة ${name}` : `تحتاج إلى ${count(n, "حاوية واحدة", "حاويتين", "حاويات", "حاوية")} ${name}`;
  },
  empty: "أضف الكراتين لترى كيف تُرصّ", tooMany: (n) => `تحتاج إلى أكثر من ${n} حاوية`, none: "لا يمكن تحميل أي من الكراتين", partly: "بعض الكراتين لا يمكن تحميلها", working: "جارٍ ترتيب الحمولة",
  lead: (n, volume, kg) => `عدد الكراتين ${n}، وحجمها ${volume} م³، ووزنها ${kg} كجم.`,
  refused: { size: (name) => `${name}: لا تمر من الباب أو لا تتسع لها الحاوية.`, weight: (name) => `${name}: وزن الكرتون الواحد يتجاوز الحد.` },
  choose: "الحاوية", sizes: { c20: "20 قدماً", c40: "40 قدماً", hc40: "40 قدماً عالية", own: "مركبتك" },
  takes: (n, size) => (size === "own" ? count(n, "رحلة واحدة", "رحلتان", "رحلات", "رحلة") : count(n, "حاوية واحدة", "حاويتان", "حاويات", "حاوية")), more: (n) => `أكثر من ${n}`, cannot: "لا تتسع",
  containerN: (n, size) => (size === "own" ? `الرحلة ${n}` : `الحاوية ${n}`),
  drawing: (n) => `الحاوية محمّلة، والظاهر من الكراتين ${n}`, step: "خطوة التحميل", back: "السابق", next: "التالي", play: "شغّل التحميل", stop: "أوقف", stepOf: (n, all) => `الخطوة ${n} من ${all}`,
  volume: "المساحة المستغلة", weight: "الوزن", of: (a, b) => `${a} من ${b}`, free: "الفراغ عند الباب", balance: "توازن الوزن",
  centred: "في المنتصف", towards: (side, p) => `مائل ${p} نحو ${side === "front" ? "المقدمة" : "الباب"}`,
  offFront: "الوزن قريب من المقدمة أكثر من اللازم. قرّب الحمولة من المنتصف أو وزّع الكراتين الثقيلة، ثم ثبّتها.", offDoors: "الوزن قريب من الباب أكثر من اللازم. وزّع الكراتين الثقيلة وثبّت الحمولة.",
  walls: (from, times) => (times === 1 ? `الجدار ${from}` : `الجدران ${from} إلى ${from + times - 1}`), face: "كما تراه من الباب", each: (n) => `كرّر هذا الجدار ${count(n, "مرة واحدة", "مرتين", "مرات", "مرة")}. الأعداد لها جميعاً.`, order: "رُصّ بالترتيب",
  cartons: "الكراتين", carton: "الكرتون", itemName: "البضاعة", l: "الطول (سم)", w: "العرض (سم)", h: "الارتفاع (سم)", kg: "الوزن (كجم)", qty: "العدد",
  upright: "يبقى قائماً", top: "يتحمّل ما فوقه", add: "أضف كرتوناً", remove: "احذف", removeX: (name) => `احذف ${name}`, unnamed: (letter) => `كرتون ${letter}`,
  shipment: "بيانات الشحنة والحدود", ref: "الاسم أو الرقم", limit: "حد وزن الحاوية (كجم)", ownL: "مركبتك: الطول (سم)", ownW: "مركبتك: العرض (سم)", ownH: "مركبتك: الارتفاع (سم)", ownKg: "مركبتك: حد الوزن (كجم)",
  limitNote: "مقاسات الحاويات هي الشائعة، وقد تختلف قليلاً بين خطوط الشحن. استخدم حد الوزن المكتوب على باب حاويتك، أو حد الطريق إن كان أقل.",
  print: "اطبع ورقة التحميل", send: "أرسل عبر واتساب", sheet: "ورقة تحميل", undo: "تراجع", clear: "شحنة جديدة", example: "حمّل المثال", bad: "أدخل رقماً صحيحاً",
  footer: "خطة تعمل بها عند التحميل. راجعها على أرض الواقع، وثبّت الحمولة كما يطلب الناقل.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
export type Text = typeof en;
