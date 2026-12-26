# Mutabaqa · مطابقة

Shows which invoices were paid. Give it your bank statement and your invoice list, and it matches the deposits to the invoices, says why, and lists what is still unpaid.

تعرف بها أي الفواتير سُدّدت: أضف كشف البنك وقائمة الفواتير، فتطابق الأداة الإيداعات مع الفواتير، وتذكر سبب كل مطابقة، وتعرض ما لم يُسدَّد.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/mutabaqa/)**

![Mutabaqa in English](docs/en.webp)
![مطابقة بالعربية](docs/ar.webp)

## Features

- Paste from Excel or open a CSV file, in Arabic or English. It finds the date and amount columns, and you can change them
- Matches by invoice number, customer name, amount and date
- One deposit for several invoices, and several deposits for one invoice
- Points out bank fees, part payments and overpayments
- Clear matches are made for you. Anything uncertain waits for you to accept or refuse
- Link the rest by hand, then download the result for Excel
- Arabic and English, light and dark, phone and desktop
- The statement is read in the browser and is never sent anywhere

## How it works

[`src/read.ts`](src/read.ts) reads the lists: Arabic digits, three-decimal currencies, day-first and month-first dates, and older Windows Arabic files. [`src/match.ts`](src/match.ts) tries the strongest evidence first. An exact amount with the invoice number, or with a customer name that leaves no other choice, is matched. Everything weaker is only a suggestion.

Limits: 1,000 lines a list, one currency at a time, and up to six invoices or deposits in a combined match found by name. PDF and .xlsx files are not read: copy the rows, or save as CSV. A name written in Arabic on one side and English on the other is not recognised. Check the result before you rely on it in your accounts.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 15 tests. One of them checks on random lists that every line is used once and no money is lost.
