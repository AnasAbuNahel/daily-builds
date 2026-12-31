import type { Unread } from "./paste";

export type Lang = "ar" | "en";

const en = {
  name: "Mishwar", title: "Delivery round planner", lang: "العربية", dark: "Dark mode", light: "Light mode", comma: ", ",
  done: (n: number, time: string) => (n === 1 ? `One driver is done by ${time}` : `${n} drivers are done by ${time}`), late: (n: number) => (n === 1 ? "1 customer will be reached late" : `${n} customers will be reached late`),
  empty: "Add stops to plan the round", working: "Planning the round",
  lead: (stops: string, km: string) => `${stops} stops and about ${km} km of driving.`, onTime: "Every customer is reached on time.", lateHelp: "Start earlier, add a driver, or agree on another time.",
  map: "Map of the rounds", mapNote: "North is up. Lines show the order, not the streets.", km: (n: string) => `${n} km`, placing: "Tap the map where the stop is", home: "Start",
  driver: (n: number) => `Driver ${n}`, round: (stops: string, km: string, end: string) => `${stops} stops, ${km} km, done ${end}`,
  leave: "Leave", back: "Back at the start", wait: (n: number) => `${n} min wait`, isLate: (n: string) => `${n} late`, hours: (from: string, to: string) => `Wants ${from} to ${to}`, after: (t: string) => `Wants after ${t}`, before: (t: string) => `Wants before ${t}`,
  duration: (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`),
  open: "Open in Google Maps", part: (n: number) => `Google Maps, part ${n}`, send: "Send by WhatsApp",
  settings: "The round", drivers: "Drivers", start: "Leave at", minutes: "Minutes at each stop", speed: "Average speed (km/h)", returns: "Return to the start at the end", less: "One driver fewer", more: "One driver more",
  startName: "Start point", startPlace: "Its map link or coordinates", place: "Enter a full map link, or coordinates such as 24.71, 46.67",
  stops: "Stops", unnamed: (n: number) => `Stop ${n}`, stopName: "Name", from: "From", to: "To", remove: "Remove", removeX: (s: string) => `Remove ${s}`,
  paste: "Paste stops, one on each line", pasteHint: "Name, 24.7136, 46.6753, 16:30-18:00", pasteHelp: "A name, then a map link or coordinates. Add the customer's hours if there are any. You can also paste a chat with the name above each location.",
  add: "Add stops", onMap: "Place one on the map", cancel: "Cancel", full: (n: number) => `Up to ${n} stops in a round.`, over: (n: number) => `Not added, as the round is full: ${n}. They are still in the box.`,
  unread: { short: (s: string) => `${s}: open this short link and copy the long one from the address bar.`, place: (s: string) => `${s}: no location found.` } satisfies Record<Unread, (s: string) => string>,
  undo: "Undo", clear: "New round", example: "Load the example", bad: "Enter a valid number",
  footer: "Times are estimates from straight-line distance and your average speed, without traffic. Everything stays in this browser until you open a map or send a message.", by: "Built by Anas Abu Nahel",
};

const count = (n: number, one: string, two: string, few: string, many: string): string => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`);

const ar: typeof en = {
  name: "مشوار", title: "ترتيب جولات التوصيل", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري", comma: "، ",
  done: (n, time) => (n === 1 ? `سائق واحد ينهي الجولة الساعة ${time}` : n === 2 ? `سائقان ينهيان الجولة الساعة ${time}` : `${n} سائقين ينهون الجولة الساعة ${time}`), late: (n) => `${count(n, "عميل واحد", "عميلان", "عملاء", "عميلاً")} لن يصلهم الطلب في وقته`.replace(/^(عميل واحد) لن يصلهم/, "$1 لن يصله").replace(/^(عميلان) لن يصلهم/, "$1 لن يصلهما"),
  empty: "أضف المحطات لترتيب الجولة", working: "جارٍ ترتيب الجولة",
  lead: (stops, km) => `عدد المحطات ${stops}، والقيادة نحو ${km} كم.`, onTime: "يصل الطلب إلى كل عميل في وقته.", lateHelp: "ابدأ أبكر، أو أضف سائقاً، أو اتفق على وقت آخر.",
  map: "خريطة الجولات", mapNote: "الشمال إلى الأعلى. الخطوط تبيّن الترتيب لا الشوارع.", km: (n) => `${n} كم`, placing: "المس الخريطة عند مكان المحطة", home: "البداية",
  driver: (n) => `السائق ${n}`, round: (stops, km, end) => `المحطات ${stops}، المسافة ${km} كم، النهاية ${end}`,
  leave: "الانطلاق", back: "العودة إلى البداية", wait: (n) => `انتظار ${n} د`, isLate: (n) => `متأخر ${n}`, hours: (from, to) => `يريده بين ${from} و${to}`, after: (t) => `يريده بعد ${t}`, before: (t) => `يريده قبل ${t}`,
  duration: (m) => (m < 60 ? `${m} د` : `${Math.floor(m / 60)} س${m % 60 ? ` و${m % 60} د` : ""}`),
  open: "افتح في Google Maps", part: (n) => `Google Maps، الجزء ${n}`, send: "أرسل عبر واتساب",
  settings: "الجولة", drivers: "عدد السائقين", start: "وقت الانطلاق", minutes: "دقائق التوقف في كل محطة", speed: "متوسط السرعة (كم/س)", returns: "العودة إلى البداية في النهاية", less: "أنقص سائقاً", more: "أضف سائقاً",
  startName: "نقطة البداية", startPlace: "رابطها على الخريطة أو إحداثياتها", place: "أدخل رابط خريطة كاملاً أو إحداثيات مثل 24.71, 46.67",
  stops: "المحطات", unnamed: (n) => `محطة ${n}`, stopName: "الاسم", from: "من", to: "إلى", remove: "احذف", removeX: (s) => `احذف ${s}`,
  paste: "الصق المحطات، كل واحدة في سطر", pasteHint: "الاسم، 24.7136, 46.6753، 16:30-18:00", pasteHelp: "الاسم ثم رابط الخريطة أو الإحداثيات، ووقت العميل إن حدّده. يمكنك أيضاً لصق محادثة يأتي فيها الاسم فوق كل موقع.",
  add: "أضف المحطات", onMap: "ضع محطة على الخريطة", cancel: "إلغاء", full: (n) => `الحد الأعلى ${n} محطة في الجولة.`, over: (n) => `الجولة ممتلئة، ومحطات لم تُضف: ${n}. ما زالت في المربع.`,
  unread: { short: (s) => `${s}: افتح هذا الرابط المختصر وانسخ الرابط الطويل من شريط العنوان.`, place: (s) => `${s}: لا يوجد موقع في هذا السطر.` },
  undo: "تراجع", clear: "جولة جديدة", example: "حمّل المثال", bad: "أدخل رقماً صحيحاً",
  footer: "الأوقات تقديرية، محسوبة من المسافة المباشرة ومتوسط سرعتك دون حساب الزحام. يبقى كل شيء في هذا المتصفح إلى أن تفتح خريطة أو ترسل رسالة.", by: "بناء أنس أبو نحل",
};

export const T: Record<Lang, typeof en> = { en, ar };
export type Text = typeof en;
