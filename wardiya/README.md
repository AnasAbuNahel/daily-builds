# Wardiya · وردية

Plans a week of shifts for a small team. Say who can work when and how many people each shift needs, and it fills the week, shares the hours, and tells you why any place is still open.

توزّع ورديات الأسبوع على فريق صغير: حدّد من يعمل ومتى، وكم موظفاً تحتاج كل وردية، فتملأ الأداة الجدول وتوازن الساعات، وتذكر سبب أي مكان يبقى شاغراً.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/wardiya/)**

![Wardiya in English](docs/en.webp)
![وردية بالعربية](docs/ar.webp)

## Features

- Respects days off, the shifts each person can work, their weekly limit, and the rest between two shifts
- Part-timers get a smaller share of the hours
- Change any day by hand. It stays fixed when you plan again, and a day that breaks a rule is marked with the reason
- For each open place, see who is free and what stops everyone else
- Shifts that pass midnight, and weeks that start on Saturday, Sunday or Monday
- Copy the week as a WhatsApp message, or print it on A4
- Arabic and English, light and dark, phone and desktop
- Names stay in the browser and are never sent anywhere

## How it works

[`src/plan.ts`](src/plan.ts) starts with the days you fixed, then tries 60,000 small changes: give someone a shift, swap two people, or free a day. It keeps changes that leave fewer open places, and then those that share the hours better. Early on it also accepts some worse ones, so it doesn't get stuck. The rules are never broken along the way.

Limits: 30 people, four shifts a day, one shift per person a day. Each week is planned alone, so the rest between Saturday night and the next Sunday morning is not checked. The plan is usually the best possible, but this is not guaranteed for big teams. It doesn't know the labour law of your country.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 12 tests. One compares 60 random small teams with an exhaustive search and checks that no plan leaves more places open than it has to.
