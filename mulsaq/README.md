# Mulsaq · ملصق

A label maker for shops. List your products and print price and barcode labels, in Arabic and English, on A4 label sheets or a label printer.

أداة للمتاجر: أدخل منتجاتك واطبع ملصقات السعر والباركود بالعربية والإنجليزية، على ورق ملصقات A4 أو طابعة ملصقات.

**[Live demo](https://anasabunahel.github.io/portfolio/lab/mulsaq/)**

![Mulsaq in English](docs/en.webp)
![ملصق بالعربية](docs/ar.webp)

## Features

- EAN-13, EAN-8, UPC and Code 128 barcodes, chosen from the code you type
- Catches a mistyped retail number and offers the right last digit
- Creates numbers for products that have none, in the range kept for a shop's own use
- Seven label sizes: five for A4 sheets and two for label printers
- Start from any label, so a sheet that is partly used is not wasted
- Old price crossed out, an "includes VAT" line, and six Gulf currencies
- Paste products from Excel with the columns in any order
- The preview and the print are the same drawing, in real millimetres
- Arabic and English, light and dark, phone and desktop. The list stays in the browser

## How it works

[`src/barcode.ts`](src/barcode.ts) turns a code into bars with no library. [`src/sheet.ts`](src/sheet.ts) places the labels on the paper.

The printed pages were saved as PDF for all seven sizes and read back with a separate barcode reader (ZXing), and every barcode came out right. Try one label on your own printer and scanner before printing a full batch.

Limits: 200 products and 1,000 labels at a time. A number created here is for use inside one shop; selling through other shops needs numbers registered with GS1.

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

React, TypeScript and Vite, with 12 tests. One of them reads hundreds of random codes back from their bars.
