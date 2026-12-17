/**
 * A billing document's totals (an invoice, an estimate, an order): each
 * line's amount, the subtotal, a discount, the tax at each rate, the total,
 * what has been paid and the balance, all as decimal strings worked on
 * integers, so a page, a server route and an assistant's card arrive at the
 * same cents. Server-safe, like the rest of rift-ds/format.
 *
 * The rules, in order:
 * - A line's amount is its quantity times its rate, rounded once to the
 *   document's fraction digits.
 * - A discount comes off the subtotal before tax: a percent of it, or a fixed
 *   amount, never more than the subtotal. A fixed discount is shared across
 *   the tax rates in proportion to each rate's lines, the last rate taking
 *   the remainder, so the shares add up to the discount exactly.
 * - Tax is worked per rate, on that rate's lines less their share of the
 *   discount, rounded once per rate (not per line), as most tax rules ask.
 * - The total is the subtotal less the discount plus the tax; the balance is
 *   the total less what has been paid.
 */

import {
  addDecimal,
  compareDecimal,
  currencyFractionDigits,
  fromMinorUnits,
  multiplyDecimal,
  subtractDecimal,
  sumDecimal,
  toMinorUnits,
  type DecimalRounding,
  type DecimalString,
} from './money';

/** One line of a document: how many, at what rate, taxed at what percent. */
export type DocumentLine = {
  /** How many: hours, units, a fixed fee's `"1"`. */
  quantity: DecimalString;
  /** The price of one. */
  rate: DecimalString;
  /** The tax on this line as a percent (`"13"` for 13%). Leave it out, or `"0"`, for an untaxed line. */
  taxRate?: DecimalString;
};

/** A discount off the subtotal, before tax: a percent of it or a fixed amount. */
export type DocumentDiscount = { percent: DecimalString } | { amount: DecimalString };

/** What {@link documentTotals} works from. */
export type DocumentTotalsInput = {
  lines: readonly DocumentLine[];
  discount?: DocumentDiscount;
  /** What has been paid against the document so far. Defaults to `"0"`. */
  paid?: DecimalString;
  /** The document's currency, which sets the digits every amount keeps (2 for USD, 0 for JPY). */
  currency?: string;
  /** The digits every amount keeps, when no `currency` is given. Defaults to 2. */
  fractionDigits?: number;
  /** How an amount with more digits is rounded. Defaults to `half-even`. */
  rounding?: DecimalRounding;
};

/** The tax at one rate: the base it was worked on and the amount. */
export type DocumentTax = { rate: DecimalString; base: DecimalString; amount: DecimalString };

/** A document's worked totals. Every amount is at the document's fraction digits. */
export type DocumentTotals = {
  /** Each line's amount, in the order given. */
  lineAmounts: DecimalString[];
  subtotal: DecimalString;
  discount: DecimalString;
  /** The tax at each rate that has a taxed line, in the order the rates first appear. */
  taxes: DocumentTax[];
  tax: DecimalString;
  total: DecimalString;
  paid: DecimalString;
  /** The total less what has been paid; negative when overpaid. */
  balance: DecimalString;
};

const isZero = (value: DecimalString) => compareDecimal(value, '0') === 0;

/** Works a billing document's totals from its lines, discount and payments. */
export function documentTotals(input: DocumentTotalsInput): DocumentTotals {
  const digits = input.currency ? currencyFractionDigits(input.currency) : (input.fractionDigits ?? 2);
  const rounding = input.rounding ?? 'half-even';
  const unit = { fractionDigits: digits };
  const round = (value: DecimalString) => fromMinorUnits(toMinorUnits(value, unit), unit);
  const fixed = (value: DecimalString) => multiplyDecimal(value, '1', { fractionDigits: digits, rounding });

  const lineAmounts = input.lines.map((line) =>
    multiplyDecimal(line.quantity, line.rate, { fractionDigits: digits, rounding }),
  );
  const subtotal = fixed(sumDecimal(lineAmounts));

  // The discount, never more than the subtotal and never below zero.
  let discount = fixed('0');
  if (input.discount) {
    const raw =
      'percent' in input.discount
        ? multiplyDecimal(subtotal, multiplyDecimal(input.discount.percent, '0.01', { fractionDigits: 12 }), {
            fractionDigits: digits,
            rounding,
          })
        : fixed(input.discount.amount);
    discount = compareDecimal(raw, '0') < 0 ? fixed('0') : compareDecimal(raw, subtotal) > 0 ? subtotal : raw;
  }

  // Lines grouped by tax rate, in the order the rates first appear.
  const groups = new Map<string, { rate: DecimalString; amount: DecimalString }>();
  input.lines.forEach((line, index) => {
    const rate = line.taxRate && !isZero(line.taxRate) ? line.taxRate : '0';
    const key = fixedKey(rate);
    const group = groups.get(key);
    if (group) group.amount = addDecimal(group.amount, lineAmounts[index]);
    else groups.set(key, { rate, amount: lineAmounts[index] });
  });

  // Each rate's share of the discount, in minor units, the last taking the remainder.
  const subtotalMinor = toMinorUnits(subtotal, unit);
  const discountMinor = toMinorUnits(discount, unit);
  const entries = [...groups.values()];
  let shared = BigInt(0);
  const taxes: DocumentTax[] = [];
  entries.forEach((group, index) => {
    const groupMinor = toMinorUnits(group.amount, unit);
    const share =
      index === entries.length - 1
        ? discountMinor - shared
        : subtotalMinor === BigInt(0)
          ? BigInt(0)
          : divideRounded(discountMinor * groupMinor, subtotalMinor);
    shared += share;
    if (isZero(group.rate)) return;
    const base = fromMinorUnits(groupMinor - share, unit);
    const amount = multiplyDecimal(base, multiplyDecimal(group.rate, '0.01', { fractionDigits: 12 }), {
      fractionDigits: digits,
      rounding,
    });
    taxes.push({ rate: group.rate, base, amount });
  });

  const tax = round(sumDecimal(taxes.map((entry) => entry.amount)));
  const total = round(addDecimal(subtractDecimal(subtotal, discount), tax));
  const paid = fixed(input.paid ?? '0');
  const balance = round(subtractDecimal(total, paid));
  return { lineAmounts, subtotal, discount, taxes, tax, total, paid, balance };
}

/** A rate as a map key, so `"13"` and `"13.0"` are one rate. */
function fixedKey(rate: DecimalString): string {
  return multiplyDecimal(rate, '1', { fractionDigits: 6 });
}

/** `numerator / denominator`, rounded half-even to a whole number. */
function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < BigInt(0) !== denominator < BigInt(0);
  const n = numerator < BigInt(0) ? -numerator : numerator;
  const d = denominator < BigInt(0) ? -denominator : denominator;
  let quotient = n / d;
  const twice = (n % d) * BigInt(2);
  if (twice > d || (twice === d && quotient % BigInt(2) === BigInt(1))) quotient += BigInt(1);
  return negative ? -quotient : quotient;
}
