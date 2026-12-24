import type { ReactElement } from "react";

interface Props { n: number; seats: number; chairs: number[]; label: string; state: "" | "open" | "blocked"; pressed: boolean; bad: boolean; onClick: () => void }

const MID = 60;
const RING = 48;

/** A round table seen from above. `chairs` holds the colour number of each guest, in seating order. */
export function TableView({ n, seats, chairs, label, state, pressed, bad, onClick }: Props): ReactElement {
  const total = Math.max(seats, chairs.length);
  return (
    <button type="button" className={`table ${state} ${bad ? "bad" : ""}`} aria-pressed={pressed} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const turn = (i / total) * 2 * Math.PI - Math.PI / 2;
          return <circle key={i} className={i < chairs.length ? `chair g${chairs[i]}` : "chair free"} cx={MID + RING * Math.cos(turn)} cy={MID + RING * Math.sin(turn)} r="7.5" />;
        })}
        <circle className="cloth" cx={MID} cy={MID} r="35" />
        <text className="no" x={MID} y="62">{n}</text>
        <text className="load" x={MID} y="79">{chairs.length}/{seats}</text>
      </svg>
    </button>
  );
}
