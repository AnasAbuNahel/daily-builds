import { useEffect, useMemo, useState, type ReactElement } from "react";
import { Chart } from "./Chart";
import { addYears, award, DAY, FIRST_BAND_YEARS, lastDayFor, nextStep, parseDate, serviceYears, shareFor, toIso, type Country, type Reason } from "./gratuity";
import { LAW, T, type Lang } from "./i18n";

const LANG_KEY = "mukafaa-lang";
const THEME_KEY = "mukafaa-theme";
const COPIED_MS = 1800;
const SAMPLE_YEARS = 4;
const SAMPLE = { basic: "8000", allowances: "2500" };
const HALF = 0.5;
const SITE = "https://anasabunahel.github.io/portfolio/";

const read = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string): void => {
  try { localStorage.setItem(key, value); } catch { /* storage blocked: the choice lasts for this visit */ }
};

function initialLang(): Lang {
  const asked = new URLSearchParams(location.search).get("lang") ?? read(LANG_KEY);
  if (asked === "ar" || asked === "en") return asked;
  return navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
}
function initialDark(): boolean {
  const saved = read(THEME_KEY);
  return saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
}
const positive = (s: string): number => Math.max(Number(s) || 0, 0);
const REASONS: Reason[] = ["ended", "resigned", "protected", "dismissed"];
const COUNTRIES: Country[] = ["sa", "ae"];

