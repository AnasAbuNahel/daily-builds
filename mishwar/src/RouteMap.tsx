import { useEffect, useRef, useState, type MouseEvent, type ReactElement } from "react";
import type { Text } from "./i18n";
import type { Place, Round } from "./route";
import type { Work } from "./work";

type Point = [number, number];

/** Points every few pixels along a line. */
function along(points: Point[]): Point[] {
  return points.slice(1).flatMap(([x, y], i) => {
    const [px, py] = points[i], n = Math.ceil(Math.hypot(x - px, y - py) / 6);
    return Array.from({ length: n }, (_, k): Point => [px + ((x - px) * k) / n, py + ((y - py) * k) / n]);
  });
}

/** One leg as on a metro map, in straight and slanting pieces. Of three shapes it takes the one that stays clear of other stations. */
function leg(a: Point, b: Point, stations: Point[]): Point[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.min(Math.abs(dx), Math.abs(dy)), slant: Point = [Math.sign(dx) * m, Math.sign(dy) * m], rest: Point = [dx - slant[0], dy - slant[1]];
  const others = stations.filter((s) => s !== a && s !== b);
  const shapes = [0.5, 0, 1].map((k): Point[] => {
    const c: Point = [a[0] + rest[0] * k, a[1] + rest[1] * k];
    return [a, c, [c[0] + slant[0], c[1] + slant[1]], b];
  });
  const hits = shapes.map((s) => others.filter(([x, y]) => along(s).some(([px, py]) => Math.hypot(px - x, py - y) < 19)).length);
  return shapes[hits.indexOf(Math.min(...hits))];
}

const path = (points: Point[]): string => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** Fits the places into the drawing, north up, and can turn a point on it back into a place. */
function project(places: Place[], width: number, height: number) {
  const lats = places.map((p) => p.lat), lngs = places.map((p) => p.lng), mid: Place = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
  const squeeze = Math.cos((mid.lat * Math.PI) / 180), side = Math.min(90, width * 0.17), pad = 48;
  const tall = Math.max(0.02, Math.max(...lats) - Math.min(...lats)), wide = Math.max(0.02, (Math.max(...lngs) - Math.min(...lngs)) * squeeze);
  const k = Math.min((height - 2 * pad) / tall, (width - 2 * side) / wide); // pixels for a degree of latitude
  return {
    perKm: k / 111.2,
    to: (p: Place): Point => [width / 2 + (p.lng - mid.lng) * squeeze * k, height / 2 - (p.lat - mid.lat) * k],
    from: ([x, y]: Point): Place => ({ lng: mid.lng + (x - width / 2) / (squeeze * k), lat: mid.lat - (y - height / 2) / k }),
  };
}

interface Label { x: number; y: number; anchor: "start" | "middle" | "end"; box: number[] }

/** Puts each name on the side of its station where it covers least. */
function labels(points: Point[], names: string[], lines: Point[], width: number, height: number): Label[] {
  const taken = points.map(([x, y]) => [x - 13, y - 13, x + 13, y + 13]);
  const cover = (a: number[], b: number[]): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return points.map(([x, y], i) => {
    const w = names[i].length * 7.6 + 6, choices: Label[] = [
      { x: x + 17, y: y + 5, anchor: "start", box: [x + 15, y - 10, x + 17 + w, y + 10] }, { x: x - 17, y: y + 5, anchor: "end", box: [x - 17 - w, y - 10, x - 15, y + 10] },
      { x, y: y - 19, anchor: "middle", box: [x - w / 2, y - 34, x + w / 2, y - 14] }, { x, y: y + 31, anchor: "middle", box: [x - w / 2, y + 14, x + w / 2, y + 36] },
    ];
    const cost = (l: Label): number => taken.reduce((n, b) => n + cover(l.box, b), 0) + lines.filter(([x, y]) => x > l.box[0] && x < l.box[2] && y > l.box[1] && y < l.box[3]).length * 18 + (l.box[0] < 2 || l.box[2] > width - 2 || l.box[1] < 2 || l.box[3] > height - 2 ? 5000 : 0);
    const best = choices.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    taken.push(best.box);
    return best;
  });
}

