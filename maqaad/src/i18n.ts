export type Lang = "ar" | "en";
type Forms = Record<"one" | "two" | "few" | "many" | "other", string>;

const rules = new Intl.PluralRules("ar");
/** Arabic counting: one guest, two guests, 3 to 10, 11 to 99 and 100 all take a different form. */
const count = (n: number, f: Forms): string => {
  const form = rules.select(n);
  if (form === "one") return f.one;
  if (form === "two") return f.two;
  return `${n} ${form === "zero" ? f.other : f[form]}`;
};
const guests = (n: number): string => count(n, { one: "ضيف واحد", two: "ضيفان", few: "ضيوف", many: "ضيفاً", other: "ضيف" });
const tables = (n: number): string => count(n, { one: "طاولة واحدة", two: "طاولتين", few: "طاولات", many: "طاولة", other: "طاولة" });
const chairs = (n: number): string => count(n, { one: "مقعد واحد", two: "مقعدان", few: "مقاعد", many: "مقعداً", other: "مقعد" });
const s = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;

const en = {
  name: "Maqaad", title: "Seating planner for events", lang: "العربية", dark: "Dark mode", light: "Light mode",
  empty: "Who is coming?", emptyText: "Add your guests one party at a time, or paste the list from Excel.",
  done: (g: number, t: number) => `${s(g, "guest")} at ${s(t, "table")}, and everyone has a chair`,
  waiting: (g: number) => `${s(g, "guest")} still ${g === 1 ? "needs" : "need"} a table`,
  fix: "Some tables need a change",
  chairs: (all: number, free: number) => `${s(all, "chair")} in the hall, ${free} free.`,
  short: (n: number, t: number) => `The hall is ${s(n, "chair")} short. ${t === 1 ? "One more table is" : `${t} more tables are`} enough for them.`,
  scattered: "There are enough chairs, but not next to each other. Rearrange everyone, or split a large party.",
  apartStuck: "A party kept apart from others has no table left to go to. Rearrange everyone, or add a table.",
  over: (t: number, n: number) => `Table ${t} has ${s(n, "guest")} more than its chairs.`,
  together: (t: number, a: string, b: string) => `Table ${t} seats ${a} and ${b}, who should be kept apart.`,
  seat: "Seat waiting guests", again: "Rearrange everyone", clear: "Empty the tables", undo: "Undo", print: "Print the lists",
  addTables: (n: number) => (n === 1 ? "Add a table" : `Add ${n} tables`),
  hall: "The hall", stage: "Stage", table: (n: number) => `Table ${n}`,
  tableState: (n: number, used: number, seats: number) => `Table ${n}: ${used} of ${s(seats, "chair")} taken`,
  hint: "Choose guests from the list and then a table, or choose a table to see who sits there. Table 1 is closest to the stage.",
  choose: (name: string) => `Now choose a table for ${name}.`, cancel: "Cancel",
  full: (t: number, free: number) => `Table ${t} has ${free > 0 ? `only ${s(free, "free chair")}` : "no free chairs"}.`,
  enemy: (t: number, other: string) => `${other} is at table ${t}, and you asked to keep them apart.`,
  moved: (name: string, t: number) => `${name}: table ${t}.`,
  taken: (used: number, seats: number) => `${used} of ${s(seats, "chair")} taken`,
  nobody: "Nobody sits here yet.", seats: "Chairs", all: "Use this number for every table", removeTable: "Remove table", close: "Close",
  list: "Guests", add: "Add guests", paste: "Paste a list", search: "Search by name or group", everyone: "Everyone", onlyWaiting: "Waiting",
  noMatch: "No guests match.", noneWaiting: "Nobody is waiting.", noTable: "No table yet", unnamed: "No name",
  party: "Name", size: "People", group: "Group", where: "Table", front: "Seat close to the stage",
  free: (n: number) => `${n} free`, isFull: "not enough chairs", isApart: "kept apart",
  apart: "Keep apart from", pick: "Choose", apartRemove: (name: string) => `Allow next to ${name}`, remove: "Remove from the list",
  pasteLabel: "One party per line: name, number of people, group", pasteHint: "Copy the columns from Excel, or type commas between them.",
  pasteAdd: "Add to the list", pasteReplace: "Replace the list", pasteBad: "No names found. Put one party on each line.",
  pasteSkipped: (n: number) => `${n === 1 ? "One line was" : `${n} lines were`} skipped.`, limit: (n: number) => `The list holds up to ${n} parties.`,
  removeAll: "Clear the list", example: "Load the example",
  doorList: "Guest list for the door", tableList: "Tables",
  footer: "Your list stays in this browser and is never sent anywhere.", by: "Built by Anas Abu Nahel",
  groups: ["Bride's family", "Groom's family", "Friends", "Work", "Neighbours"],
  sample: ["Grandmother Zahra", "Uncle Fahd and family", "Aunt Mona and family", "Huda and children", "Uncle Adel", "Reem and Sami", "Cousin Lina",
    "Grandfather Yousef", "Uncle Nasser and family", "Aunt Salwa", "Majed and family", "Dana and Faisal", "Aunt Amal and daughters", "Cousin Tariq",
    "Maha and Ziad", "Noor", "Khaled and family", "Sara and Omar", "Layan and sister", "Hassan",
    "Mr. Adnan", "Rana and Bilal", "The accounts team", "Ms. Wafa", "Samer and wife", "Umm Rashid and family", "Abu Karim", "The Tawfiq house"],
};

