import { type KeyboardEvent, type MouseEvent, type ReactElement } from "react";
import type { Kind, Mark, Part } from "./handover";
import type { Text } from "./i18n";

/** The car unfolded: seen from above in the middle, with each side laid flat beside it. */
const MIDDLE: Partial<Record<Part, string>> = {
  frontBumper: "M116 46Q180 6 244 46L247 66Q180 40 113 66Z",
  hood: "M113 72Q180 46 247 72L241 150Q180 134 119 150Z",
  windshield: "M120 156Q180 140 240 156L227 200Q180 190 133 200Z",
  roof: "M133 206Q180 196 227 206L227 322Q180 330 133 322Z",
  rearWindow: "M133 328Q180 336 227 328L239 366Q180 378 121 366Z",
  trunk: "M120 372Q180 384 240 372L246 430Q180 446 114 430Z",
  rearBumper: "M114 436Q180 452 246 436L243 458Q180 490 117 458Z",
};
const SIDE = {
  FrontWing: "M99 74Q72 72 50 82L50 88A25 25 0 0 1 50 138L50 162L106 154Z",
  FrontDoor: "M50 168L107 160L124 206L124 261L50 261Z",
  RearDoor: "M50 267L124 267L124 320L112 352L50 352Z",
  RearWing: "M50 358L110 358L101 432Q74 442 50 434L50 426A25 25 0 0 0 50 376Z",
};
const GLASS = "M96 172L104 171L117 208L117 254L96 254ZM96 274L117 274L117 318L107 345L96 345Z";
const WHEELS = { FrontWheel: 113, RearWheel: 401 };

/** A sign for each kind, so colour is never the only difference. */
export function Glyph({ kind }: { kind: Kind }): ReactElement {
  if (kind === "dent") return <circle r="4" />;
  return <path d={kind === "scratch" ? "M-5 4L5-4" : kind === "crack" ? "M-5 3L-1.5-3L1.5 3L5-3" : "M-4-4L4 4M4-4L-4 4"} />;
}

interface Props { t: Text; marks: Mark[]; kind: Kind; add: (part: Part, x: number, y: number) => void }

export function Car({ t, marks, kind, add }: Props): ReactElement {
  const click = (part: Part) => (e: MouseEvent<SVGElement>): void => {
    const svg = e.currentTarget.ownerSVGElement;
    const m = svg?.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    add(part, Math.round(p.x), Math.round(p.y));
  };
  const key = (part: Part) => (e: KeyboardEvent<SVGGraphicsElement>): void => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const b = e.currentTarget.getBBox();
    // Marks added by keyboard fan out from the middle instead of covering each other.
    const n = marks.filter((m) => m.part === part).length;
    const x = b.x + b.width / 2 + ((n % 3) - 1) * (n ? 16 : 0), y = b.y + b.height / 2 + Math.floor(n / 3) * 16;
    add(part, Math.round(part.startsWith("right") ? 360 - x : x), Math.round(y));
  };
  const on = (part: Part) => ({ role: "button", tabIndex: 0, "aria-label": t.addTo(t.kinds[kind], t.parts[part]), className: "part", onClick: click(part), onKeyDown: key(part) });
  const side = (s: "left" | "right"): ReactElement => (
    <g transform={s === "right" ? "translate(360 0) scale(-1 1)" : undefined}>
      {(Object.keys(SIDE) as (keyof typeof SIDE)[]).map((k) => <path key={k} d={SIDE[k]} {...on(`${s}${k}`)} />)}
      <path d={GLASS} className="glass" />
      {(Object.keys(WHEELS) as (keyof typeof WHEELS)[]).map((k) => (
        <g key={k}><circle cx="44" cy={WHEELS[k]} r="20" {...on(`${s}${k}`)} className="part wheel" /><circle cx="44" cy={WHEELS[k]} r="9" className="hub" /></g>))}
    </g>
  );
  return (
    <figure className="bay">
      <svg viewBox="0 0 360 500" role="group" aria-label={t.drawing}>
        {side("left")}{side("right")}
        {(Object.keys(MIDDLE) as Part[]).map((k) => <path key={k} d={MIDDLE[k]} {...on(k)} className={k === "windshield" || k === "rearWindow" ? "part window" : "part"} />)}
        <path d="M121 66Q130 56 146 53L148 60Q134 63 123 72ZM239 66Q230 56 214 53L212 60Q226 63 237 72Z" className="lamp" />
        <path d="M118 424L140 431L140 438L117 432ZM242 424L220 431L220 438L243 432Z" className="lamp back" />
        {marks.map((m, i) => (
          <g key={m.id} className={`mark ${m.stage}`} transform={`translate(${m.x} ${m.y})`} aria-hidden>
            <circle r="11" className="disc" /><g className="glyph"><Glyph kind={m.kind} /></g>
            <text x="10" y="-9" className="n">{i + 1}</text>
          </g>))}
      </svg>
      <span className="end-label top-end">{t.front}</span><span className="end-label low-end">{t.rear}</span>
    </figure>
  );
}
