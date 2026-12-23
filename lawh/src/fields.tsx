import { useState, type ReactElement } from "react";
import { latin } from "./cut";
import type { Unit } from "./i18n";

const PER: Record<Unit, number> = { mm: 1, cm: 10 };

interface NumProps { label: string; value: number; onChange: (v: number) => void; unit?: Unit; whole?: boolean; hideLabel?: boolean; suffix?: string; bad?: boolean; max?: number }

/** A number box that keeps what was typed (Arabic digits too) and reports millimetres when it has a unit. */
export function Num({ label, value, onChange, unit, whole = false, hideLabel = false, suffix, bad = false, max = 100000 }: NumProps): ReactElement {
  const per = unit ? PER[unit] : 1;
  const [text, setText] = useState(value > 0 || !hideLabel ? String(value / per) : "");
  const change = (raw: string): void => {
    const s = latin(raw).replace(whole ? /\D/g : /[^\d.]/g, "");
    setText(s);
    onChange(Math.min((Number(s) || 0) * per, max));
  };
  return (
    <label className="field">
      <span className={hideLabel ? "sr" : ""}>{label}</span>
      <span className="input">
        <input dir="ltr" inputMode={whole ? "numeric" : "decimal"} value={text} aria-invalid={bad || undefined} onChange={(e) => change(e.target.value)} onFocus={(e) => e.target.select()} />
        {suffix && <em>{suffix}</em>}
      </span>
    </label>
  );
}