const ar: typeof en = {
  name: "مقاعد", title: "توزيع الضيوف على الطاولات", lang: "English", dark: "الوضع الليلي", light: "الوضع النهاري",
  empty: "من سيحضر؟", emptyText: "أضف ضيوفك مجموعةً مجموعة، أو الصق القائمة من Excel.",
  done: (g, t) => `${guests(g)} على ${tables(t)}، ولكلٍّ مقعده`,
  waiting: (g) => `بقي ${guests(g)} بلا طاولة`,
  fix: "بعض الطاولات تحتاج إلى تعديل",
  chairs: (all, free) => `في القاعة ${chairs(all)}، والشاغر منها ${free}.`,
  short: (n, t) => `ينقص القاعة ${chairs(n)}، وتكفيهم إضافة ${tables(t)}.`,
  scattered: "المقاعد كافية لكنها متفرقة. أعد توزيع الجميع، أو قسّم مجموعة كبيرة.",
  apartStuck: "لم تبقَ طاولة تناسب ضيوفاً طلبت إبعادهم عن غيرهم. أعد توزيع الجميع، أو أضف طاولة.",
  over: (t, n) => `في الطاولة ${t} زيادة عن مقاعدها: ${guests(n)}.`,
  together: (t, a, b) => `على الطاولة ${t} يجلس ${a} مع ${b}، وقد طلبت الإبعاد بينهم.`,
  seat: "أجلس المنتظرين", again: "أعد توزيع الجميع", clear: "أفرغ الطاولات", undo: "تراجع", print: "اطبع القوائم",
  addTables: (n) => (n === 1 ? "أضف طاولة" : `أضف ${tables(n)}`),
  hall: "القاعة", stage: "المنصّة", table: (n) => `الطاولة ${n}`,
  tableState: (n, used, seats) => `الطاولة ${n}: المشغول ${used} من ${seats}`,
  hint: "اختر ضيوفاً من القائمة ثم طاولة، أو اختر طاولة لترى من يجلس عليها. الطاولة 1 هي الأقرب إلى المنصّة.",
  choose: (name) => `اختر الآن طاولة: ${name}.`, cancel: "إلغاء",
  full: (t, free) => (free > 0 ? `الشاغر في الطاولة ${t} لا يكفي: ${chairs(free)}.` : `لا مقاعد شاغرة في الطاولة ${t}.`),
  enemy: (t, other) => `على الطاولة ${t} يجلس ${other}، وقد طلبت الإبعاد بينهم.`,
  moved: (name, t) => `${name}: الطاولة ${t}.`,
  taken: (used, seats) => `المشغول ${used} من ${seats}`,
  nobody: "لا أحد هنا بعد.", seats: "المقاعد", all: "اعتمد هذا العدد لكل الطاولات", removeTable: "احذف الطاولة", close: "إغلاق",
  list: "الضيوف", add: "أضف ضيوفاً", paste: "الصق قائمة", search: "ابحث بالاسم أو المجموعة", everyone: "الجميع", onlyWaiting: "المنتظرون",
  noMatch: "لا نتائج مطابقة.", noneWaiting: "لا أحد ينتظر.", noTable: "بلا طاولة", unnamed: "بلا اسم",
  party: "الاسم", size: "العدد", group: "المجموعة", where: "الطاولة", front: "الجلوس قرب المنصّة",
  free: (n) => `الشاغر ${n}`, isFull: "المقاعد لا تكفي", isApart: "مطلوب الإبعاد",
  apart: "الإبعاد عن", pick: "اختر", apartRemove: (name) => `ألغِ الإبعاد عن ${name}`, remove: "احذف من القائمة",
  pasteLabel: "كل مجموعة في سطر: الاسم، العدد، المجموعة", pasteHint: "انسخ الأعمدة من Excel، أو افصل بينها بفاصلة.",
  pasteAdd: "أضف إلى القائمة", pasteReplace: "استبدل القائمة", pasteBad: "لا توجد أسماء. اكتب كل مجموعة في سطر.",
  pasteSkipped: (n) => `أسطر لم تُقرأ: ${n}.`, limit: (n) => `تتسع القائمة لغاية ${n} مجموعة.`,
  removeAll: "أفرغ القائمة", example: "حمّل المثال",
  doorList: "قائمة الاستقبال عند الباب", tableList: "الطاولات",
  footer: "تبقى قائمتك في هذا المتصفح ولا تُرسل إلى أي مكان.", by: "بناء أنس أبو نحل",
  groups: ["أهل العروس", "أهل العريس", "الأصدقاء", "العمل", "الجيران"],
  sample: ["الجدة زهرة", "العم فهد وعائلته", "العمة منى وعائلتها", "هدى وأولادها", "العم عادل", "ريم وسامي", "لينا ابنة العم",
    "الجد يوسف", "العم ناصر وعائلته", "العمة سلوى", "ماجد وعائلته", "دانا وفيصل", "العمة أمل وبناتها", "طارق ابن العم",
    "مها وزياد", "نور", "خالد وعائلته", "سارة وعمر", "ليان وأختها", "حسان",
    "الأستاذ عدنان", "رنا وبلال", "فريق الحسابات", "الأستاذة وفاء", "سامر وزوجته", "أم راشد وعائلتها", "أبو كريم", "بيت توفيق"],
};

export const T: Record<Lang, typeof en> = { en, ar };
