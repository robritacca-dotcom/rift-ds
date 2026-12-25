/**
 * What the business paid and was paid, read from its connected accounts: the
 * rent, the payroll, the taxes, the ads, what a supplier was sent and what a
 * storefront paid out. Rift AI's read_payments (app/api/merchant-chat) and an
 * agent's demo_query payments (mcp.ts) both go through here, so they give the
 * same figures as the Accounts pages, whose movements these are (rift-money.ts).
 * Every total is worked out here: a model only repeats one.
 */

import { LEDGER_TODAY } from "@/data/order-ledger";
import { editsOf, listedRecords } from "./rift-catalogue";
import { MONEY_YEAR_FROM, directionOf, moneyBehind, type Movement } from "./rift-money";

type Row = { values: Record<string, unknown> };

export interface PaymentsAsk {
  from?: unknown;
  to?: unknown;
  category?: unknown;
  payee?: unknown;
  account?: unknown;
}

/** What a payment can be for, as the Accounts pages name it. */
export const PAYMENT_CATEGORIES = ["Rent", "Payroll", "Taxes", "Marketing", "Stock", "Shipping", "Utilities", "Insurance", "Software", "Supplies", "Equipment", "Travel", "Meals", "Payment", "Payout", "Refund", "Dividend", "Transfer", "Card payment"] as const;

/** What the tool says it reads, for both assistants. */
export const PAYMENTS_GUIDE =
  "every payment in and out of the connected accounts over some dates: rent, payroll, taxes paid, ads (Marketing), stock bought from suppliers, couriers (Shipping), utilities, insurance, software, travel, what customers paid (Payment), what storefronts paid out (Payout), refunds and the owners' dividends. It gives the totals, by what they were for, by who, by month, and the latest ones. It holds what was paid, never what is owed and not yet billed";

const MOST_LISTED = 12;
const MOST_NAMED = 12;
const money = (amount: number) => `${amount < 0 ? "-" : ""}$${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const same = (a: unknown, b: unknown) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();


function sums(movements: readonly Movement[], by: (one: Movement) => string): [string, number, number][] {
  const totals = new Map<string, [number, number]>();
  for (const one of movements) {
    const entry = totals.get(by(one)) ?? [0, 0];
    totals.set(by(one), [entry[0] + one.amount, entry[1] + 1]);
  }
  return [...totals].map(([name, [amount, count]]) => [name, amount, count]);
}

/** The payments an ask matches, or what is wrong with it in words. */
export function paymentsFor(rows: readonly Row[], ask: PaymentsAsk): { from: string; to: string; movements: Movement[] } | { problem: string } {
  const from = ask.from ?? MONEY_YEAR_FROM;
  const to = ask.to ?? LEDGER_TODAY;
  if (!isDate(from) || !isDate(to)) return { problem: "Give from and to as dates, YYYY-MM-DD." };
  if (from > to) return { problem: "from is after to." };
  const accounts = listedRecords("accounts", editsOf(rows)).map(({ values }) => String(values.name));
  if (ask.account && !accounts.some((name) => same(name, ask.account))) return { problem: `No connected account is called ${String(ask.account)}. They are ${accounts.join(", ")}.` };
  if (ask.category && !PAYMENT_CATEGORIES.some((name) => same(name, ask.category))) return { problem: `Nothing is kept as ${String(ask.category)}. A payment is one of ${PAYMENT_CATEGORIES.join(", ")}.` };
  const connected = new Set(accounts);
  const words = String(ask.payee ?? "").trim().toLowerCase();
  const movements = moneyBehind(rows).movements.filter(
    (one) =>
      one.status === "Done" && one.date >= from && one.date <= to && connected.has(one.account) && (!ask.account || same(one.account, ask.account)) && (!ask.category || same(one.category, ask.category)) && (!words || one.name.toLowerCase().includes(words)),
  );
  return { from, to, movements };
}

/** The payments an ask matches, in words, every total worked out. */
export function paymentsText(rows: readonly Row[], ask: PaymentsAsk): { payments: string } | { problem: string } {
  const read = paymentsFor(rows, ask);
  if ("problem" in read) return read;
  const { from, to, movements } = read;
  const what = [ask.category && `for ${String(ask.category)}`, ask.payee && `with ${String(ask.payee)}`, ask.account && `in ${String(ask.account)}`].filter(Boolean).join(" ");
  const span = `from ${from} to ${to}${to >= LEDGER_TODAY ? " (up to today, so this month is not over)" : ""}`;
  if (!movements.length) return { payments: `No payments ${what} ${span}.`.replace(/ {2,}/g, " ") };
  /* Money moved between the business's own accounts is neither earned nor spent. */
  const [out, back, own] = ["Money out", "Money in", "Transfer"].map((direction) => movements.filter((one) => directionOf(one) === direction));
  const total = (list: readonly Movement[]) => list.reduce((sum, { amount }) => sum + amount, 0);
  const lines = (list: [string, number, number][]) => list.map(([name, amount, count]) => `${name} ${money(amount)} (${count})`).join("; ");
  const counted = [...out, ...back];
  const names = sums(counted, ({ name }) => name).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const months = sums(counted, ({ date }) => date.slice(0, 7)).sort(([a], [b]) => a.localeCompare(b));
  return {
    payments: [
      `Payments ${what} ${span}. Paid out: ${money(-total(out))} in ${out.length}. Came in: ${money(total(back))} in ${back.length}.`.replace(/ {2,}/g, " "),
      own.length ? `Also ${own.length} moves between the business's own accounts, in neither total.` : "",
      "Below, an amount with a minus sign went out, and each is followed by how many payments it is.",
      counted.length ? `By what for: ${lines(sums(counted, ({ category }) => category).sort((a, b) => a[1] - b[1]))}.` : "",
      counted.length ? `By who: ${lines(names.slice(0, MOST_NAMED))}${names.length > MOST_NAMED ? `; and ${names.length - MOST_NAMED} more` : ""}.` : "",
      months.length > 1 ? `By month: ${lines(months)}.` : "",
      `The latest${movements.length > MOST_LISTED ? ` ${MOST_LISTED} of ${movements.length}` : ""}: ${movements.slice(0, MOST_LISTED).map(({ date, name, category, amount, account }) => `${date} ${name} (${category}) ${money(amount)}, ${account}`).join("; ")}.`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
