# Shahna · شحنة

Enter your cartons and see which container they need and how to load them, wall by wall. Made for importers, exporters and freight offices.

أدخل مقاسات الكراتين وأوزانها، واعرف أي حاوية تكفيها وكيف ترصّها جداراً بعد جدار. للمستوردين والمصدّرين ومكاتب الشحن.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/shahna/)**

![Shahna in English](docs/en.webp)
![شحنة بالعربية](docs/ar.webp)

## Features

- Compares 20 ft, 40 ft and 40 ft high cube containers, and your own vehicle, at the same time
- Draws the loaded container, and plays the loading step by step
- Shows each wall as the loader sees it from the doors, with what goes in it and how many
- Follows the rules you set: keep upright, nothing on top
- Never puts a heavier carton on a lighter one, or leaves one hanging over an edge
- Stops at the weight limit, and checks that cartons pass through the doors
- Arranges the walls to bring the weight near the middle, and warns when it can't
- Prints a loading sheet for the warehouse, or prepares a WhatsApp message
- Arabic and English, light and dark, phone and desktop
- Everything stays in the browser, unless you send the message yourself

## How it works

[`src/pack.ts`](src/pack.ts) holds all the rules. It builds the load as walls from the front to the doors. Each wall starts with one kind of carton, then the space above, beside and in front of it is filled with whatever fits best. The planner tries this 80 times per container with slightly different choices and keeps the fullest load. The same cartons always give the same plan. It runs in a [worker](src/worker.ts), so typing never waits.

The weight counts as centred when its centre is within 5% of the container's length from the middle, the tolerance commonly given for sea freight.

Limits: up to 20 kinds of carton and 12 containers of one size. The plan is a good one, not proven to be the best possible. It doesn't cover pallets, round goods, dangerous goods, or how to brace and tie the load. Container sizes are typical ones, so check yours.

## Extending it

| To add | Change |
|---|---|
| Another container, such as a 45 ft | `SIZES` and `TYPICAL` in `src/work.ts`, and its name in `src/i18n.ts` |
| Another rule for a carton | `Carton` and `blockIn` in `src/pack.ts`, then a box to tick in `src/App.tsx` |
| Pallets | Enter a loaded pallet as one carton, or build them in `src/pack.ts` before `plan` |
| Import from Excel | Turn the rows into `Carton` objects and pass them to `act` in `src/App.tsx` |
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
