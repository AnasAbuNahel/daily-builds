import { describe, expect, it } from "vitest";
import { readList, readPlace, readTime, writeLine } from "./paste";
import { hoursOf, kmBetween, plan, type Place, type Stop, type Terms } from "./route";
import { T } from "./i18n";
import { clock, mapLinks, message, sample } from "./work";

const home: Place = { lat: 24.7, lng: 46.7 };
const terms: Terms = { drivers: 1, start: 960, speed: 40, minutes: 5, back: true };
const stop = (id: number, lat: number, lng: number, from: number | null = null, to: number | null = null): Stop => ({ id, name: `S${id}`, lat, lng, from, to });
let seed = 11;
const roll = (): number => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const scatter = (n: number): Stop[] => Array.from({ length: n }, (_, i) => stop(i + 1, 24.55 + roll() * 0.3, 46.55 + roll() * 0.3));

function orders<X>(list: X[]): X[][] { return list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])); }
const length = (order: Place[]): number => [home, ...order].reduce((sum, p, i, l) => sum + kmBetween(p, l[i + 1] ?? home), 0);

describe("plan", () => {
  it("visits every stop once, however many drivers there are", () => {
    for (const drivers of [1, 2, 3, 5]) {
      const stops = scatter(17), p = plan(home, stops, { ...terms, drivers });
      expect(p.rounds.length).toBeLessThanOrEqual(drivers);
      expect(p.rounds.flatMap((r) => r.visits.map((v) => v.id)).sort((a, b) => a - b)).toEqual(stops.map((s) => s.id));
    }
  });
  it("finds the shortest round, checked against every order of 7 stops", () => {
    for (let i = 0; i < 6; i++) {
      const stops = scatter(7);
      expect(plan(home, stops, terms).km).toBeCloseTo(Math.min(...orders(stops).map(length)), 6);
    }
  });
  it("finishes sooner with a second driver", () => {
    const stops = scatter(14);
    expect(plan(home, stops, { ...terms, drivers: 2 }).end).toBeLessThan(plan(home, stops, terms).end - 30);
  });
  it("goes to the customer with a deadline first", () => {
    const stops = [stop(1, 24.72, 46.7), stop(2, 24.74, 46.7), stop(3, 24.6, 46.7, null, 960 + 25)];
    const p = plan(home, stops, terms);
    expect(p.rounds[0].visits[0].id).toBe(3);
    expect(p.late).toBe(0);
  });
  it("waits for a customer who isn't ready", () => {
    const v = plan(home, [stop(1, 24.71, 46.7, 1080, 1140)], terms).rounds[0].visits[0];
    expect(v.arrive).toBe(1080);
    expect(v.wait).toBeGreaterThan(100);
  });
  it("says who will be late when nobody could be on time", () => {
    const p = plan(home, [stop(1, 25.2, 46.7, 960, 965)], terms);
    expect(p.late).toBe(1);
    expect(p.rounds[0].visits[0].late).toBeGreaterThan(60);
  });
  it("adds up times and distances", () => {
    const p = plan(home, [stop(1, 24.8, 46.7)], terms), d = kmBetween(home, { lat: 24.8, lng: 46.7 });
    expect(p.km).toBeCloseTo(2 * d);
    expect(p.end).toBeCloseTo(960 + (2 * d * 60) / 40 + 5);
    expect(plan(home, [stop(1, 24.8, 46.7)], { ...terms, back: false }).km).toBeCloseTo(d);
  });
  it("gives the same plan every time, and none without stops", () => {
    const stops = scatter(12);
    expect(plan(home, stops, terms)).toEqual(plan(home, stops, terms));
    expect(plan(home, [], terms)).toEqual({ rounds: [], km: 0, end: 960, late: 0 });
  });
});

