/**
 * The Rift demo's money, traced from its orders. Every order that was paid is
 * followed to the bank: one bought on a storefront is collected when it ships
 * and arrives in that storefront's next payout, its fee taken off; one sold
 * directly is paid straight into the main account. What the orders cost goes out
 * the same way: their stock to a supplier a week, their postage to each courier,
 * and a refund to whoever is owed it. Beside them run the business's own costs
 * (rift-accounts.ts) and the transfers that keep each account at its level, so
 * an account's balance is what it held at the start and everything since, and
 * a payout, an order and an account always agree.
 *
 * It reads the ledger with a visit's edits on it: mark an order fulfilled and its
 * money joins the payout on the way; refund one and the next payout is that much
 * smaller. What has already been paid never changes, so a new fee, a new
 * account or a new payout day starts with the next payout.
 *
 * Give it every order, not some: a balance is all of them. Pure, client-safe and
 * worked out once for each set of rows.
 */

import { LEDGER_TODAY } from "@/data/order-ledger";
import { ACCOUNT_SEEDS, runningCosts } from "./rift-accounts";
import { MAIN_ACCOUNT, catalogueIds, catalogueRecord, editsOf, receivingAccount, seededRecord, seededValues, slugOf } from "./rift-catalogue";

type Row = { values: Record<string, unknown> };

/** One movement of money in or out of an account. */
export interface Movement {
  id: string;
  date: string;
  /** The account it moved through, by name. */
  account: string;
  /** Who it came from or went to. */
  name: string;
  category: string;
  /** What moved: more than nothing for money in, less for money out. */
  amount: number;
  /** "On the way" for a payout not in the account yet, whose date is when it is due. */
  status: "Done" | "On the way";
  /** The storefront that paid it out. */
  storefront?: string;
  /** The orders it is for, by id. */
  orders?: readonly string[];
  /** The other of the business's own accounts, for a transfer. */
  between?: string;
  /** A payout's sales, before its fee and any refund came off. */
  sales?: number;
  fees?: number;
  refunds?: number;
}

/** Where one order's money is: the movement that brought it in, the fee taken from it, and the movement that gave it back. */
export interface OrderMoney {
  received?: Movement;
  fee: number;
  refunded?: Movement;
}

export interface Money {
  /** Every movement, newest first, those on the way before all. */
  movements: readonly Movement[];
  /** An account's movements in the same order. */
  of: (account: string) => readonly Movement[];
  /** What an account holds today, or what is owed on a credit card. */
  balance: (account: string) => number;
  /** What an order brought in and gave back. */
  order: (id: string) => OrderMoney | undefined;
}

const PAYROLL = "Wells Fargo Payroll";
const SAVINGS = "Bank of America Savings";
const PROCESSOR = "Stripe Balance";
/* What each account is kept at: anything over it is moved on. */
const LEVELS = { main: 6_000_000, savings: 14_208_614.37, processor: 150_000 };
/* The share of what is set aside in a quarter that goes to income tax. */
const INCOME_TAX = 0.24;
/** The most days a customer billed directly takes to pay. */
const SLOWEST_PAYER = 30;

/* Who the stock in each category is bought from. */
const SUPPLIERS: Readonly<Record<string, string>> = {
  Electronics: "Lumen Electronics Supply",
  Furniture: "Oakline Furniture Works",
  Apparel: "Ridgeway Apparel",
  "Office supplies": "Paperworks Wholesale",
  Software: "Cloudmark Licensing",
  Industrial: "Ferrous Industrial",
  Grocery: "Greenfield Provisions",
};

/** Movements between the business's own accounts, which are neither earned nor spent. */
const OWN: readonly string[] = ["Transfer", "Card payment"];
/** Whether a movement is money the business spent: out of an account, to someone else. A storefront taking back more than it owes is not, nor is the profit the owners take. */
export const isSpending = ({ amount, category, status }: Movement) => status === "Done" && amount < 0 && category !== "Payout" && category !== "Dividend" && !OWN.includes(category);
/** What a movement is, in the words its table filters by. */
export const directionOf = ({ amount, category }: Movement) => (OWN.includes(category) ? "Transfer" : amount < 0 ? "Money out" : "Money in");

