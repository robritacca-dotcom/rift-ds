/**
 * The Rift demo's bank accounts and credit cards: what each is, and the spending behind
 * it. Sample data under real institutions' names, as the storefronts are: no
 * bank is connected, no login is asked for, and every balance is made up. The
 * catalogue (rift-catalogue.ts) turns these into records that can be added,
 * edited and disconnected, and rift-money.ts traces what came in and went out:
 * the orders' own money, and beside it the running costs written here (rent,
 * payroll, travel). Seeded, pure and client-safe.
 */

import { LEDGER_TODAY, PEOPLE } from "@/data/order-ledger";

export const ACCOUNT_TYPES = ["Checking", "Savings", "Credit card", "Payments"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export const ACCOUNT_USES = ["Operating", "Payroll", "Reserve", "Taxes", "Supplies", "Travel", "Software", "Sales"] as const;
/** The service the accounts are shown as linked through, and when it last read them. Shown only: nothing is linked, and no login is ever asked for. */
export const LINKED_THROUGH = "Plaid";
export const LAST_SYNCED = "9:41 AM";
export const ACCOUNT_ALERTS = ["Every payment", "Over $500", "Over $5,000", "Off"] as const;

export interface AccountSeed {
  name: string;
  institution: string;
  type: AccountType;
  last4: string;
  use: (typeof ACCOUNT_USES)[number];
  owner: string;
  /** What it held when the ledger begins, for an account the orders' money moves through; what it holds today, for one it does not; nothing for a credit card, whose spending says what is owed. */
  balance: number;
  /** The most a credit card may owe. */
  credit?: number;
  spendLimit: number;
  alerts: (typeof ACCOUNT_ALERTS)[number];
  listed: boolean;
}

export const ACCOUNT_SEEDS: readonly AccountSeed[] = [
  { name: "Chase Business Checking", institution: "Chase", type: "Checking", last4: "4417", use: "Operating", owner: "Priya Nair", balance: 6_184_220.55, spendLimit: 30_000_000, alerts: "Over $5,000", listed: true },
  { name: "Bank of America Savings", institution: "Bank of America", type: "Savings", last4: "0932", use: "Reserve", owner: "Priya Nair", balance: 8_412_900, spendLimit: 15_000_000, alerts: "Every payment", listed: true },
  { name: "Wells Fargo Payroll", institution: "Wells Fargo", type: "Checking", last4: "7715", use: "Payroll", owner: "Hugo Martin", balance: 396_480.2, spendLimit: 5_000_000, alerts: "Over $5,000", listed: true },
  { name: "American Express Gold", institution: "American Express", type: "Credit card", last4: "1006", use: "Travel", owner: "Grace Lin", balance: 0, credit: 60_000, spendLimit: 40_000, alerts: "Over $500", listed: true },
  { name: "Brex Card", institution: "Brex", type: "Credit card", last4: "5521", use: "Software", owner: "Sam Choi", balance: 0, credit: 75_000, spendLimit: 45_000, alerts: "Over $500", listed: true },
  { name: "Stripe Balance", institution: "Stripe", type: "Payments", last4: "8830", use: "Sales", owner: "Rosa Vidal", balance: 38_712.4, spendLimit: 1_000_000, alerts: "Off", listed: true },
  { name: "PayPal Business", institution: "PayPal", type: "Payments", last4: "2204", use: "Sales", owner: "Rosa Vidal", balance: 12_304.18, spendLimit: 10_000, alerts: "Off", listed: false },
  { name: "Wise Business", institution: "Wise", type: "Checking", last4: "6093", use: "Supplies", owner: "Hugo Martin", balance: 27_450, spendLimit: 30_000, alerts: "Over $500", listed: false },
  { name: "Square Checking", institution: "Square", type: "Checking", last4: "3378", use: "Sales", owner: "Priya Nair", balance: 8_920.75, spendLimit: 10_000, alerts: "Over $500", listed: false },
  { name: "Chase Ink Business", institution: "Chase", type: "Credit card", last4: "9142", use: "Supplies", owner: "Grace Lin", balance: 0, credit: 50_000, spendLimit: 30_000, alerts: "Over $500", listed: false },
];

/** One payment out of an account that no order is behind. */
export interface Payment {
  id: string;
  date: string;
  to: string;
  category: string;
  amount: number;
}

/* Who each kind of account pays, with what a payment tends to be, and its day of the month where it has one. What the orders cost (stock, couriers, refunds) is worked out from them in rift-money.ts, so none of it is here. */
const PAYEES: Readonly<Record<(typeof ACCOUNT_USES)[number], readonly [to: string, category: string, typical: number, day?: number][]>> = {
  Operating: [["Northgate Properties", "Rent", 214_500, 3], ["Google Ads", "Marketing", 410_000], ["Meta Ads", "Marketing", 185_000], ["City Power and Water", "Utilities", 36_400, 12], ["Harbour Mutual", "Insurance", 58_000, 8], ["Uline", "Supplies", 8_200], ["Staples", "Supplies", 2_300], ["Grainger", "Equipment", 6_700]],
  Payroll: [["Payroll, first half", "Payroll", 985_000, 14], ["Payroll, second half", "Payroll", 985_000, 28], ["Payroll taxes", "Taxes", 372_000, 16]],
  Reserve: [],
  Taxes: [],
  Supplies: [["Uline", "Supplies", 1_900], ["Staples", "Supplies", 640], ["Home Depot", "Supplies", 1_150], ["Grainger", "Equipment", 2_700]],
  Travel: [["Delta Air Lines", "Travel", 1_240], ["Marriott", "Travel", 980], ["Uber", "Travel", 145], ["Hertz", "Travel", 410], ["The Corner Table", "Meals", 230], ["United Airlines", "Travel", 1_080]],
  Software: [["Amazon Web Services", "Software", 5_900], ["Google Workspace", "Software", 1_150], ["Figma", "Software", 720], ["Slack", "Software", 860], ["GitHub", "Software", 540], ["Datadog", "Software", 2_100]],
  Sales: [],
};

/** What an account pays on the same day every month. */
export const fixedCosts = (use: AccountSeed["use"]) => PAYEES[use].flatMap(([to, category, , day]) => (day ? [{ to, category, day }] : []));

const MONTHS = 24;
/* A steady number from some words, between 0 and 1. */
function steady(text: string) {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at += 1) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}
const cents = (value: number) => Math.round(value * 100) / 100;

