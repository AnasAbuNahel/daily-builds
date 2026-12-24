import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { Num } from "./fields";
import { T, type Lang } from "./i18n";
import { areApart, autoSeat, blocked, issues, MAX_PARTIES, MAX_SEATS, MAX_TABLES, MIN_SEATS, parseGuests, partiesAt, people, type Party, type Seating, type Table } from "./seat";
import { TableView } from "./TableView";

const KEY = "maqaad";
const SITE = "https://anasabunahel.github.io/portfolio/";
const COLOURS = 8;
const MAX_SIZE = 16;
const UNDO_STEPS = 30;
const SAMPLE_TABLES = 9;
const SAMPLE_SEATS = 10;

interface Plan { parties: Party[]; tables: Table[]; seating: Seating }
interface Saved extends Plan { lang: Lang; dark: boolean; example: boolean }

const SIZES = [1, 5, 6, 4, 1, 2, 1, 1, 6, 1, 5, 2, 4, 1, 2, 1, 4, 2, 2, 1, 1, 2, 6, 1, 2, 5, 1, 4];
const GROUP_ENDS = [7, 14, 20, 25, 28];
const HONOURED = [1, 8];
const RIVALS = [5, 27];
const LATE = [17, 25]; // left waiting in the example, so there is something to do
const samplePeople = (lang: Lang): Party[] => SIZES.map((size, i) => ({
  id: i + 1, size, name: T[lang].sample[i], group: T[lang].groups[GROUP_ENDS.findIndex((end) => i < end)],
  front: HONOURED.includes(i + 1), apart: i + 1 === RIVALS[0] ? [RIVALS[1]] : [],
}));
const sample = (lang: Lang): Plan => {
  const parties = samplePeople(lang);
  const tables = Array.from({ length: SAMPLE_TABLES }, (_, i) => ({ id: i + 1, seats: SAMPLE_SEATS }));
  const seating = Object.fromEntries(Object.entries(autoSeat(parties, tables)).filter(([id]) => !LATE.includes(Number(id))));
  return { parties, tables, seating };
};
const read = (): Partial<Saved> => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>; } catch { return {}; }
};
function initial(): Saved {
  const s = read();
  const asked = new URLSearchParams(location.search).get("lang") ?? s.lang;
  const lang: Lang = asked === "ar" || asked === "en" ? asked : navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
  const own = !s.example && Array.isArray(s.parties) && Array.isArray(s.tables) && s.seating;
  const plan = own ? { parties: s.parties!, tables: s.tables!, seating: s.seating! } : sample(lang);
  return { ...plan, lang, example: !own, dark: s.dark ?? matchMedia("(prefers-color-scheme: dark)").matches };
}

