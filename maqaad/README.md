# Maqaad · مقاعد

A seating planner for weddings, dinners and company events. Add the guest list, and it seats everyone in one click: families stay together, groups sit side by side, and people you want apart never share a table.

مخطّط لتوزيع الضيوف على الطاولات في الأعراس والمناسبات. أضف القائمة فيُجلس الجميع بضغطة واحدة: تبقى كل عائلة معاً، ويتجاور أهل المجموعة الواحدة، ولا يجتمع على طاولة من طلبت الإبعاد بينهم.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/maqaad/)**

![Maqaad in English](docs/en.webp)
![مقاعد بالعربية](docs/ar.webp)

## Features

- The hall seen from above, with every chair coloured by group
- Seat only the guests who are waiting, or rearrange everyone, then undo it if you liked the old plan better
- Move people by hand: choose a party, and the tables that can take it light up. The others say why they can't
- Guests of honour go to the tables closest to the stage
- Says how many chairs are missing and how many tables would cover them
- Paste the list from Excel, Arabic digits included
- Prints an alphabetical list for the door and a list for each table
- Arabic and English, light and dark, phone and desktop. The list stays in the browser

## How the seating works

[`src/seat.ts`](src/seat.ts) places the largest parties first, each at the table where it costs least. It then tries 14,000 small moves and swaps, keeping those that bring groups together, fill fewer tables or move guests of honour forward. The same list always gives the same plan.

It is a search, so a slightly better plan can exist. Three rules are never broken: a party is not split, a table is not overfilled, and parties kept apart do not meet.

Limits: 300 parties of up to 16 people, 60 round tables of 2 to 16 chairs.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 10 tests. One of them seats 40 random guest lists and checks the three rules on each.
