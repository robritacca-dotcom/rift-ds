import { cad, cadRound, fromCents } from "./money";
import styles from "./family.module.css";

/**
 * A dollar amount that can fall either side of zero (a balance, a transaction,
 * a change, a gain), in the colour of its side: money in or owned in the
 * positive colour, money out or owed in the negative one, and nothing at all in
 * neither. The minus sign stays, so the colour is never the only signal. An
 * amount that is only ever a size (a payment, a price, a limit) is plain text
 * and does not use this.
 */
export function Amount({ cents, round = false }: { cents: number; /** Whole dollars, for a column of totals. */ round?: boolean }) {
  const side = cents > 0 ? styles.amountUp : cents < 0 ? styles.amountDown : undefined;
  return <span className={side}>{round ? cadRound(cents) : cad(fromCents(cents))}</span>;
}
