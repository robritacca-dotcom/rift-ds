/**
 * The Shop's clock, apart from its server so the page can read a time on it without the server's code.
 */
import { LEDGER_TODAY } from "@/data/order-ledger";

/** The Shop's clock: always the ledger's own day, at the hour it really is, so a change is dated as the records are and the log still runs in the order things were done. */
export const shopNow = (real = Date.now()) => Date.parse(`${LEDGER_TODAY}T${new Date(real).toISOString().slice(11)}`);
/** A time on the Shop's clock as the visitor's own: the same hour today, or yesterday's where that would be ahead of now. */
export function realTime(at: string | number, real = Date.now()): number {
  const today = Date.parse(`${new Date(real).toISOString().slice(0, 10)}T${new Date(at).toISOString().slice(11)}`);
  return today > real + 60_000 ? today - 86_400_000 : today;
}

