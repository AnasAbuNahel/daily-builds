# Mukafaa · مكافأة

An end-of-service award calculator for Saudi Arabia and the UAE. Enter your dates, salary and reason for leaving, then drag the marker to see how the award changes with another leaving date.

حاسبة مكافأة نهاية الخدمة في السعودية والإمارات: أدخل التواريخ والراتب وسبب انتهاء العمل، ثم اسحب المؤشر لترى كيف يتغير المبلغ مع تاريخ آخر.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/mukafaa/)**

![Mukafaa in English](docs/en.webp)
![مكافأة بالعربية](docs/ar.webp)

## Features

- Shows the date on which a resignation starts to earn a bigger share, and how much more it is worth
- Compares resigning with the contract ending, on one chart
- Line-by-line breakdown to copy or print
- Arabic (right to left, including the chart's time axis) and English, light and dark, phone and desktop
- The chart works with mouse, touch and keyboard
- Nothing you type leaves the browser

## Rules it applies

| | Saudi Arabia | UAE |
|---|---|---|
| Source | Labor Law, Articles 84, 85, 87 ([ministry summary](https://hrsd.gov.sa/en/knowledge-centre/articles/317)) | Federal Decree-Law 33 of 2021, Article 51 ([text](https://www.mohre.gov.ae/assets/download/3bde4984/Federal%20Decree-Law%20No.%2033%20of%202021%20Regarding%20the%20Regulation%20of%20Employment%20Relationship%20and%20its%20amendments_638990571068264034.pdf.aspx)) |
| Wage | Basic plus fixed allowances | Basic only |
| First five years | Half a month per year | 21 days per year |
| Later years | One month per year | 30 days per year |
| Resignation | None under 2 years, 1/3 up to 5, 2/3 under 10, then full | No difference |
| Limits | None | From one year of service; at most two years' wage |

Assumptions: the last day worked counts as service; part-years are counted by days; a UAE day's wage is the monthly basic salary divided by 30, and the cap is 24 months of basic salary. The UAE rules are those for full-time foreign workers. Dismissal for misconduct and leaving during probation are not covered.

This is an estimate for guidance, not legal advice.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite. The rules are in [`src/gratuity.ts`](src/gratuity.ts), covered by 12 tests.
