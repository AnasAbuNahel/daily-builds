import { useState, type ReactElement } from "react";
import { latin } from "./seat";

interface NumProps { label: string; value: number; min: number; max: number; onChange: (v: number) => void }

/** A whole-number box. Reads Arabic digits, and goes back to the last good value when left empty or out of range. */
export function Num({ label, value, min, max, onChange }: NumProps): ReactElement {
  const [text, setText] = useState<string | null>(null);
  const change = (raw: string): void => {
    const digits = latin(raw).replace(/\D/g, "");
    setText(digits);
    const n = Number(digits);
    if (digits && n >= min && n <= max) onChange(n);
  };
  return (
    <label className="field num">
      <span>{label}</span>
      <input dir="ltr" inputMode="numeric" value={text ?? String(value)} onChange={(e) => change(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => setText(null)} />
    </label>
  );
}
