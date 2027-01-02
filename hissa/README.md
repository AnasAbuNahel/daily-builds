# Hissa · حصة

Split a building's shared costs between its flats, and see who has paid. Made for building managers, owners' committees and property offices.

قسّم مصاريف العمارة المشتركة على الشقق، واعرف من دفع. لمدراء العمارات ولجان الملاك ومكاتب إدارة العقارات.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/hissa/)**

![Hissa in English](docs/en.webp)
![حصة بالعربية](docs/ar.webp)

## Features

- Shows the building with a window for each flat, which lights up as the flat pays
- Splits each cost its own way: equally, by area, by people or by floor
- Lets empty flats pay or not, for each cost
- Explains every line of a bill, such as "5 of 49 people"
- Takes part payments, and carries what is left, or what was paid too much, to the next month
- Prepares each flat's bill as a WhatsApp message
- Prints the month's statement for the whole building
- Ten currencies, with two or three decimals
- Arabic and English, light and dark, phone and desktop
- Everything stays in the browser, unless you send a message yourself

## How it works

[`src/shares.ts`](src/shares.ts) holds all the rules. Money is kept in whole fils or halalas. Each cost is split by weight and rounded down, and the units left over go to the flats that were rounded down the most, so the bills always add up to what the building spent.

The tests check this on 2,000 made-up splits and 200 made-up buildings with mixed rules.

Limits: up to 80 flats and 20 costs. It keeps one month at a time, with no archive of earlier months. Changing the currency keeps the numbers and doesn't convert them. The example is an invented building.

## Extending it

| To add | Change |
|---|---|
| Another way to split, such as by parking spaces | `Rule` and `weight` in `src/shares.ts`, and its texts in `src/i18n.ts` |
| An archive of earlier months | `Work` in `src/work.ts`, filled when `nextMonth` runs in `src/App.tsx` |
| A reserve fund or a late fee | Lines added to each bill in `share` in `src/shares.ts` |
| Another currency | `CURRENCIES` in `src/i18n.ts` |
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

React, TypeScript and Vite, with 13 tests.
