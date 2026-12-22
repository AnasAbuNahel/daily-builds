import { describe, expect, it } from "vitest";
import { award, lastDayFor, nextStep, parseDate, serviceYears, shareFor, toIso } from "./gratuity";

const d = parseDate;
const THIRD = 1 / 3;

describe("service length", () => {
  it("counts the last day worked", () => {
    expect(serviceYears(d("2020-01-01"), d("2024-12-31"))).toBe(5);
    expect(serviceYears(d("2020-01-01"), d("2020-01-01"))).toBeCloseTo(1 / 366, 10);
  });
  it("prorates part-years and handles 29 February", () => {
    expect(serviceYears(d("2021-01-01"), d("2022-07-02"))).toBeCloseTo(1 + 183 / 365, 10);
    expect(serviceYears(d("2020-02-29"), d("2021-02-28"))).toBe(1);
  });
  it("subtracts unpaid days and is zero for reversed dates", () => {
    expect(serviceYears(d("2020-01-01"), d("2025-01-30"), 30)).toBe(5);
    expect(serviceYears(d("2024-01-01"), d("2023-01-01"))).toBe(0);
  });
  it("lastDayFor is the inverse", () => {
    const start = d("2019-03-15");
    for (const y of [1, 2, 5, 7.5, 10]) expect(serviceYears(start, lastDayFor(start, y, 12), 12)).toBeCloseTo(y, 2);
  });
  it("rejects dates that do not exist", () => {
    expect(d("2023-02-30")).toBeNaN();
    expect(d("")).toBeNaN();
  });
});

describe("Saudi Arabia", () => {
  it("pays half a month for five years, then a month (Art. 84)", () => {
    expect(award("sa", "ended", 10_000, 5).total).toBe(25_000);
    expect(award("sa", "ended", 10_000, 8).total).toBe(55_000);
    expect(award("sa", "ended", 10_000, 0.5).total).toBe(2_500);
  });
  it("reduces the award on resignation, with exact boundaries (Art. 85)", () => {
    const s = (y: number) => shareFor("sa", "resigned", y);
    expect([s(1.99), s(2), s(5), s(5.01), s(9.99), s(10)]).toEqual([0, THIRD, THIRD, 1 - THIRD, 1 - THIRD, 1]);
    expect(award("sa", "resigned", 9_000, 4).total).toBe(6_000);
    expect(award("sa", "resigned", 9_000, 8).total).toBe(33_000);
  });
  it("pays in full for protected cases and nothing on dismissal for cause", () => {
    expect(award("sa", "protected", 10_000, 1).total).toBe(5_000);
    expect(award("sa", "dismissed", 10_000, 12).total).toBe(0);
  });
});

describe("UAE", () => {
  it("pays 21 days for five years, then 30, from one full year", () => {
    expect(award("ae", "ended", 10_000, 0.99).total).toBe(0);
    expect(award("ae", "ended", 10_000, 1).total).toBe(7_000);
    expect(award("ae", "ended", 10_000, 7).total).toBe(55_000);
  });
  it("is the same on resignation and capped at two years' wage", () => {
    expect(award("ae", "resigned", 10_000, 4)).toEqual(award("ae", "ended", 10_000, 4));
    const long = award("ae", "ended", 10_000, 30);
    expect([long.capped, long.total]).toEqual([true, 240_000]);
  });
});

describe("next step up", () => {
  const start = d("2020-01-01");
  const next = (last: string) => {
    const t = nextStep("sa", "resigned", start, serviceYears(start, d(last)));
    return t === null ? null : toIso(t);
  };
  it("finds the first day of each bigger share", () => {
    expect(next("2021-06-01")).toBe("2021-12-31");
    expect(next("2023-06-01")).toBe("2025-01-01");
    expect(next("2026-06-01")).toBe("2029-12-31");
    expect(next("2030-06-01")).toBeNull();
  });
  it("really is the first day: the share is still lower the day before", () => {
    for (const last of ["2021-06-01", "2023-06-01", "2026-06-01"]) {
      const day = nextStep("sa", "resigned", start, serviceYears(start, d(last)))!;
      const share = (t: number) => shareFor("sa", "resigned", serviceYears(start, t));
      expect(share(day)).toBeGreaterThan(share(day - 86_400_000));
    }
  });
});
