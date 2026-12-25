import { useState, type ReactElement } from "react";
import { latin } from "./sheet";

interface NumProps { label: string; value: number; onChange: (v: number) => void; max: number; min?: number; whole?: boolean; empty?: boolean }

/** A number box that also reads Arabic digits, and shows the last good value again when you leave it. */
export function Num({ label, value, onChange, max, min = 0, whole = false, empty = false }: NumProps): ReactElement {
  const [text, setText] = useState<string | null>(null);
  const change = (raw: string): void => {
    const typed = latin(raw).replace(/,/g, "").replace(whole ? /\D/g : /[^\d.-]/g, "");
    setText(typed);
    const n = Number(typed);
    if (typed === "" && min <= 0) onChange(0);
    else if (typed !== "" && Number.isFinite(n)) onChange(Math.min(Math.max(n, min), max));
  };
  return (
    <label className="field">
      <span>{label}</span>
      <input dir="ltr" inputMode={whole ? "numeric" : "decimal"} value={text ?? (empty && value === 0 ? "" : String(value))} onChange={(e) => change(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => setText(null)} />
    </label>
  );
}
