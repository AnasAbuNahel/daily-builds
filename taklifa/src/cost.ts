/** Units by what they measure, with their size in the base unit (g, ml or piece). */
export const UNITS = { g: ["weight", 1], kg: ["weight", 1000], ml: ["volume", 1], l: ["volume", 1000], pc: ["count", 1] } as const;
export type Unit = keyof typeof UNITS;

/** How an ingredient is bought. `usable` is the percentage left after peeling, boning or draining. */
export interface Item { id: number; name: string; price: number; size: number; unit: Unit; usable: number }
export interface Line { item: number; amount: number; unit: Unit }
/** Amounts are for the whole recipe. `packaging` is per portion, and `price` is null while the suggested price is used. */
export interface Dish { id: number; name: string; portions: number; lines: Line[]; packaging: number; price: number | null }
/** All percentages. `target` is the most that food and packaging may take from the price before tax. */
export interface Rules { vat: number; fee: number; target: number; step: number }

/** Where one portion's price goes. Everything adds up to `price`; `left` is negative when it sells at a loss. */
export interface Split { price: number; food: number; packaging: number; tax: number; fee: number; left: number }
export interface Result { food: number; packaging: number; suggested: number; shop: Split; app: Split | null; share: number; lines: (number | null)[] }

export const unitsLike = (unit: Unit): Unit[] => (Object.keys(UNITS) as Unit[]).filter((u) => UNITS[u][0] === UNITS[unit][0]);

/** Cost of an amount of an ingredient, or null if it can't be worked out. */
export function lineCost(item: Item | undefined, amount: number, unit: Unit): number | null {
  if (!item || UNITS[item.unit][0] !== UNITS[unit][0]) return null;
  const bought = item.size * UNITS[item.unit][1] * (item.usable / 100);
  return bought > 0 ? (item.price * amount * UNITS[unit][1]) / bought : null;
}

/** Rounds a price up to the next step, forgiving the tiny errors of decimal arithmetic. */
export const roundUp = (n: number, step: number): number => Math.round(Math.max(0, Math.ceil(n / step - 1e-6)) * step * 1000) / 1000;

export function split(price: number, food: number, packaging: number, vat: number, fee: number): Split {
  const tax = price - price / (1 + vat / 100);
  const cut = (price * fee) / 100;
  return { price, food, packaging, tax, fee: cut, left: price - tax - cut - food - packaging };
}

export function costDish(dish: Dish, items: Item[], rules: Rules): Result {
  const lines = dish.lines.map((l) => lineCost(items.find((i) => i.id === l.item), l.amount, l.unit));
  const food = dish.portions > 0 ? lines.reduce<number>((n, c) => n + (c ?? 0), 0) / dish.portions : 0;
  const cost = food + dish.packaging;
  const withTax = 1 + rules.vat / 100;
  const suggested = rules.target > 0 ? roundUp((cost / (rules.target / 100)) * withTax, rules.step) : 0;
  const shop = split(dish.price ?? suggested, food, dish.packaging, rules.vat, 0);
  // On an app, ask for whatever leaves the same amount per portion after its fee.
  const kept = 1 / withTax - rules.fee / 100;
  const app = kept > 0 && rules.fee > 0 ? split(roundUp((shop.left + cost) / kept, rules.step), food, dish.packaging, rules.vat, rules.fee) : null;
  return { food, packaging: dish.packaging, suggested, shop, app, share: shop.price > 0 ? (cost / (shop.price - shop.tax)) * 100 : 0, lines };
}

/** What a price change on one ingredient does to the cost of a portion of each dish that uses it. */
export function impact(item: Item, percent: number, dishes: Dish[], items: Item[], rules: Rules): { dish: Dish; more: number }[] {
  const dearer = items.map((i) => (i.id === item.id ? { ...i, price: i.price * (1 + percent / 100) } : i));
  return dishes.filter((d) => d.lines.some((l) => l.item === item.id)).map((dish) => ({ dish, more: costDish(dish, dearer, rules).food - costDish(dish, items, rules).food }));
}
