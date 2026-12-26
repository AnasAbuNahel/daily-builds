import { useMemo, useState, type ReactElement } from "react";
import type { T } from "./i18n";
import { entries, guess, MAX_ROWS, type Entry } from "./read";

export interface Source { text: string; date: number; amount: number }
interface Props { side: "bank" | "inv"; t: (typeof T)["en"]; money: (v: number) => string; day: (d: number | null) => string; onUse: (s: Source) => void; onClose: () => void }

const MAX_BYTES = 5e6;
const EXTENSIONS = ".csv,.txt,.tsv";

/** Reads a file as UTF-8, or as Windows Arabic when that is how an older Excel saved it. */
async function readFile(file: File): Promise<string | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.size > MAX_BYTES || bytes.slice(0, 4096).includes(0)) return null; // an .xlsx or a PDF, not text
  const text = new TextDecoder().decode(bytes);
  return text.includes("\ufffd") ? new TextDecoder("windows-1256").decode(bytes) : text;
}

/** Paste box and file picker, with the columns it found and a look at the first lines before you use them. */
export function Loader({ side, t, money, day, onUse, onClose }: Props): ReactElement {
  const [text, setText] = useState("");
  const [cols, setCols] = useState<{ date?: number; amount?: number }>({});
  const [bad, setBad] = useState(false);
  const g = useMemo(() => ({ ...guess(text), ...cols }), [text, cols]);
  const list: Entry[] = useMemo(() => entries(g).list, [g]);
  const put = (s: string): void => { setText(s); setCols({}); setBad(false); };
  const pick = (which: "date" | "amount", label: string): ReactElement => (
    <label className="field"><span>{label}</span>
      <select value={g[which]} onChange={(e) => setCols({ ...cols, [which]: Number(e.target.value) })}>
        <option value={-1}>{t.noCol}</option>
        {Array.from({ length: g.width }, (_, i) => <option key={i} value={i}>{g.head?.[i] || t.col(i + 1)}</option>)}
      </select></label>);

  return (
    <div className="loader">
      <label className="field"><span>{t.paste}</span><textarea rows={5} dir="auto" autoFocus value={text} onChange={(e) => put(e.target.value)} /></label>
      <label className="field"><span>{t.file}</span>
        <input type="file" accept={EXTENSIONS} onChange={(e) => { const f = e.target.files?.[0]; if (f) void readFile(f).then((s) => { if (s === null) { put(""); setBad(true); } else put(s); }); }} /></label>
      {bad && <p className="warn" role="alert">{t.badFile}</p>}
      {text.trim() && (
        <>
          <div className="two">{pick("date", t.dateCol)}{pick("amount", t.amountCol)}</div>
          <p role="status">{t.found(list.length)}{list.length === MAX_ROWS && ` ${t.limit(MAX_ROWS)}`}</p>
          <ul className="slips">{list.slice(0, 3).map((e) => <li key={e.id} className={`slip ${side}`}><b dir="ltr">{money(e.amount)}</b><span dir="auto">{e.text}</span><time>{day(e.date)}</time></li>)}</ul>
        </>)}
      <div className="actions">
        <button type="button" className="solid" disabled={list.length === 0} onClick={() => onUse({ text, date: g.date, amount: g.amount })}>{t.use}</button>
        <button type="button" className="quiet" onClick={onClose}>{t.cancel}</button>
      </div>
    </div>
  );
}
