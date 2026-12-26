import { formatMoney } from "rift-ds/format";

/** A decimal string as Canadian dollars: "$1,234.50". */
export const cad = (amount: string) => formatMoney(amount, { currency: "CAD", locale: "en-CA" });
export const toCents = (amount: string) => Math.round(Number(amount) * 100);
export const fromCents = (cents: number) => (cents / 100).toFixed(2);
/** Whole dollars, for a headline figure. */
export const cadRound = (cents: number) => cad(String(Math.round(cents / 100))).replace(/\.00$/, "");
/** A headline figure short enough for a card: "$962.9K", "$1.39M". */
export const cadShort = (cents: number) => {
  const dollars = cents / 100;
  if (Math.abs(dollars) >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(2)}M`;
  if (Math.abs(dollars) >= 100_000) return `$${(dollars / 1000).toFixed(1)}K`;
  return cadRound(cents);
};
export const sum = (amounts: readonly number[]) => amounts.reduce((total, amount) => total + amount, 0);
export const longDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { month: "long", day: "numeric", timeZone: "UTC" });
export const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
export const fullDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
