import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from "react";
import { award, jumps, type Country, type Reason } from "./gratuity";

const H = 300;
const PAD = { top: 18, bottom: 30, side: 14 };
const STEP = 0.1; // years between plotted points
const EDGE = 0.0001; // plots both sides of a jump
const MIN_SPAN = 12;
const MAX_SPAN = 40;
const HEADROOM = 1.08;
const MONTH = 1 / 12;
const MIN_YEARS = 0.02;
const WIDE_TICKS_FROM = 20;
const WIDE_TICK = 5;
const TICK = 2;
const Y_TICKS = [0.5, 1];
const LABEL_GAP = 6;

interface Props {
  country: Country;
  reason: Reason;
  wage: number;
  years: number;
  rtl: boolean;
  label: string;
  valueText: string;
  xLabel: string;
  short: (n: number) => string;
  onYears: (y: number) => void;
}

/** The award against years of service. Time runs in the reading direction; the marker is a slider. */
export function Chart({ country, reason, wage, years, rtl, label, valueText, xLabel, short, onYears }: Props): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [heldSpan, setHeldSpan] = useState<number | null>(null); // the axis stays still during a drag

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(e.contentRect.width, 1)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const span = heldSpan ?? Math.min(Math.max(MIN_SPAN, Math.ceil(years) + 2), MAX_SPAN);
  const top = Math.max(award(country, "ended", wage, span).total, 1) * HEADROOM;
  const inner = w - PAD.side * 2;
  const x = (v: number): number => {
    const p = (Math.min(v, span) / span) * inner;
    return rtl ? w - PAD.side - p : PAD.side + p;
  };
  const y = (v: number): number => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);

  const path = (r: Reason): string => {
    const xs = jumps(country, r).flatMap((j) => [j - EDGE, j, j + EDGE]);
    for (let i = 0; i <= Math.round(span / STEP); i += 1) xs.push(i * STEP);
    return xs.filter((v) => v <= span).sort((a, b) => a - b)
      .map((v, i) => `${i ? "L" : "M"}${x(v).toFixed(1)} ${y(award(country, r, wage, v).total).toFixed(1)}`).join("");
  };

  const now = award(country, reason, wage, years).total;
  const compare = country === "sa" && reason === "resigned";
  const main = path(reason);
  const tick = span > WIDE_TICKS_FROM ? WIDE_TICK : TICK;
  const ticks = Array.from({ length: Math.floor(span / tick) + 1 }, (_, i) => i * tick);

  const clamp = (v: number): number => Math.min(Math.max(v, MIN_YEARS), span);
  const drag = (e: PointerEvent<HTMLDivElement>): void => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = (e.clientX - r.left - PAD.side) / inner;
    onYears(clamp((rtl ? 1 - p : p) * span));
  };
  const down = (e: PointerEvent<HTMLDivElement>): void => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeldSpan(span);
    drag(e);
  };
  const key = (e: KeyboardEvent): void => {
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const by: Record<string, number> = { [forward]: MONTH, ArrowUp: MONTH, [back]: -MONTH, ArrowDown: -MONTH, PageUp: 1, PageDown: -1 };
    if (!(e.key in by)) return;
    e.preventDefault();
    onYears(Math.min(Math.max(years + by[e.key], MIN_YEARS), MAX_SPAN));
  };

  return (
    <div ref={box} className="chart" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={span}
      aria-valuenow={Number(years.toFixed(2))} aria-valuetext={valueText} onKeyDown={key}
      onPointerDown={down} onPointerMove={(e) => heldSpan !== null && drag(e)}
      onPointerUp={() => setHeldSpan(null)} onPointerCancel={() => setHeldSpan(null)}>
      <svg width={w} height={H} aria-hidden>
        {Y_TICKS.map((f) => {
          const v = (top / HEADROOM) * f;
          return (
            <g key={f}>
              <line className="grid" x1={PAD.side} x2={w - PAD.side} y1={y(v)} y2={y(v)} />
              <text className="tick" x={x(0)} y={y(v) - LABEL_GAP} textAnchor={rtl ? "end" : "start"}>{short(v)}</text>
            </g>
          );
        })}
        <path className="area" d={`${main}L${x(span)} ${y(0)}L${x(0)} ${y(0)}Z`} />
        {compare && <path className="line full" d={path("ended")} />}
        <path className="line main" d={main} />
        <line className="axis" x1={PAD.side} x2={w - PAD.side} y1={y(0)} y2={y(0)} />
        {ticks.map((v) => <text key={v} className="tick" x={x(v)} y={H - LABEL_GAP * 2} textAnchor="middle">{v}</text>)}
        <line className="marker" x1={x(years)} x2={x(years)} y1={PAD.top} y2={y(0)} />
        <circle className="dot" cx={x(years)} cy={y(now)} r={9} />
      </svg>
      <p className="xlabel">{xLabel}</p>
    </div>
  );
}
