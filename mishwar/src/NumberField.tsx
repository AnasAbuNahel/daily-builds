import { useEffect, useRef, useState, type ReactElement } from "react";
import { readNumber } from "./format";

interface Props { label: string; hideLabel?: boolean; value: number | null; onChange: (n: number | null) => void; min?: number; max?: number; whole?: boolean; optional?: boolean; hint?: string; bad: string }

/** A number box that lets people type freely and only passes on numbers that make sense. */
export function NumberField({ label, hideLabel, value, onChange, min = 0, max = 1_000_000, whole, optional, hint, bad }: Props): ReactElement {
  const shown = value === null ? "" : String(value);
  const [text, setText] = useState(shown);
  const sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setText(shown); } }, [value, shown]);
  const check = (s: string): number | null | undefined => {
    if (s.trim() === "" && optional) return null;
    const n = readNumber(s);
    return n === null || n < min || n > max || (whole && !Number.isInteger(n)) ? undefined : n;
  };
  const wrong = check(text) === undefined;
  return (
    <label className="field">
      <span className={hideLabel ? "sr" : ""}>{label}</span>
      <input inputMode={whole ? "numeric" : "decimal"} dir="ltr" value={text} aria-invalid={wrong} placeholder={hint} onFocus={(e) => e.target.select()}
        onChange={(e) => { setText(e.target.value); const n = check(e.target.value); if (n !== undefined) { sent.current = n; onChange(n); } }}
        onBlur={() => { if (wrong) setText(shown); }} />
      {wrong && <em role="alert">{bad}</em>}
    </label>
  );
}
