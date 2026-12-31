import type { Lang, Text } from "./i18n";
import type { Place, Round, Stop, Terms } from "./route";

export interface Home extends Place { name: string }
export interface Work { home: Home; stops: Stop[]; terms: Terms }

export const TERMS: Terms = { drivers: 2, start: 960, speed: 35, minutes: 6, back: true };

/** An invented evening of orders from a shop in Riyadh. The points are rough places in each district, not addresses. */
export const sample = (lang: Lang): Work => {
  const rows: [string, string, number, number, number?, number?][] = [
    ["العليا", "Al Olaya", 24.694, 46.682], ["الملز", "Al Malaz", 24.664, 46.736], ["النخيل", "An Nakheel", 24.747, 46.612, 1020, 1080], ["الياسمين", "Al Yasmin", 24.824, 46.643],
    ["الروضة", "Ar Rawdah", 24.733, 46.772], ["حطين", "Hittin", 24.768, 46.596], ["الملقا", "Al Malqa", 24.803, 46.606], ["النسيم", "An Naseem", 24.728, 46.826, undefined, 1020],
    ["السويدي", "As Suwaidi", 24.594, 46.664], ["الشفا", "Ash Shifa", 24.556, 46.702, 1050, 1140], ["العزيزية", "Al Aziziyah", 24.588, 46.768], ["قرطبة", "Qurtubah", 24.812, 46.737], ["إشبيلية", "Ishbiliyah", 24.79, 46.792, 1080, 1170],
  ];
  return {
    home: { name: lang === "ar" ? "محل الورد" : "Flower shop", lat: 24.712, lng: 46.693 },
    stops: rows.map(([a, e, lat, lng, from, to], i) => ({ id: i + 1, name: lang === "ar" ? a : e, lat, lng, from: from ?? null, to: to ?? null })), terms: TERMS,
  };
};

export const nextId = (stops: Stop[]): number => Math.max(0, ...stops.map((s) => s.id)) + 1;

/** Minutes on the clock as 16:05. */
export const clock = (minutes: number): string => { const m = ((Math.round(minutes) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

const point = (p: Place): string => `${+p.lat.toFixed(6)},${+p.lng.toFixed(6)}`;

/** Links that open the round in Google Maps. One link takes nine stops on the way, so longer rounds come in parts. */
export function mapLinks(points: Place[]): string[] {
  const links: string[] = [];
  for (let i = 0; i < points.length - 1; i += 10) {
    const part = points.slice(i, i + 11), way = part.slice(1, -1).map(point).join("|");
    links.push(`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${point(part[0])}&destination=${point(part[part.length - 1])}${way ? `&waypoints=${encodeURIComponent(way)}` : ""}`);
  }
  return links;
}

/** The message for a driver, with a link for every stop. */
export function message(t: Text, title: string, w: Work, round: Round, nameOf: (id: number) => string): string {
  const lines = [title, `${t.leave} ${clock(w.terms.start)}: ${w.home.name || t.home}`];
  round.visits.forEach((v, i) => {
    const s = w.stops.find((x) => x.id === v.id);
    if (s) lines.push("", `${i + 1}. ${nameOf(v.id)}, ${clock(v.arrive)}`.replace(", ", t.comma), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point(s))}`);
  });
  return lines.join("\n");
}