export default function App(): ReactElement {
  const [s, setS] = useState(initial);
  const [past, setPast] = useState<Partial<Plan>[]>([]);
  const [party, setParty] = useState<number | null>(null);
  const [table, setTable] = useState<number | null>(null);
  const [say, setSay] = useState("");
  const [query, setQuery] = useState("");
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const nameBox = useRef<HTMLInputElement>(null);
  const { parties, tables, seating, lang, dark } = s;
  const t = T[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: the plan lasts for this visit */ } }, [s]);

  /** Changes the plan and remembers what it replaced, so it can be undone. Typing in a box uses `edit` instead. */
  const act = (change: Partial<Plan>, message = "", example = false): void => {
    const before = Object.fromEntries((Object.keys(change) as (keyof Plan)[]).map((k) => [k, s[k]])) as Partial<Plan>;
    setPast((p) => [...p, before].slice(-UNDO_STEPS));
    setS({ ...s, ...change, example });
    setSay(message);
  };
  const undo = (): void => {
    const last = past.at(-1);
    if (!last) return;
    setS({ ...s, ...last, example: false });
    setPast(past.slice(0, -1));
    setSay("");
    setParty(null);
    setTable(null);
  };
  const edit = (id: number, change: Partial<Party>): void => setS({ ...s, example: false, parties: parties.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const load = (plan: Plan, to: Lang): void => { setS({ ...s, ...plan, lang: to, example: true }); setPast([]); setParty(null); setTable(null); setSay(""); };

  const groups = useMemo(() => [...new Set(parties.map((p) => p.group))].filter(Boolean), [parties]);
  const colour = (p: Party): number => (p.group ? (groups.indexOf(p.group) % COLOURS) + 1 : 0);
  const at = (id: number): number => tables.findIndex((x) => x.id === seating[id]) + 1; // 0 while waiting
  const name = (p?: Party): string => p?.name.trim() || t.unnamed;
  const byId = (id: number | null): Party | undefined => parties.find((p) => p.id === id);
  const without = (id: number): Seating => Object.fromEntries(Object.entries(seating).filter(([k]) => Number(k) !== id));

  const waiting = parties.filter((p) => at(p.id) === 0);
  const wait = people(waiting);
  const total = people(parties);
  const chairs = tables.reduce((n, x) => n + x.seats, 0);
  const problems = issues(parties, tables, seating);
  const short = total - chairs;
  const usual = tables.at(-1)?.seats ?? SAMPLE_SEATS;
  const more = Math.min(Math.ceil(short / usual), MAX_TABLES - tables.length);
  const stuck = waiting.length > 0 && tables.length > 0 && waiting.every((p) => tables.every((x) => blocked(p, x, parties, seating)));
  const stuckApart = stuck && waiting.some((p) => tables.some((x) => { const b = blocked(p, x, parties, seating); return b?.why === "apart" && b.free >= p.size; }));
  const used = new Set(parties.map((p) => at(p.id)).filter(Boolean)).size;

  const seatAt = (p: Party, target: Table): void => {
    const n = tables.indexOf(target) + 1;
    const why = blocked(p, target, parties, seating);
    if (why) { setSay(why.why === "full" ? t.full(n, Math.max(why.free, 0)) : t.enemy(n, name(byId(why.other)))); return; }
    act({ seating: { ...seating, [p.id]: target.id } }, t.moved(name(p), n));
    setParty(null);
  };
  const clickTable = (x: Table): void => {
    const p = byId(party);
    if (p) { seatAt(p, x); return; }
    setSay("");
    setTable(table === x.id ? null : x.id);
  };
  const clickParty = (id: number): void => { setParty(party === id ? null : id); setTable(null); setSay(""); };
  const nextTable = Math.max(0, ...tables.map((x) => x.id)) + 1;
  const addTables = (n: number): void => act({ tables: [...tables, ...Array.from({ length: n }, (_, i) => ({ id: nextTable + i, seats: usual }))] });
  const nextParty = Math.max(0, ...parties.map((p) => p.id)) + 1;
  const addParty = (): void => {
    if (parties.length >= MAX_PARTIES) { setNote(t.limit(MAX_PARTIES)); return; }
    act({ parties: [{ id: nextParty, name: "", size: 1, group: "", front: false, apart: [] }, ...parties] });
    setQuery("");
    setOnlyWaiting(false);
    setTable(null);
    setParty(nextParty);
    requestAnimationFrame(() => nameBox.current?.focus());
  };
  const removeParty = (id: number): void => {
    act({ parties: parties.filter((p) => p.id !== id).map((p) => (p.apart.includes(id) ? { ...p, apart: p.apart.filter((a) => a !== id) } : p)), seating: without(id) });
    setParty(null);
  };
  const takeList = (replace: boolean): void => {
    const { rows, skipped } = parseGuests(pasted);
    if (rows.length === 0) { setNote(t.pasteBad); return; }
    const keep = replace ? [] : parties;
    const fits = rows.slice(0, MAX_PARTIES - keep.length);
    act({ parties: [...keep, ...fits.map((r, i) => ({ ...r, id: nextParty + i, front: false, apart: [] }))], ...(replace ? { seating: {} } : {}) });
    setNote([skipped > 0 && t.pasteSkipped(skipped), fits.length < rows.length && t.limit(MAX_PARTIES)].filter(Boolean).join(" "));
    setPasted("");
    setPasting(false);
    setParty(null);
  };
  const setApart = (p: Party, other: number, on: boolean): void => act({
    parties: parties.map((x) => {
      if (x.id === p.id) return { ...x, apart: on ? [...x.apart, other] : x.apart.filter((a) => a !== other) };
      return !on && x.id === other ? { ...x, apart: x.apart.filter((a) => a !== p.id) } : x;
    }),
  });

  const chosen = byId(party);
  const open = tables.find((x) => x.id === table);
  const openNo = open ? tables.indexOf(open) + 1 : 0;
  const openHere = open ? partiesAt(parties, seating, open.id) : [];
  const q = query.trim().toLowerCase();
  const shown = parties.filter((p) => p.id === party || ((!onlyWaiting || at(p.id) === 0) && (!q || `${p.name} ${p.group}`.toLowerCase().includes(q))));
  const sorted = [...parties].sort((a, b) => a.name.localeCompare(b.name, lang));

  const editor = (p: Party): ReactElement => (
    <div className="editor">
      <label className="field name"><span>{t.party}</span><input ref={nameBox} value={p.name} maxLength={60} onChange={(e) => edit(p.id, { name: e.target.value })} /></label>
      <Num label={t.size} value={p.size} min={1} max={MAX_SIZE} onChange={(size) => edit(p.id, { size })} />
      <label className="field"><span>{t.group}</span><input list="groups" value={p.group} maxLength={40} onChange={(e) => edit(p.id, { group: e.target.value })} /></label>
      <label className="field"><span>{t.where}</span>
        <select value={at(p.id)} onChange={(e) => { const n = Number(e.target.value); if (n) seatAt(p, tables[n - 1]); else act({ seating: without(p.id) }); }}>
          <option value={0}>{t.noTable}</option>
          {tables.map((x, i) => {
            const why = blocked(p, x, parties, seating);
            const free = x.seats - people(partiesAt(parties, seating, x.id));
            return <option key={x.id} value={i + 1} disabled={why !== null && at(p.id) !== i + 1}>{t.table(i + 1)} ({why?.why === "full" ? t.isFull : why ? t.isApart : t.free(free)})</option>;
          })}
        </select>
      </label>
      <label className="field"><span>{t.apart}</span>
        <select value="" onChange={(e) => setApart(p, Number(e.target.value), true)}>
          <option value="">{t.pick}</option>
          {parties.filter((x) => x.id !== p.id && !areApart(x, p)).map((x) => <option key={x.id} value={x.id}>{name(x)}</option>)}
        </select>
      </label>
      {parties.some((x) => x.id !== p.id && areApart(x, p)) && (
        <ul className="chips">
          {parties.filter((x) => x.id !== p.id && areApart(x, p)).map((x) => (
            <li key={x.id}><button type="button" aria-label={t.apartRemove(name(x))} onClick={() => setApart(p, x.id, false)}>{name(x)} <span aria-hidden="true">×</span></button></li>))}
        </ul>)}
      <label className="check"><input type="checkbox" checked={p.front} onChange={(e) => edit(p.id, { front: e.target.checked })} />{t.front}</label>
      <button type="button" className="quiet danger" onClick={() => removeParty(p.id)}>{t.remove}</button>
    </div>
  );

  return (
    <>
      <div className="screen">
        <header className="bar">
          <p className="brand"><b>{t.name}</b><span>{t.title}</span></p>
          <div className="bar-tools">
            <button type="button" className="quiet" lang={lang === "ar" ? "en" : "ar"} onClick={() => { const to: Lang = lang === "ar" ? "en" : "ar"; if (s.example) load(sample(to), to); else { setS({ ...s, lang: to }); setSay(""); setNote(""); } }}>{t.lang}</button>
            <button type="button" className="quiet" onClick={() => setS({ ...s, dark: !dark })}>{dark ? t.light : t.dark}</button>
          </div>
        </header>

        <main>
          <section className="answer">
            <div aria-live="polite">
              <h1>{total === 0 ? t.empty : problems.length > 0 ? t.fix : wait > 0 ? t.waiting(wait) : t.done(total, used)}</h1>
              {problems.length > 0 ? (
                <ul className="problems">{problems.map((x) => {
                  const n = tables.findIndex((y) => y.id === x.table) + 1;
                  return <li key={`${x.table}${x.why}${x.pair}`}>{x.pair ? t.together(n, name(byId(x.pair[0])), name(byId(x.pair[1]))) : t.over(n, x.by)}</li>;
                })}</ul>
              ) : <p>{total === 0 ? t.emptyText : short > 0 ? t.short(short, Math.ceil(short / usual)) : stuck ? (stuckApart ? t.apartStuck : t.scattered) : t.chairs(chairs, chairs - total + wait)}</p>}
            </div>
            <div className="actions">
              {short > 0 && more > 0 && <button type="button" className="solid" onClick={() => addTables(more)}>{t.addTables(more)}</button>}
              {wait > 0 && short <= 0 && !stuck && <button type="button" className="solid" onClick={() => { act({ seating: autoSeat(parties, tables, seating) }); setParty(null); }}>{t.seat}</button>}
              <button type="button" className="line" disabled={total === 0 || tables.length === 0} onClick={() => { act({ seating: autoSeat(parties, tables) }); setParty(null); }}>{t.again}</button>
              <button type="button" className="line" disabled={wait === total} onClick={() => window.print()}>{t.print}</button>
              <button type="button" className="quiet" disabled={past.length === 0} onClick={undo}>{t.undo}</button>
            </div>
          </section>

          <div className="work">
            <section className="hall-side" aria-labelledby="h-hall">
              <div className="head">
                <h2 id="h-hall">{t.hall}</h2>
                <div>
                  <button type="button" className="quiet" disabled={wait === total} onClick={() => act({ seating: {} })}>{t.clear}</button>
                  <button type="button" className="line" disabled={tables.length >= MAX_TABLES} onClick={() => addTables(1)}>{t.addTables(1)}</button>
                </div>
              </div>
              <div className="hall">
                <p className="stage">{t.stage}</p>
                <div className="tables">
                  {tables.map((x, i) => {
                    const here = partiesAt(parties, seating, x.id);
                    const seats = here.flatMap((p) => Array.from({ length: p.size }, () => colour(p)));
                    return <TableView key={x.id} n={i + 1} seats={x.seats} chairs={seats} label={t.tableState(i + 1, seats.length, x.seats)} pressed={table === x.id}
                      bad={problems.some((b) => b.table === x.id)} state={!chosen || at(chosen.id) === i + 1 ? "" : blocked(chosen, x, parties, seating) ? "blocked" : "open"} onClick={() => clickTable(x)} />;
                  })}
                </div>
                {groups.length > 0 && <ul className="legend">{groups.map((g, i) => <li key={g}><i className={`dot g${(i % COLOURS) + 1}`} />{g}</li>)}</ul>}
              </div>
              <div className="tray">
                {open ? (
                  <>
                    <div className="head"><h3>{t.table(openNo)}</h3><p>{t.taken(people(openHere), open.seats)}</p><button type="button" className="quiet" onClick={() => setTable(null)}>{t.close}</button></div>
                    {openHere.length === 0 ? <p className="muted">{t.nobody}</p> : (
                      <ul className="sitting">{openHere.map((p) => (
                        <li key={p.id}><button type="button" onClick={() => clickParty(p.id)}><i className={`dot g${colour(p)}`} />{name(p)} <span>{p.size}</span></button></li>))}
                      </ul>)}
                    <div className="table-tools">
                      <Num key={open.id} label={t.seats} value={open.seats} min={MIN_SEATS} max={MAX_SEATS} onChange={(seats) => act({ tables: tables.map((x) => (x.id === open.id ? { ...x, seats } : x)) })} />
                      <button type="button" className="line" disabled={tables.every((x) => x.seats === open.seats)} onClick={() => act({ tables: tables.map((x) => ({ ...x, seats: open.seats })) })}>{t.all}</button>
                      <button type="button" className="quiet danger" onClick={() => { act({ tables: tables.filter((x) => x.id !== open.id), seating: Object.fromEntries(Object.entries(seating).filter(([, v]) => v !== open.id)) }); setTable(null); }}>{t.removeTable}</button>
                    </div>
                  </>
                ) : (
                  <p className="muted" aria-live="polite">{say || (chosen ? t.choose(name(chosen)) : t.hint)}</p>
                )}
              </div>
            </section>

            <section className="guests" aria-labelledby="h-list">
              <div className="head">
                <h2 id="h-list">{t.list}</h2>
                <div>
                  <button type="button" className="quiet" aria-expanded={pasting} onClick={() => { setPasting(!pasting); setNote(""); }}>{t.paste}</button>
                  <button type="button" className="line" onClick={addParty}>{t.add}</button>
                </div>
              </div>
              {pasting && (
                <div className="paste">
                  <label htmlFor="paste">{t.pasteLabel}</label>
                  <textarea id="paste" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} />
                  <p className="muted">{t.pasteHint}</p>
                  <div className="actions">
                    <button type="button" className="solid" onClick={() => takeList(false)}>{t.pasteAdd}</button>
                    <button type="button" className="line" onClick={() => takeList(true)}>{t.pasteReplace}</button>
                    <button type="button" className="quiet" onClick={() => { setPasting(false); setNote(""); }}>{t.cancel}</button>
                  </div>
                </div>)}
              <p className="note" role="status">{note}</p>
              {parties.length > 0 && (
                <div className="find">
                  <input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
                  <div className="seg" role="group" aria-label={t.list}>
                    <button type="button" aria-pressed={!onlyWaiting} onClick={() => setOnlyWaiting(false)}>{t.everyone}</button>
                    <button type="button" aria-pressed={onlyWaiting} onClick={() => setOnlyWaiting(true)}>{t.onlyWaiting}</button>
                  </div>
                </div>)}
              <ul className="rows">
                {shown.map((p) => (
                  <li key={p.id} className={party === p.id ? "on" : ""}>
                    <button type="button" className="row" aria-expanded={party === p.id} onClick={() => clickParty(p.id)}>
                      <i className={`dot g${colour(p)}`} /><span className="who">{name(p)}</span><span className="size">{p.size}</span>
                      <span className={at(p.id) ? "where" : "where none"}>{at(p.id) ? t.table(at(p.id)) : t.noTable}</span>
                    </button>
                    {party === p.id && editor(p)}
                  </li>))}
              </ul>
              {parties.length > 0 && shown.length === 0 && <p className="muted">{q ? t.noMatch : t.noneWaiting}</p>}
              <datalist id="groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
              {parties.length > 0 ? <button type="button" className="quiet danger" onClick={() => { act({ parties: [], seating: {} }); setParty(null); setNote(""); }}>{t.removeAll}</button>
                : <button type="button" className="line" onClick={() => { act(sample(lang), "", true); setNote(""); }}>{t.example}</button>}
            </section>
          </div>
        </main>
        <footer><p>{t.footer}</p><p><a href={SITE}>{t.by}</a></p></footer>
      </div>

      <div className="paper" aria-hidden="true">
        <section>
          <h2>{t.doorList}</h2>
          <ul className="door">{sorted.map((p) => <li key={p.id}><span>{name(p)} ({p.size})</span><b>{at(p.id) || t.noTable}</b></li>)}</ul>
        </section>
        <section>
          <h2>{t.tableList}</h2>
          <div className="cards">{tables.map((x, i) => {
            const here = partiesAt(parties, seating, x.id);
            return here.length > 0 && <div key={x.id}><h3>{t.table(i + 1)}</h3><p>{t.taken(people(here), x.seats)}</p><ul>{here.map((p) => <li key={p.id}>{name(p)} ({p.size})</li>)}</ul></div>;
          })}</div>
        </section>
      </div>
    </>
  );
}
