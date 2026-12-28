const pad = (n: number) => String(n).padStart(2, "0");
/** Local calendar date as YYYY-MM-DD. */
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y!, m! - 1, d!); };
export const addDays = (s: string, n: number) => { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); };
export const weekday = (s: string) => parseDate(s).getDay();
export const daysInMonth = (s: string) => { const d = parseDate(s); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
/** Monday of the week of `s`. */
export const weekStart = (s: string) => addDays(s, -((weekday(s) + 6) % 7));