const MS_PER_DAY = 86_400_000;
const dayOf = (date: unknown) => Math.round(Date.parse(`${String(date)}T00:00:00Z`) / MS_PER_DAY);
const dateOf = (day: number) => new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
const TODAY = dayOf(LEDGER_TODAY);
/* Sunday is 0; the first day counted was a Thursday. */
const weekday = (day: number) => (day + 4) % 7;
const [MONDAY, FRIDAY] = [1, 5];
const next = (day: number, on: number) => day + (((on - weekday(day) + 6) % 7) + 1);
const cents = (value: number) => Math.round(value * 100) / 100;
const num = (value: unknown) => Number(value) || 0;
const hashOf = (text: string) => {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at += 1) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  return (hash ^ (hash >>> 15)) >>> 0;
};

/** The day a storefront pays out what it collected on a day, both counted in days since 1970. */
export function payoutDay(payout: unknown, day: number): number {
  if (payout === "Daily") return day + 1;
  if (payout === "Monthly") {
    const date = new Date(day * MS_PER_DAY);
    return Math.round(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / MS_PER_DAY);
  }
  const friday = next(day, FRIDAY);
  return payout === "Every two weeks" && Math.floor(friday / 7) % 2 ? friday + 7 : friday;
}

function trace(rows: readonly Row[]): Money {
  const edits = editsOf(rows);
  const edited = Object.keys(edits).length > 0;
  /* A disconnected account takes no more payouts: they go to the main one, or to any that is left. */
  const open = (account: unknown) => receivingAccount(account, edits);

  const movements: Movement[] = [];
  const orders = new Map<string, OrderMoney>();
  const moneyOf = (id: string) => {
    let entry = orders.get(id);
    if (!entry) orders.set(id, (entry = { fee: 0 }));
    return entry;
  };

  /* ---- the storefronts' payouts, and what each order costs */
  const stores = new Map(catalogueIds("storefronts").map((id) => [String(seededRecord(id)!.name), { seed: seededRecord(id)!, now: catalogueRecord(id, edits)! }]));
  type Payout = Movement & { orders: string[]; sales: number; fees: number; refunds: number };
  const payouts = new Map<string, Payout>();
  const payoutFor = (storefront: string, day: number) => {
    const { seed, now } = stores.get(storefront)!;
    let due = payoutDay(seed.payout, day);
    const paid = due <= TODAY;
    if (!paid) due = Math.max(TODAY + 1, payoutDay(now.payout, day));
    const terms = paid ? seed : now;
    const id = `payout-${slugOf(storefront)}-${dateOf(due)}`;
    let payout = payouts.get(id);
    if (!payout) {
      payout = { id, date: dateOf(due), account: paid ? String(seed.into) : open(now.into), name: storefront, category: "Payout", amount: 0, status: paid ? "Done" : "On the way", storefront, orders: [], sales: 0, fees: 0, refunds: 0 };
      payouts.set(id, payout);
      movements.push(payout);
    }
    return { payout, rate: num(terms.fee) / 100 };
  };
  const bills = new Map<string, Movement & { orders: string[] }>();
  const bill = (name: string, category: string, day: number, amount: number, order: string) => {
    /* What falls due after today is not yet owed to anyone on screen. */
    if (day > TODAY) return;
    const id = `bill-${slugOf(name)}-${dateOf(day)}`;
    let entry = bills.get(id);
    if (!entry) {
      entry = { id, date: dateOf(day), account: MAIN_ACCOUNT, name, category, amount: 0, status: "Done", orders: [] };
      bills.set(id, entry);
      movements.push(entry);
    }
    entry.amount -= amount;
    entry.orders.push(order);
  };

  for (const { values } of rows) {
    const { payment, status } = values;
    const id = String(values.orderId);
    const net = num(values.netRevenue);
    const shipped = values.shippedOn ? dayOf(values.shippedOn) : null;
    const refunded = payment === "Refunded";
    if (shipped !== null && shipped <= TODAY) {
      /* Suppliers are paid for what the customer has paid for, and a return goes back to them. Read as it was seeded: a refund today unpays no one, and a product moved to another category was still bought from whoever supplied it then. */
      const was = (edited ? seededValues(id) : values) ?? values;
      if (was.payment === "Paid") bill(SUPPLIERS[String(was.category)] ?? String(was.category), "Stock", next(shipped, FRIDAY), num(values.cost), id);
      bill(String(values.carrier), "Shipping", next(shipped, MONDAY), num(values.shippingCost), id);
    }
    if (payment !== "Paid" && !refunded) continue;
    const returnedOn = status === "Returned" ? Math.min(TODAY, dayOf(values.deliveredOn)) : null;

    if (values.storefront) {
      /* A storefront takes the money as the order ships, so one cancelled before that never moved any. */
      if (shipped === null || shipped > TODAY) continue;
      const { payout, rate } = payoutFor(String(values.storefront), shipped);
      const fee = cents(net * rate);
      payout.orders.push(id);
      payout.sales += net;
      payout.fees += fee;
      const money = moneyOf(id);
      money.received = payout;
      money.fee = fee;
      if (refunded) {
        const back = payoutFor(String(values.storefront), returnedOn ?? TODAY).payout;
        if (back !== payout) back.orders.push(id);
        back.refunds += net;
        money.refunded = back;
      }
      continue;
    }

    /* Sold directly: the customer pays in their own time, and before a return where there was one. */
    const placed = dayOf(values.placedOn);
    const latest = returnedOn ?? TODAY;
    const paid = placed + (hashOf(id) % (Math.min(SLOWEST_PAYER, Math.max(0, latest - placed)) + 1));
    const money = moneyOf(id);
    const base = { account: MAIN_ACCOUNT, name: String(values.customer), status: "Done" as const, orders: [id] };
    money.received = { ...base, id: `paid-${id}`, date: dateOf(paid), category: "Payment", amount: net };
    movements.push(money.received);
    if (refunded) {
      /* One this visit refunded or cancelled goes back today; a seeded cancellation went back within two days. */
      const day = returnedOn ?? (edits[id]?.payment ? TODAY : Math.min(TODAY, paid + 2));
      money.refunded = { ...base, id: `refund-${id}`, date: dateOf(day), category: "Refund", amount: -net };
      movements.push(money.refunded);
    }
  }
  for (const payout of payouts.values()) {
    payout.sales = cents(payout.sales);
    payout.fees = cents(payout.fees);
    payout.refunds = cents(payout.refunds);
    payout.amount = cents(payout.sales - payout.fees - payout.refunds);
  }
  for (const entry of bills.values()) entry.amount = cents(entry.amount);

  /* ---- the running costs */
  for (const seed of ACCOUNT_SEEDS)
    for (const { id, date, to, category, amount } of runningCosts(seed)) movements.push({ id, date, account: seed.name, name: to, category, amount: -amount, status: "Done" });

  /* ---- a day at a time, the transfers that keep each account at its level */
  const traced = new Set([MAIN_ACCOUNT, PAYROLL, SAVINGS, PROCESSOR]);
  const cards = ACCOUNT_SEEDS.filter(({ type, listed }) => type === "Credit card" && listed).map(({ name }) => name);
  const held = new Map(ACCOUNT_SEEDS.map(({ name, balance }) => [name, balance]));
  const changes = new Map<number, Movement[]>();
  let start = TODAY;
  for (const movement of movements) {
    if (movement.status !== "Done" || !(traced.has(movement.account) || cards.includes(movement.account))) continue;
    const day = dayOf(movement.date);
    if (day < start) start = day;
    const list = changes.get(day);
    if (list) list.push(movement);
    else changes.set(day, [movement]);
  }
  const add = (account: string, amount: number) => held.set(account, cents(held.get(account)! + amount));
  const move = (from: string, to: string, amount: number, day: number, category = "Transfer") => {
    if (amount <= 0) return;
    const rest = { date: dateOf(day), category, status: "Done" as const };
    const key = `${slugOf(from)}-${slugOf(to)}-${rest.date}`;
    movements.push({ ...rest, id: `out-${key}`, account: from, name: to, between: to, amount: -amount }, { ...rest, id: `in-${key}`, account: to, name: from, between: from, amount });
    add(from, -amount);
    add(to, amount);
  };
  const owedAtMonthEnd = new Map<string, number>();
  let setAside = 0;
  for (let day = start; day <= TODAY; day += 1) {
    const date = new Date(day * MS_PER_DAY);
    const [month, dom] = [date.getUTCMonth(), date.getUTCDate()];
    if (dom === 1) for (const card of cards) owedAtMonthEnd.set(card, cents(-held.get(card)!));
    for (const { account, amount } of changes.get(day) ?? []) add(account, amount);
    /* The payroll account is given what it is about to pay. */
    move(MAIN_ACCOUNT, PAYROLL, cents(-(changes.get(day + 1) ?? []).reduce((sum, { account, amount }) => sum + (account === PAYROLL ? amount : 0), 0)), day);
    if (weekday(day) === MONDAY) move(PROCESSOR, MAIN_ACCOUNT, cents(held.get(PROCESSOR)! - LEVELS.processor), day);
    if (dom === 5) for (const card of cards) move(MAIN_ACCOUNT, card, owedAtMonthEnd.get(card) ?? 0, day, "Card payment");
    if (dom === 1) {
      const spare = cents(held.get(MAIN_ACCOUNT)! - LEVELS.main);
      move(MAIN_ACCOUNT, SAVINGS, spare, day);
      setAside += Math.max(0, spare);
    }
    if (dom === 15 && month % 3 === 0) {
      const pay = (name: string, category: string, amount: number) => {
        if (amount <= 0) return;
        movements.push({ id: `${slugOf(name)}-${dateOf(day)}`, date: dateOf(day), account: SAVINGS, name, category, amount: -amount, status: "Done" });
        add(SAVINGS, -amount);
      };
      pay("Income tax, quarterly", "Taxes", cents(setAside * INCOME_TAX));
      pay("Owners' dividend", "Dividend", cents(held.get(SAVINGS)! - LEVELS.savings));
      setAside = 0;
    }
  }

  movements.sort((a, b) => b.date.localeCompare(a.date) || Math.abs(b.amount) - Math.abs(a.amount) || a.id.localeCompare(b.id));
  const byAccount = new Map<string, Movement[]>();
  for (const movement of movements) {
    const list = byAccount.get(movement.account);
    if (list) list.push(movement);
    else byAccount.set(movement.account, [movement]);
  }
  /* A credit card that was never connected has no bill paid here, so what is owed on it is this month's spending. */
  const month = LEDGER_TODAY.slice(0, 7);
  const owed = (account: string) => (cards.includes(account) ? -held.get(account)! : (byAccount.get(account) ?? []).reduce((sum, { date, amount }) => sum + (date.startsWith(month) ? -amount : 0), 0));
  const credit = new Set(ACCOUNT_SEEDS.filter(({ type }) => type === "Credit card").map(({ name }) => name));
  return {
    movements,
    of: (account) => byAccount.get(account) ?? [],
    balance: (account) => cents(credit.has(account) ? owed(account) : (held.get(account) ?? 0)),
    order: (id) => orders.get(id),
  };
}

