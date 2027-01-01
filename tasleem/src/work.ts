import { type Lang, type Text } from "./i18n";
import { toDay, toIso, weekday, type Calendar, type Day, type Plan, type Task } from "./schedule";

export interface Project { name: string; /** ISO dates, as date boxes use them. */ start: string; agreed: string; weekend: number[]; off: string[]; tasks: Task[] }

export const todayIso = (): string => { const d = new Date(); return toIso(Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)); };

/** The first Sunday after a day. */
const sundayAfter = (iso: string): Day => { const d = toDay(iso)!; return d + 7 - weekday(d); };

export const calendarOf = (p: Project): Calendar => ({ start: toDay(p.start) ?? 0, weekend: p.weekend, off: p.off.map(toDay).filter((d) => d !== null) });

export const emptyProject = (): Project => ({ name: "", start: todayIso(), agreed: "", weekend: [5], off: [], tasks: [] });

/** An invented shop fit-out. */
export function sample(lang: Lang, today = todayIso()): Project {
  const start = sundayAfter(today), pick = (ar: string, en: string): string => (lang === "ar" ? ar : en);
  const crews = { site: pick("عمال الموقع", "Site crew"), walls: pick("فريق الجبس", "Drywall crew"), power: pick("الكهربائي", "Electrician"), water: pick("السبّاك", "Plumber"), air: pick("فني التكييف", "AC technician"), tiles: pick("المبلّط", "Tiler"), paint: pick("الدهّان", "Painter"), wood: pick("النجّار", "Joiner") };
  const rows: [string, string, string, number, number[], number?, number?][] = [
    ["إزالة التشطيب القديم", "Strip out", crews.site, 3, []], ["جدران الجبس", "Partition walls", crews.walls, 5, [1]], ["تمديد الكهرباء", "Electrical first fix", crews.power, 5, [2]], ["تمديد السباكة", "Plumbing first fix", crews.water, 4, [2]],
    ["مجاري التكييف", "AC ducts", crews.air, 6, [2], 0, 2], ["السقف المستعار", "Ceiling", crews.walls, 5, [3, 5]], ["صبّ الأرضية", "Floor screed", crews.site, 2, [4], 7], ["بلاط الأرضية", "Floor tiles", crews.tiles, 7, [7]],
    ["معجون الجدران", "Wall filler", crews.paint, 4, [3, 4], 2], ["الدهان الأول", "First coats of paint", crews.paint, 4, [6, 9], 1], ["تصنيع الأثاث في الورشة", "Counters and shelves, in the workshop", crews.wood, 18, [1]], ["تركيب الأثاث", "Counters and shelves, on site", crews.wood, 4, [8, 10, 11]],
    ["الإضاءة والمفاتيح", "Lights and switches", crews.power, 3, [10]], ["الدهان الأخير", "Final coat of paint", crews.paint, 2, [12, 13], 1], ["التنظيف والملاحظات", "Cleaning and snags", crews.site, 3, [14]],
  ];
  return {
    name: pick("تجهيز محل العطور", "Perfume shop fit-out"), start: toIso(start), agreed: toIso(start + 38), weekend: [5], off: [],
    tasks: rows.map(([ar, en, crew, days, after, wait = 0, late = 0], i) => ({ id: i + 1, name: pick(ar, en), crew, days, late, wait, after })),
  };
}

export interface Crew { name: string; tasks: Task[] }

/** Tasks grouped by who does them, each group in order of start. */
export function crewsOf(tasks: Task[], plan: Plan): Crew[] {
  const groups = new Map<string, Task[]>(), start = (t: Task): Day => plan.slots.get(t.id)?.start ?? 0;
  for (const t of [...tasks].sort((a, b) => start(a) - start(b))) { const name = t.crew.trim(); if (name) groups.set(name, [...(groups.get(name) ?? []), t]); }
  return [...groups].map(([name, list]) => ({ name, tasks: list }));
}

export const message = (t: Text, project: string, crew: Crew, line: (x: Task) => string): string => [t.hello(project.trim()), "", ...crew.tasks.map((x) => `- ${line(x)}`)].join("\n");
