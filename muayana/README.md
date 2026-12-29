# Muayana · معاينة

Records a rental car's condition at pickup and return on a drawing of the car, then works out what to give back from the deposit or what the customer owes. Made for small car rental offices.

تسجّل حالة سيارة الإيجار عند التسليم والإرجاع على رسم للسيارة، ثم تحسب ما يعود للعميل من التأمين أو ما عليه دفعه. لمكاتب تأجير السيارات الصغيرة.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/muayana/)**

![Muayana in English](docs/en.webp)
![معاينة بالعربية](docs/ar.webp)

## Features

- Tap a scratch, dent, crack or missing part onto any of 19 parts of the car
- Keeps damage from before pickup apart from new damage, and never charges for the old
- Repair prices from your own list, or a different cost for a single mark
- Counts extra kilometres, missing fuel and late hours after a grace period
- Splits the result into what goes back from the deposit or what is still owed
- Points out readings that can't be right, such as an odometer that went down
- Prints a one-page report with the drawing and places to sign, or prepares a WhatsApp message
- The drawing works with the keyboard as well as by touch
- Arabic and English, light and dark, phone and desktop
- Everything stays in the browser, unless you send the message yourself

## How it works

[`src/handover.ts`](src/handover.ts) holds all the rules. A rental day is 24 hours from the pickup time. After the grace period, every started hour counts from the agreed time. Fuel is measured in eighths of a tank, and a fuller tank at return isn't paid back.

Limits: one handover at a time and up to 40 marks, on a drawing of a four-door car. There are no photos. Prices are taken as entered, so include tax in them. What you may charge depends on your contract and local rules, which the app doesn't check.

## Extending it

| To add | Change |
|---|---|
| A kind of damage | `KINDS` in `src/handover.ts`, its sign in `Glyph` in `src/Car.tsx`, its name in `src/i18n.ts` and its price in `src/work.ts` |
| Another body, such as a pickup truck | The outlines `MIDDLE` and `SIDE` in `src/Car.tsx` |
| Another charge, such as cleaning | `Charge` and `settle` in `src/handover.ts`, then its name in `src/i18n.ts` |
| A list of saved handovers | Store several `Work` objects from `src/work.ts` |
| Another language | Add it to `Lang` and `T` in `src/i18n.ts` |

The rules don't depend on React, so they can move to a server or another app as they are.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 19 tests.
