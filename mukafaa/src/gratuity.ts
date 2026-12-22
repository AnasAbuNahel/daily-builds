/**
 * End-of-service award rules.
 *
 * Saudi Arabia, Labor Law:
 *   Art. 84  half a month's wage for each of the first five years, one month for each later year,
 *            on the last wage, with part-years in proportion.
 *   Art. 85  on resignation: nothing under 2 years, 1/3 from 2 to 5, 2/3 above 5 and under 10, full from 10.
 *   Art. 87  full award despite leaving: force majeure; a woman within 6 months of marriage or 3 of childbirth.
 *   Art. 80  no award on dismissal for one of the serious causes the article lists.
 *
 * UAE, Federal Decree-Law 33 of 2021, Art. 51 (full-time foreign workers):
 *   21 days' basic wage for each of the first five years, 30 days for each later year, in proportion
 *   for part-years once one year is complete; unpaid absence excluded; capped at two years' wage.
 */
export type Country = "sa" | "ae";
export type Reason = "ended" | "resigned" | "protected" | "dismissed";

export const DAY = 86_400_000;
export const FIRST_BAND_YEARS = 5;
const RATE = { sa: 0.5, ae: 21 / 30 } as const; // months of wage per year in the first band
const AE_MIN_YEARS = 1;
const AE_CAP_MONTHS = 24;
const RESIGN = { third: 2, twoThirds: 5, full: 10 } as const;
const THIRD = 1 / 3;

/** Midnight UTC of an ISO date; NaN if it is not a real date. */
export function parseDate(iso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) || toIso(t) !== iso ? NaN : t;
}
export function toIso(t: number): string {
  return new Date(t).toISOString().slice(0, "yyyy-mm-dd".length);
}
export function addYears(t: number, years: number): number {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear() + years, d.getUTCMonth(), d.getUTCDate());
}

/** Years of service, counting the last day worked. 1 Jan 2020 to 31 Dec 2024 is exactly 5. */
export function serviceYears(start: number, lastDay: number, unpaidDays = 0): number {
  const end = lastDay + DAY - unpaidDays * DAY;
  if (!(end > start)) return 0;
  let whole = new Date(end).getUTCFullYear() - new Date(start).getUTCFullYear();
  if (addYears(start, whole) > end) whole -= 1;
  const from = addYears(start, whole);
  return whole + (end - from) / (addYears(start, whole + 1) - from);
}

/** The last day worked that gives (about) this many years; the inverse of serviceYears. */
export function lastDayFor(start: number, years: number, unpaidDays = 0): number {
  const whole = Math.floor(years);
  const from = addYears(start, whole);
  const days = Math.round(((years - whole) * (addYears(start, whole + 1) - from)) / DAY);
  return from + (days - 1 + unpaidDays) * DAY;
}

export function shareFor(country: Country, reason: Reason, years: number): number {
  if (country === "ae") return years >= AE_MIN_YEARS ? 1 : 0;
  if (reason === "dismissed") return 0;
  if (reason !== "resigned" || years >= RESIGN.full) return 1;
  if (years > RESIGN.twoThirds) return 1 - THIRD;
  return years >= RESIGN.third ? THIRD : 0;
}

export interface Award {
  firstBand: number;
  laterBand: number;
  gross: number; // both bands, before the share and the cap
  share: number;
  capped: boolean;
  total: number;
}

const CENTS = 100;
const money = (n: number): number => Math.round((n + Number.EPSILON) * CENTS) / CENTS;

export function award(country: Country, reason: Reason, monthlyWage: number, years: number): Award {
  const firstBand = Math.min(years, FIRST_BAND_YEARS) * RATE[country] * monthlyWage;
  const laterBand = Math.max(years - FIRST_BAND_YEARS, 0) * monthlyWage;
  const gross = firstBand + laterBand;
  const share = shareFor(country, reason, years);
  const cap = country === "ae" ? AE_CAP_MONTHS * monthlyWage : Infinity;
  return {
    firstBand: money(firstBand),
    laterBand: money(laterBand),
    gross: money(gross),
    share,
    capped: gross > cap,
    total: money(Math.min(gross * share, cap)),
  };
}

/** The first last-working-day on which the entitlement steps up to a bigger share, if one is ahead. */
export function nextStep(country: Country, reason: Reason, start: number, years: number, unpaidDays = 0): number | null {
  if (country === "ae") {
    return years < AE_MIN_YEARS ? addYears(start, AE_MIN_YEARS) + (unpaidDays - 1) * DAY : null;
  }
  if (reason !== "resigned" || years >= RESIGN.full) return null;
  if (years > RESIGN.twoThirds) return addYears(start, RESIGN.full) - DAY;
  if (years >= RESIGN.third) return addYears(start, RESIGN.twoThirds); // must exceed five years: one day more
  return addYears(start, RESIGN.third) - DAY;
}

/** Service lengths where the curve jumps, for drawing it. */
export function jumps(country: Country, reason: Reason): number[] {
  if (country === "ae") return [AE_MIN_YEARS];
  return reason === "resigned" ? [RESIGN.third, RESIGN.twoThirds, RESIGN.full] : [];
}