const traces = new WeakMap<readonly unknown[], Money>();

/** The money behind the ledger's orders as these rows leave them; every order, never some of them. */
export function moneyBehind(rows: readonly Row[]): Money {
  let money = traces.get(rows);
  if (!money) traces.set(rows, (money = trace(rows)));
  return money;
}

/* ---------------------------------------------------------------- what an account spent */

const THIS_MONTH = LEDGER_TODAY.slice(0, 7);
const total = (movements: readonly Movement[]) => cents(movements.reduce((sum, { amount }) => sum + Math.abs(amount), 0));

/** What the business spent from an account this month. */
export const spentThisMonth = (rows: readonly Row[], account: string) => total(moneyBehind(rows).of(account).filter((one) => isSpending(one) && one.date.startsWith(THIS_MONTH)));

/** What is on its way into an account. */
export const onTheWay = (rows: readonly Row[], account: string) => cents(moneyBehind(rows).of(account).reduce((sum, { status, amount }) => sum + (status === "On the way" ? amount : 0), 0));

/** The first of the last twelve months, this one among them. */
export const MONEY_YEAR_FROM = (() => {
  const [year, month] = LEDGER_TODAY.split("-").map(Number);
  return new Date(Date.UTC(year, month - 12, 1)).toISOString().slice(0, 10);
})();
/** Whether a movement is from the last twelve months, or on its way. */
export const inMoneyYear = ({ date }: Movement) => date >= MONEY_YEAR_FROM;

/** An account's spending in each of the last twelve months, oldest first, each month as "Oct"; none for an account nothing was spent from. */
export function spendingByMonth(rows: readonly Row[], account: string): { month: string; label: string; amount: number }[] {
  const by = new Map<string, number>();
  for (const one of moneyBehind(rows).of(account)) if (isSpending(one) && inMoneyYear(one)) by.set(one.date.slice(0, 7), (by.get(one.date.slice(0, 7)) ?? 0) - one.amount);
  return [...by].sort(([a], [b]) => a.localeCompare(b)).map(([month, amount]) => ({ month, label: new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), amount: cents(amount) }));
}

/** An account's spending over those months by what it went on, most first. */
export function spendingByCategory(rows: readonly Row[], account: string): { category: string; amount: number }[] {
  const by = new Map<string, number>();
  for (const one of moneyBehind(rows).of(account)) if (isSpending(one) && inMoneyYear(one)) by.set(one.category, (by.get(one.category) ?? 0) - one.amount);
  return [...by].map(([category, amount]) => ({ category, amount: cents(amount) })).sort((a, b) => b.amount - a.amount);
}
