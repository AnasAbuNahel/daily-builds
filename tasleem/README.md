# Tasleem · تسليم

Enter the tasks of a fit-out project and see when it will be handed over, and which tasks hold it up. Made for contractors, fit-out companies and decor offices.

أدخل أعمال مشروع التشطيب، واعرف موعد التسليم وأي عمل يؤخّره. للمقاولين وشركات التشطيب ومكاتب الديكور.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/tasleem/)**

![Tasleem in English](docs/en.webp)
![تسليم بالعربية](docs/ar.webp)

## Features

- Gives the handover date, and how many working days it is before or after the agreed one
- Marks the tasks that hold up the handover in orange, and says how long each of the others can slip
- Shows what a delay really costs: some move the handover, some don't
- Counts drying and delivery time in calendar days, and work in working days
- Lets you choose the weekly days off, and add other days off such as Eid
- Never lets tasks wait for each other in a circle
- Gives each crew its own dates, ready to send by WhatsApp
- Prints the programme
- Arabic and English, light and dark, phone and desktop
- Everything stays in the browser, unless you send a message yourself

## How it works

[`src/schedule.ts`](src/schedule.ts) holds all the rules. It goes through the tasks forwards to find the earliest each can start, then backwards from the handover to find the latest each can end. The working days between the two are how far a task can slip. A task with none holds up the handover.

The tests check this on 200 made-up projects with different weekends: a task that runs over by exactly what it can slip never moves the handover, and one day more always does.

Limits: up to 60 tasks. It doesn't check whether a crew is booked for two tasks on the same day, and it doesn't handle costs or half days. The example is an invented project.

## Extending it

| To add | Change |
|---|---|
| A warning when a crew has two tasks at once | `crewsOf` in `src/work.ts` has each crew's tasks in order |
| Tasks that start together, or a fixed start date | `Task` and `plan` in `src/schedule.ts` |
| Progress for each task | `Task` in `src/schedule.ts`, a box in `panel` in `src/App.tsx`, and a strip in `src/Chart.tsx` |
| Ready-made projects, such as a villa or a restaurant | Another list like `sample` in `src/work.ts` |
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

React, TypeScript and Vite, with 15 tests.