/** Two years of an account's own running costs, to the ledger's today, in no order. */
export function runningCosts(seed: AccountSeed): Payment[] {
  const payments: Payment[] = [];
  const [year, month] = LEDGER_TODAY.split("-").map(Number);
  for (let back = 0; back < MONTHS; back += 1) {
    const monthId = new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 7);
    for (const [to, category, typical, fixed] of PAYEES[seed.use]) {
      /* A card account pays each more than once a month, a bank account once. */
      const times = seed.type === "Credit card" ? 1 + Math.floor(steady(`${seed.name}${to}${monthId}n`) * 3) : 1;
      for (let index = 0; index < times; index += 1) {
        const key = `${seed.name}${to}${monthId}${index}`;
        const date = `${monthId}-${String(fixed ?? 1 + Math.floor(steady(`${key}d`) * 28)).padStart(2, "0")}`;
        if (date > LEDGER_TODAY) continue;
        /* A smaller business a year ago, so spending creeps up; what is due on a day varies less than what is bought. */
        const amount = cents(typical * (fixed ? 0.97 + steady(key) * 0.06 : 0.75 + steady(key) * 0.5) * (1 - back * 0.018));
        payments.push({ id: `${seed.name}-${monthId}-${payments.length}`, date, to, category, amount });
      }
    }
  }
  return payments;
}

export { PEOPLE as ACCOUNT_PEOPLE };