describe("hoursOf", () => {
  it("carries on after midnight", () => {
    expect(hoursOf(stop(1, 0, 0, 1380, 60), 1200)).toEqual({ from: 1380, to: 1500 });
    expect(hoursOf(stop(1, 0, 0, 0, 60), 1200)).toEqual({ from: 1440, to: 1500 });
    expect(hoursOf(stop(1, 0, 0, 900, 930), 960)).toEqual({ from: 900, to: 930 });
  });
});

describe("kmBetween", () => {
  it("measures a degree of latitude", () => { expect(kmBetween({ lat: 24, lng: 46 }, { lat: 25, lng: 46 }) / 1.35).toBeCloseTo(111.2, 0); });
});

describe("readPlace", () => {
  it.each([
    ["https://maps.google.com/?q=24.7136,46.6753"],
    ["https://www.google.com/maps/search/?api=1&query=24.7136%2C46.6753"],
    ["https://www.google.com/maps/place/X/@24.9,46.9,15z/data=!3m1!4b1!4m5!3d24.7136!4d46.6753"],
    ["https://www.google.com/maps/@24.7136,46.6753,15z"],
    ["24.7136, 46.6753"], ["٢٤٫٧١٣٦، ٤٦٫٦٧٥٣"],
  ])("reads %s", (text) => { expect(readPlace(text)).toEqual({ lat: 24.7136, lng: 46.6753 }); });
  it("refuses what isn't a place", () => { for (const s of ["", "Olaya street 12", "0501234567", "https://maps.app.goo.gl/abc123", "124.5, 46.6"]) expect(readPlace(s)).toBeNull(); });
});

describe("readList", () => {
  it("reads names, places and hours", () => {
    expect(readList("Noura, 24.7136, 46.6753, 16:30-18:00\nhttps://maps.google.com/?q=24.8,46.6 Fahd").stops).toEqual([
      { name: "Noura", lat: 24.7136, lng: 46.6753, from: 990, to: 1080 }, { name: "Fahd", lat: 24.8, lng: 46.6, from: null, to: null }]);
  });
  it("takes the name from the line above, as in a chat", () => {
    expect(readList("أم خالد\nhttps://maps.google.com/?q=24.8,46.6").stops[0].name).toBe("أم خالد");
  });
  it("returns what it couldn't read, and why", () => {
    expect(readList("Sara https://maps.app.goo.gl/abc\nNo place here").unread).toEqual([{ line: "Sara https://maps.app.goo.gl/abc", why: "short" }, { line: "No place here", why: "place" }]);
  });
  it("reads back what it writes", () => {
    const s = { name: "Noura", lat: 24.7136, lng: 46.6753, from: 990, to: 1080 };
    expect(readList(writeLine(s)).stops).toEqual([s]);
    expect(readList(writeLine({ ...s, name: "", from: null })).stops).toEqual([{ ...s, name: "", from: null, to: null }]);
  });
  it("reads the time only when it is one", () => { expect(readTime("16:30")).toBe(990); expect(readTime("25:00")).toBeNull(); });
});

describe("for the drivers", () => {
  it("splits long rounds into links of nine stops on the way", () => {
    const points = scatter(12);
    const links = mapLinks([home, ...points]).map((l) => new URL(l).searchParams);
    expect(links.map((l) => l.get("waypoints")?.split("|").length)).toEqual([9, 1]);
    expect(links[1].get("origin")).toBe(links[0].get("destination"));
  });
  it("writes the order, the times and a link for each stop", () => {
    const w = sample("en"), p = plan(w.home, w.stops, w.terms), text = message(T.en, "Driver 1", w, p.rounds[0], (id) => `Stop ${id}`);
    expect(text).toContain(`1. Stop ${p.rounds[0].visits[0].id}, ${clock(p.rounds[0].visits[0].arrive)}`);
    expect(text.match(/https:/g)).toHaveLength(p.rounds[0].visits.length);
  });
  it("shows the clock after midnight", () => { expect(clock(1505)).toBe("01:05"); });
});