export default function App(): ReactElement {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [dark, setDark] = useState(initialDark);
  const [country, setCountry] = useState<Country>("sa");
  const [reason, setReason] = useState<Reason>("resigned");
  const [start, setStart] = useState(() => toIso(addYears(Math.floor(Date.now() / DAY) * DAY, -SAMPLE_YEARS) + DAY));
  const [end, setEnd] = useState(() => toIso(Math.floor(Date.now() / DAY) * DAY));
  const [basic, setBasic] = useState(SAMPLE.basic);
  const [allowances, setAllowances] = useState(SAMPLE.allowances);
  const [unpaid, setUnpaid] = useState("0");
  const [copyState, setCopyState] = useState<"idle" | "ok" | "failed">("idle");
  const t = T[lang];
  const rtl = lang === "ar";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.title = `${t.name} | ${t.title}`;
  }, [lang, rtl, t]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);

  const fmt = useMemo(() => {
    const locale = rtl ? "ar-u-nu-latn-ca-gregory" : "en-GB";
    const n = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
    const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
    const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return {
      num: (v: number) => n.format(v),
      short: (v: number) => compact.format(v),
      money: (v: number) => `${n.format(v)} ${t.currency[country]}`,
      years: (v: number) => String(Number(v.toFixed(2))),
      date: (v: number) => date.format(v),
    };
  }, [rtl, t, country]);

  const sa = country === "sa";
  const from = parseDate(start);
  const last = parseDate(end);
  const unpaidDays = sa ? 0 : Math.floor(positive(unpaid));
  const wage = positive(basic) + (sa ? positive(allowances) : 0);
  const why: Reason = sa ? reason : "ended";
  const datesOk = !Number.isNaN(from) && !Number.isNaN(last);
  const years = datesOk ? serviceYears(from, last, unpaidDays) : 0;

  let error = "";
  if (!datesOk) error = t.errDates;
  else if (last < from) error = t.errOrder;
  else if (wage === 0) error = t.errWage;

  const a = award(country, why, wage, years);
  const share = shareFor(country, why, years);
  const step = error ? null : nextStep(country, why, from, years, unpaidDays);

  const shareText = (): string => {
    if (share === 0) return t.shareNone;
    return share < HALF ? t.shareNames.third : t.shareNames.twoThirds;
  };
  const insight = (): string => {
    if (step !== null) {
      const later = award(country, why, wage, serviceYears(from, step, unpaidDays)).total;
      return t.wait(fmt.date(step), fmt.money(later), fmt.money(later - a.total));
    }
    if (!sa) return a.capped ? t.aeCapped : t.aeSame;
    const ifResigned = award("sa", "resigned", wage, years).total;
    return why === "ended" && ifResigned < a.total ? t.resignedInstead(fmt.money(ifResigned)) : "";
  };
  const tip = error ? "" : insight();

  const rows: [string, string][] = [
    [t.band1(fmt.years(Math.min(years, FIRST_BAND_YEARS)), sa), fmt.num(a.firstBand)],
    ...(years > FIRST_BAND_YEARS ? [[t.band2(fmt.years(years - FIRST_BAND_YEARS)), fmt.num(a.laterBand)] as [string, string]] : []),
    ...(share < 1 || a.capped ? [[t.gross, fmt.num(a.gross)] as [string, string]] : []),
    ...(share < 1 ? [[t.share, shareText()] as [string, string]] : []),
    ...(a.capped ? [[t.cap, fmt.num(a.total)] as [string, string]] : []),
  ];

  const copy = async (): Promise<void> => {
    const text = [`${t.name}: ${t.countries[country]}`, `${fmt.date(from)} – ${fmt.date(last)}`, ...rows.map(([k, v]) => `${k}: ${v}`), `${t.total}: ${fmt.money(a.total)}`].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("ok");
    } catch {
      setCopyState("failed");
    }
    setTimeout(() => setCopyState("idle"), COPIED_MS);
  };
  const copyLabel = { idle: t.copy, ok: t.copied, failed: t.copyFailed }[copyState];
  const pickLang = (): void => {
    const next = rtl ? "en" : "ar";
    setLang(next);
    write(LANG_KEY, next);
  };
  const pickTheme = (): void => {
    setDark(!dark);
    write(THEME_KEY, dark ? "light" : "dark");
  };

  return (
    <div className="page">
      <aside>
        <div className="bar">
          <strong className="brand"><img src="./favicon.svg" alt="" width={30} height={30} />{t.name}</strong>
          <button type="button" className="quiet" onClick={pickLang}>{t.other}</button>
          <button type="button" className="quiet icon" onClick={pickTheme} aria-label={t.theme} title={t.theme}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor" /></svg>
          </button>
        </div>

        <form onSubmit={(e) => e.preventDefault()}>
          <fieldset className="seg">
            <legend>{t.country}</legend>
            <div>
              {COUNTRIES.map((c) => (
                <label key={c}><input type="radio" name="country" checked={country === c} onChange={() => setCountry(c)} /><span>{t.countries[c]}</span></label>
              ))}
            </div>
          </fieldset>
          <div className="pair">
            <label className="field"><span>{t.start}</span><input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <label className="field"><span>{t.end}</span><input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
          <label className="field"><span>{t.basic}</span>
            <span className="with-unit"><input type="number" inputMode="decimal" min={0} value={basic} onChange={(e) => setBasic(e.target.value)} /><i>{t.currency[country]}</i></span>
          </label>
          {sa ? (
            <>
              <label className="field"><span>{t.allowances}</span>
                <span className="with-unit"><input type="number" inputMode="decimal" min={0} value={allowances} onChange={(e) => setAllowances(e.target.value)} /><i>{t.currency[country]}</i></span>
                <small>{t.allowancesHint}</small>
              </label>
              <fieldset className="reasons">
                <legend>{t.reason}</legend>
                {REASONS.map((r) => (
                  <label key={r}><input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
                    <span>{t.reasons[r]}{reason === r && t.reasonHints[r] && <small>{t.reasonHints[r]}</small>}</span>
                  </label>
                ))}
              </fieldset>
            </>
          ) : (
            <>
              <label className="field"><span>{t.unpaid}</span><input type="number" inputMode="numeric" min={0} value={unpaid} onChange={(e) => setUnpaid(e.target.value)} /></label>
              <p className="hint">{t.aeHint}</p>
            </>
          )}
        </form>
      </aside>

      <main>
        <h1>{t.title}</h1>
        {error ? <p className="error" role="alert">{error}</p> : (
          <>
            <div className="result">
              <p className="due">{t.due} <span>{t.after(fmt.years(years))}</span></p>
              <p className="amount"><b>{fmt.num(a.total)}</b> <span>{t.currency[country]}</span></p>
              {tip && <p className="tip">{tip}</p>}
            </div>

            <section>
              <div className="head">
                <div><h2>{t.chart}</h2><p>{t.chartHint}</p></div>
                {sa && reason === "resigned" && (
                  <ul className="legend"><li className="main">{t.legendMain}</li><li className="full">{t.legendFull}</li></ul>
                )}
              </div>
              <Chart country={country} reason={why} wage={wage} years={years} rtl={rtl} label={t.chart} xLabel={t.years} short={fmt.short}
                valueText={t.sliderValue(fmt.date(last), fmt.money(a.total))} onYears={(y) => setEnd(toIso(Math.max(lastDayFor(from, y, unpaidDays), from)))} />
            </section>

            <section>
              <h2>{t.how}</h2>
              <dl className="slip">
                {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                <div className="sum"><dt>{t.total}</dt><dd>{fmt.money(a.total)}</dd></div>
              </dl>
              <div className="actions">
                <button type="button" onClick={copy} aria-live="polite">{copyLabel}</button>
                <button type="button" onClick={() => window.print()}>{t.print}</button>
              </div>
            </section>
          </>
        )}
        <footer>
          <p>{t.law}: <a href={LAW[country].url} target="_blank" rel="noreferrer">{LAW[country].label[lang]}</a></p>
          <p>{t.note}</p>
          <p><a href={SITE}>{t.by}</a></p>
        </footer>
      </main>
    </div>
  );
}
