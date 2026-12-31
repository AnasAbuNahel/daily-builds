import type { Place, Stop } from "./route";

const western = (s: string): string => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/٫/g, ".").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");

const NUM = "(-?\\d{1,3}\\.\\d+)";
/** The exact pin first, then the centre of the map in view. */
const SHAPES = [`!3d${NUM}!4d${NUM}`, `(?:q|query|ll|destination|daddr|center)=(?:loc:)?${NUM}\\s*,\\s*\\+?${NUM}`, `@${NUM},${NUM}`, `${NUM}\\s*[,،;\\s]\\s*\\+?${NUM}`].map((s) => new RegExp(s));

const readable = (s: string): string => { try { return decodeURIComponent(s); } catch { return s; } };

/** Finds a place in a map link or in a pair of coordinates. */
export function readPlace(text: string): Place | null {
  const s = readable(western(text));
  for (const shape of SHAPES) {
    const m = shape.exec(s);
    if (m && Math.abs(Number(m[1])) <= 85 && Math.abs(Number(m[2])) <= 180) return { lat: Number(m[1]), lng: Number(m[2]) };
  }
  return null;
}

/** "16:30" as minutes after midnight. */
export function readTime(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(western(text).trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export type Unread = "short" | "place";
export interface Read { stops: Omit<Stop, "id">[]; unread: { line: string; why: Unread }[] }

/** A stop as a line that `readList` can read. */
export function writeLine(s: Omit<Stop, "id">): string {
  const time = (m: number): string => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  return [s.name, s.lat.toFixed(6), s.lng.toFixed(6), ...(s.from !== null && s.to !== null ? [`${time(s.from)}-${time(s.to)}`] : [])].filter(Boolean).join(", ");
}

/** Reads one stop a line: a name, a map link or coordinates, and the customer's hours if there are any, in any order. */
export function readList(text: string): Read {
  const stops: Read["stops"] = [], unread: Read["unread"] = [];
  let title = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = western(raw).trim();
    if (!line) { title = ""; continue; }
    const place = readPlace(line);
    if (!place) {
      if (/https?:\/\//.test(line)) { unread.push({ line, why: "short" }); title = ""; continue; }
      // In a chat the name often comes on the line above the location.
      if (title) unread.push({ line: title, why: "place" });
      title = line;
      continue;
    }
    const hours = /(\d{1,2}:\d{2})\s*(?:-|–|to|إلى|الى)\s*(\d{1,2}:\d{2})/.exec(line);
    const name = line.replace(/https?:\/\/\S+/g, " ").replace(hours?.[0] ?? "\0", " ").replace(new RegExp(`${NUM}\\s*[,،;\\s]\\s*${NUM}`), " ").replace(/[\s|،,;:–-]+$/g, "").replace(/^[\s|،,;:–-]+/g, "").replace(/\s*[|،,;]\s*([|،,;]\s*)+/g, ", ").replace(/\s+/g, " ").trim();
    stops.push({ name: (name || title).slice(0, 60), ...place, from: hours ? readTime(hours[1]) : null, to: hours ? readTime(hours[2]) : null });
    title = "";
  }
  if (title) unread.push({ line: title, why: "place" });
  return { stops, unread };
}
