/**
 * The family's figures, each worked out from the records the app serves, so a
 * change made by the page, Rift AI or an agent moves every one of them at once.
 */
import { SPEND_CATEGORIES, type MemberId } from "@/data/family-ledger";
import type { AccountValues, TransactionValues } from "@/lib/demos/family/features";
import { sum, toCents } from "./money";

export type AccountRecord = { id: string; values: AccountValues };
export type TransactionRecord = { id: string; values: TransactionValues };

const INVESTED = ["RRSP", "TFSA", "RESP"];
export const CASH = ["chequing", "savings"];

/** A member's accounts: what they own, and what is held for them. */
export const accountsOf = (accounts: readonly AccountRecord[], member: MemberId | null) => (member ? accounts.filter(({ values }) => values.ownerIds.includes(member) || values.beneficiary === member) : accounts);

/** The totals of a set of accounts, in cents. */
export function totalsOf(accounts: readonly AccountRecord[]) {
  const rows = accounts.map(({ values }) => ({ kind: values.kind, cents: toCents(values.balance) }));
  const cash = sum(rows.filter(({ kind }) => CASH.includes(kind)).map(({ cents }) => cents));
  const invested = sum(rows.filter(({ kind }) => INVESTED.includes(kind)).map(({ cents }) => cents));
  const owed = -sum(rows.filter(({ cents }) => cents < 0).map(({ cents }) => cents));
  return { cash, invested, owed, net: cash + invested - owed };
}

const spends = (row: TransactionRecord) => toCents(row.values.amount) < 0 && (SPEND_CATEGORIES as readonly string[]).includes(row.values.category);

/** Money in (pay, benefits, gifts) and money out (purchases and bills) for each month the ledger holds, in dollars. A move between the family's own accounts is neither. */
export function monthlyFlow(rows: readonly TransactionRecord[]) {
  const months = [...new Set(rows.map((row) => row.values.date.slice(0, 7)))].sort();
  return months.map((month) => {
    const own = rows.filter((row) => row.values.date.startsWith(month));
    return {
      month,
      label: new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-CA", { month: "short", timeZone: "UTC" }),
      in: sum(own.filter((row) => row.values.category === "Income").map((row) => toCents(row.values.amount))) / 100,
      out: -sum(own.filter(spends).map((row) => toCents(row.values.amount))) / 100,
    };
  });
}

/** What some months spent, by category, largest first, in dollars. */
export const spendingBy = (rows: readonly TransactionRecord[], months: readonly string[]) =>
  SPEND_CATEGORIES.map((category) => ({ label: category as string, value: -sum(rows.filter((row) => months.includes(row.values.date.slice(0, 7)) && row.values.category === category && spends(row)).map((row) => toCents(row.values.amount))) / 100 }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);

/** The dates a set of figures can cover, each as the months of the ledger it takes in, counted back from the latest. */
export const PERIODS = [
  { id: "month", label: "This month", months: 1, skip: 0 },
  { id: "last-month", label: "Last month", months: 1, skip: 1 },
  { id: "3-months", label: "Last 3 months", months: 3, skip: 0 },
  { id: "all", label: "Since September", months: 99, skip: 0 },
] as const;
export type PeriodId = (typeof PERIODS)[number]["id"];

/** The months a period covers, oldest first, of those the ledger holds. */
export function monthsOf(period: PeriodId, held: readonly string[]) {
  const { months, skip } = PERIODS.find((row) => row.id === period)!;
  const upTo = held.length - skip;
  return held.slice(Math.max(0, upTo - months), upTo);
}

/**
 * What each member holds at each month's end, for a chart of the family's
 * growth by person. There is no record of who held what in a past month, so
 * it is an estimate, and says so where it is drawn: each member's share of
 * the family's cash and investments today (a joint account split between its
 * owners, an RESP counted as the child's it is held for), applied to the
 * family's cash and investments at each month's end. The members add up to
 * that month's total. Debts and the home are left out: they are the household's.
 */
export function memberGrowth(accounts: readonly AccountRecord[], months: readonly { values: { month: string; cash: string; invested: string } }[], members: readonly { id: string }[]) {
  const held = new Map<string, number>(members.map((member) => [member.id, 0]));
  for (const { values } of accounts) {
    const worth = Number(values.balance);
    if (worth <= 0) continue;
    const whose = values.beneficiary ? [values.beneficiary] : values.ownerIds;
    for (const id of whose) held.set(id, (held.get(id) ?? 0) + worth / whose.length);
  }
  const all = [...held.values()].reduce((total, value) => total + value, 0) || 1;
  return [...months]
    .sort((a, b) => a.values.month.localeCompare(b.values.month))
    .map(({ values }) => {
      const total = Number(values.cash) + Number(values.invested);
      return { month: values.month, ...Object.fromEntries(members.map((member) => [member.id, Math.round((total * (held.get(member.id) ?? 0)) / all)])) } as { month: string } & Record<string, number>;
    });
}
