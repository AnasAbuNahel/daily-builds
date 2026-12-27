const DAY = 86400000;
export const today = (): number => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
export const weekday = (day: number): number => (((day + 4) % 7) + 7) % 7; // day 0, 1 January 1970, was a Thursday
/** The first day, today or later, that falls on the given weekday. */
export const coming = (from: number, wanted: number): number => from + ((wanted - weekday(from) + 7) % 7);
export const order = (start: number): number[] => Array.from({ length: 7 }, (_, i) => weekday(start + i));
export const toDate = (day: number): Date => new Date(day * DAY);
