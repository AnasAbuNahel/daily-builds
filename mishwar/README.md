# Mishwar · مشوار

Paste your customers' locations and get a delivery round for each driver, in order, with an arrival time for every stop. Made for shops, home businesses and maintenance teams.

الصق مواقع زبائنك، واحصل على جولة مرتّبة لكل سائق مع وقت الوصول إلى كل محطة. للمحلات والمشاريع المنزلية وفرق الصيانة.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/mishwar/)**

![Mishwar in English](docs/en.webp)
![مشوار بالعربية](docs/ar.webp)

## Features

- Shares the stops between up to 5 drivers, so that everyone finishes early
- Respects the hours a customer asked for, and says who will be reached late and by how much
- Reads names, map links, coordinates and hours, pasted from a list or a chat
- Says which lines it couldn't read, and why
- Places a stop with a tap on the map
- Draws the rounds like a metro map, with one colour for each driver
- Opens a round in Google Maps, or prepares a WhatsApp message for the driver
- Arabic and English, light and dark, phone and desktop
- No account and no map key. Everything stays in the browser until you open a map or send a message

## How it works

[`src/route.ts`](src/route.ts) holds all the rules. It puts the furthest stops in first, each where it costs least, then takes a few stops out and puts them back 1,200 times, keeping every improvement. Being on time counts most, then finishing early, then driving little. The same stops always give the same plan. It runs in a [worker](src/worker.ts), so typing never waits.

Distances are straight lines plus 35%, as roads are never straight. Times come from your average speed, without traffic, so set a speed that fits your city and hour.

Limits: up to 40 stops in a round. The plan is a good one, not proven to be the best possible. Short map links have to be opened first, because only the long link holds the location. The lines on the map show the order, not the streets.

The example is an invented evening in Riyadh. Its points are rough places in each district, not addresses.

## Extending it

| To add | Change |
|---|---|
| Real driving times | `km` and `time` in `plan`, in `src/route.ts`, filled from a routing service |
| A load limit for each driver | `Stop`, `Terms` and `score` in `src/route.ts` |
| Another kind of map link | `SHAPES` in `src/paste.ts` |
| More drivers | `MAX_DRIVERS` in `src/route.ts`, and a colour for each in `src/index.css` |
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

React, TypeScript and Vite, with 25 tests.