interface Props { t: Text; work: Work; rounds: Round[]; nameOf: (id: number) => string; placing: boolean; onPlace: (p: Place) => void; num: (n: number) => string }

export function RouteMap({ t, work, rounds, nameOf, placing, onPlace, num }: Props): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setWidth(Math.max(260, el.clientWidth)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const height = Math.round(Math.min(640, Math.max(380, width * 0.82)));
  const { home, stops } = work, view = project([home, ...stops], width, height), h = view.to(home);
  const at = new Map(stops.map((s) => [s.id, view.to(s)]));
  const order = new Map(rounds.flatMap((r, line) => r.visits.map((v, i) => [v.id, { line, n: i + 1 }] as const)));
  const names = [home.name || t.home, ...stops.map((s) => nameOf(s.id))].map((s) => (s.length > 18 ? `${s.slice(0, 17)}…` : s));
  const stations = [h, ...at.values()];
  const drawn = rounds.map((r) => {
    const points = [h, ...r.visits.map((v) => at.get(v.id)).filter((p) => p !== undefined)];
    return { way: points.slice(1).flatMap((p, i) => leg(points[i], p, stations)), back: r.backKm > 0 ? leg(points[points.length - 1], h, stations) : [] };
  });
  const spots = labels(stations, names, drawn.flatMap((d) => [...along(d.way), ...along(d.back)]), width, height);
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((k) => k * view.perKm >= 56) ?? 1000, gap = step * view.perKm;
  const lines = (size: number, middle: number): number[] => Array.from({ length: Math.ceil(size / gap) + 1 }, (_, i) => (middle % gap) + i * gap).filter((x) => x < size);
  const place = (e: MouseEvent<SVGSVGElement>): void => {
    if (!placing) return;
    const r = e.currentTarget.getBoundingClientRect();
    onPlace(view.from([((e.clientX - r.left) / r.width) * width, ((e.clientY - r.top) / r.height) * height]));
  };
  return (
    <div ref={box} className={placing ? "map placing" : "map"}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t.map} onClick={place}>
        <path className="grid" d={[...lines(width, h[0]).map((x) => `M${x.toFixed(1)} 0V${height}`), ...lines(height, h[1]).map((y) => `M0 ${y.toFixed(1)}H${width}`)].join("")} />
        {drawn.map((d, i) => (
          <g key={i} className={`line l${i}`}>
            {d.back.length > 0 && <path className="home-leg" d={path(d.back)} />}
            {d.way.length > 0 && <path d={path(d.way)} />}
          </g>))}
        {stops.map((s) => {
          const [x, y] = at.get(s.id)!, o = order.get(s.id);
          return <g key={s.id} className={`station ${o ? `l${o.line}` : ""}`}><circle cx={x} cy={y} r="12" /><text x={x} y={y} dy=".36em">{o ? o.n : ""}</text></g>;
        })}
        <g className="depot"><rect x={h[0] - 13} y={h[1] - 13} width="26" height="26" rx="5" /><path d={`M${h[0] - 7} ${h[1] + 1}l7-7 7 7M${h[0] - 4.5} ${h[1]}v6.5h9v-6.5`} /></g>
        {spots.map((l, i) => <text key={i} className={i === 0 ? "label start" : "label"} x={l.x} y={l.y} textAnchor={l.anchor}>{names[i]}</text>)}
        <g className="scale"><path d={`M16 ${height - 22}v6h${gap.toFixed(1)}v-6`} /><text x={16 + gap / 2} y={height - 24} textAnchor="middle">{t.km(num(step))}</text></g>
      </svg>
      {placing && <p className="tip">{t.placing}</p>}
    </div>
  );
}
