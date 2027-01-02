import type { CSSProperties, ReactElement } from "react";
import type { Text } from "./i18n";
import type { Bill } from "./shares";

interface Props { t: Text; bills: Bill[]; chosen: number | null; onChoose: (id: number) => void; amount: (minor: number) => string; full: (minor: number) => string }

/** The front of the building, one window for each flat. A window is lit as far as its bill is paid. */
export function Facade({ t, bills, chosen, onChoose, amount, full }: Props): ReactElement {
  const floors = [...new Set(bills.map((b) => b.flat.floor))].sort((a, b) => b - a), hasGround = floors.includes(0);
  const label = (f: number): string => (f === 0 ? t.ground : t.floorN(f));
  const light = (b: Bill): number => (b.left <= 0 ? 1 : Math.max(0, b.flat.paid) / b.due);
  const state = (b: Bill): string => (b.left > 0 ? t.toPay(full(b.left)) : b.due > 0 ? t.paid : t.nothing);
  return (
    <div className="scene">
      <div className="roof" aria-hidden><i className="tank" /><i className="tank" /></div>
      <ol className="house" aria-label={t.facade}>
        {floors.map((f) => (
          <li key={f} className="floor">
            <span className="level">{label(f)}</span>
            <ul>{bills.filter((b) => b.flat.floor === f).map((b) => (
              <li key={b.flat.id}>
                <button type="button" className={`flat ${b.flat.vacant ? "shut" : ""}`} aria-pressed={chosen === b.flat.id} onClick={() => onChoose(b.flat.id)} aria-label={[t.flat(b.flat.door), b.flat.resident, b.flat.vacant ? t.vacant : "", state(b)].filter(Boolean).join(t.comma)}>
                  <i className="window" style={{ "--lit": `${(light(b) * 100).toFixed(1)}%` } as CSSProperties} />
                  <b>{b.flat.door}</b><small>{b.left > 0 ? amount(b.left) : b.due > 0 ? t.paid : "0"}</small>
                </button>
              </li>))}</ul>
          </li>))}
        {!hasGround && <li className="entrance" aria-hidden><i /></li>}
      </ol>
    </div>
  );
}
