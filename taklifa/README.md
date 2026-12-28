# Taklifa · تكلفة

Works out what a dish really costs and what to charge for it, in the shop and on a delivery app. Made for small restaurants, cafés and home kitchens.

تحسب التكلفة الفعلية لكل طبق والسعر المناسب لبيعه، في المحل وعلى تطبيقات التوصيل. للمطاعم الصغيرة والمقاهي والمطابخ المنزلية.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/taklifa/)**

![Taklifa in English](docs/en.webp)
![تكلفة بالعربية](docs/ar.webp)

## Features

- Enter ingredients as you buy them (a 5 kg bag, a 1.5 litre bottle) and use any amount in a recipe
- Counts what is thrown away when peeling, boning or draining
- Suggests a price from the highest cost share you accept, or checks the price you already charge
- Shows where each price goes: ingredients, packaging, tax, app fee, and what is left
- Gives the app price that leaves you the same after the app's fee
- Shows which dishes get more expensive if an ingredient goes up 10%
- Ten currencies, including the three-decimal ones, and a table of the whole menu for Excel
- Arabic and English, light and dark, phone and desktop
- Prices stay in the browser and are never sent anywhere

## How it works

[`src/cost.ts`](src/cost.ts) holds all the arithmetic. The cost share is ingredients plus packaging, divided by the price before tax. Suggested prices are always rounded up, so they never go over your target.

Limits: 80 ingredients, 40 dishes and 25 ingredients in a dish. Weight and volume are not converted into each other, so buy and use an ingredient in the same kind of unit. The app fee is one percentage of the full price. Fixed fees, rent and wages are not included. A prepared sauce can't be used inside another dish yet.

## Extending it

| To add | Change |
|---|---|
| A unit, such as ounces | `UNITS` in `src/cost.ts` and its name in `src/i18n.ts` |
| A currency or a rounding step | `CURRENCIES` or `STEPS` in `src/App.tsx` |
| A fixed fee per order | `split` and `costDish` in `src/cost.ts`, then a field in `src/App.tsx` |
| A second delivery app | Call `split` once more in `costDish` and add a `PriceStrip` |
| Another language | Add it to `Lang` and `T` in `src/i18n.ts`, and to `src/sample.ts` |

The arithmetic doesn't depend on React, so it can move to a server or another app as it is.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 13 tests. One checks 300 combinations of dish, tax and fee to make sure the app price never leaves you with less than the shop price.
