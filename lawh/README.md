# Lawh · لوح

A cutting planner for plywood and MDF sheets. List the pieces a job needs; it lays them out on as few sheets as it can find, then walks you through the sawing one cut at a time.

خطة قصّ لألواح الخشب والـ MDF: أدخل القطع المطلوبة، فترتّبها على أقل عدد ألواح تجده، ثم ترشدك في النشر قصّةً بعد قصّة.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/lawh/)**

![Lawh in English](docs/en.webp)
![لوح بالعربية](docs/ar.webp)

## Features

- Every cut runs edge to edge, so the plan can really be made on a panel saw
- Step-by-step guide: what to set the fence to, how long the cut is, and which piece it finishes
- Counts the blade width and the trimmed edges, and keeps grain direction where you ask for it
- Says how much wood is used, what the sheets cost and which offcut is worth keeping
- Paste a list from Excel; millimetres or centimetres
- Prints one page per sheet with its drawing and cut list
- Arabic and English, light and dark, phone and desktop. The list stays in the browser

## How the plan is made

[`src/cut.ts`](src/cut.ts) places the pieces one by one, splitting the remaining panel in two each time. It tries 75 combinations of order, fit and split, then up to 300 small random variations of the order (always the same ones), and keeps the plan with the fewest sheets, then the largest offcut, then the fewest cuts.

This is a search, not a proof: a better plan can exist. When the number of sheets equals the least that the wood area allows, the page says that no plan can use fewer.

Limits: rectangular pieces, one sheet size per plan, up to 400 pieces.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 11 tests. One of them saws 40 random plans on paper and checks that every cut is possible and every piece comes out at its exact size.
