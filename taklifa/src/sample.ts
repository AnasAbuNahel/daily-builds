import type { Dish, Item, Unit } from "./cost";
import type { Lang } from "./i18n";

type Names = [en: string, ar: string];
const ITEMS: [Names, number, number, Unit, number][] = [
  [["Chicken, whole", "دجاج كامل"], 18, 1.2, "kg", 85], [["Basmati rice", "أرز بسمتي"], 42, 5, "kg", 100], [["Onion", "بصل"], 4, 1, "kg", 88], [["Tomato", "طماطم"], 6, 1, "kg", 92],
  [["Red lentils", "عدس أحمر"], 9, 1, "kg", 100], [["Cooking oil", "زيت طبخ"], 24, 1.5, "l", 100], [["Spice mix", "خلطة بهارات"], 15, 250, "g", 100], [["Kunafa dough", "عجينة كنافة"], 8, 500, "g", 100],
  [["Fresh cheese", "جبن طازج"], 34, 1, "kg", 95], [["Sugar", "سكر"], 5, 1, "kg", 100], [["Milk", "حليب"], 11, 2, "l", 100], [["Tea", "شاي"], 16, 400, "g", 100],
];
const DISHES: [Names, number, [item: number, amount: number, unit: Unit][], number, number | null][] = [
  [["Chicken kabsa", "كبسة دجاج"], 4, [[1, 1.2, "kg"], [2, 600, "g"], [3, 300, "g"], [4, 250, "g"], [6, 80, "ml"], [7, 25, "g"]], 1.5, null],
  [["Lentil soup", "شوربة عدس"], 6, [[5, 400, "g"], [3, 200, "g"], [4, 150, "g"], [6, 40, "ml"], [7, 10, "g"]], 0.9, 9],
  [["Cheese kunafa", "كنافة بالجبن"], 8, [[8, 500, "g"], [9, 700, "g"], [10, 350, "g"], [6, 120, "ml"]], 1.2, 16],
  [["Karak tea", "شاي كرك"], 5, [[11, 750, "ml"], [12, 20, "g"], [10, 60, "g"], [7, 4, "g"]], 0.6, 4],
];

/** Made-up prices for a made-up kitchen. */
export const sample = (lang: Lang): { items: Item[]; dishes: Dish[] } => {
  const pick = (n: Names): string => n[lang === "en" ? 0 : 1];
  return {
    items: ITEMS.map(([name, price, size, unit, usable], i) => ({ id: i + 1, name: pick(name), price, size, unit, usable })),
    dishes: DISHES.map(([name, portions, lines, packaging, price], i) => ({ id: i + 1, name: pick(name), portions, packaging, price, lines: lines.map(([item, amount, unit]) => ({ item, amount, unit })) })),
  };
};
