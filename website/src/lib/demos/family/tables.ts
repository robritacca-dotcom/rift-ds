/**
 * The family demo's tables, as Describe drives them: for each, what it is,
 * its columns with their types and choices, and its rows. One row here is what
 * lets a sentence typed into a table's toolbar become that table's filters,
 * sort and grouping (lib/table-command.ts), since an answer can only name a
 * column this lists.
 *
 * A page draws its table with these same columns (`describedColumns` lays the
 * types over the page's own, which add how a cell is drawn), and builds its
 * rows with these same functions, so what the model counts is what the page
 * shows. No JSX, so the route imports it.
 */
import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { ACCOUNTS, INSTITUTIONS, MEMBERS, RECURRING, SPEND_CATEGORIES } from "@/data/family-ledger";
import { accessLists, accountName, type AccountValues, type BillValues, type MortgagePaymentValues, type TransactionValues } from "./features";

type Rec<V> = { id: string; values: V };
type Spec = Pick<DataTableColumn, "key" | "type" | "options" | "groupable" | "sortable"> & { header: string };
const choices = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const BANKS = choices(Object.values(INSTITUTIONS).map((bank) => bank.name));
const KINDS = choices(["Chequing", "Savings", "Credit card", "Mortgage", "Loan", "RRSP", "TFSA", "RESP"]);
const METHODS = choices(["Card", "Debit", "Pre-authorized", "Payroll", "Transfer", "e-Transfer", "PayPal", "Wire", "Bill payment", "Deposit", "Interest"]);
const CATEGORIES = choices([...SPEND_CATEGORIES, "Income", "Transfer", "Savings and investing", "Debt payment", "Interest"]);
const FLAGS = choices(["Price went up", "Duplicate", "Forgotten trial", "Not used"]);

/** Who may change an account and who may only see it, as members: what a parent set, else the ledger's one rule. */
export function peopleOf(values: Pick<AccountValues, "ownerIds" | "beneficiary" | "admins" | "viewers">) {
  const { admins, viewers } = accessLists(values);
  const named = (ids: readonly string[]) => MEMBERS.filter((member) => ids.includes(member.id));
  return { admins: named(admins), viewers: named(viewers) };
}

export const accountRows = (accounts: readonly Rec<AccountValues>[]): DataTableRow[] =>
  [...accounts]
    .sort((a, b) => a.values.order - b.values.order)
    .map(({ id, values }) => ({
      id,
      values: { name: values.name, last4: values.last4, institution: values.institution, kind: capital(values.kind), admins: peopleOf(values).admins.map((member) => member.name).join(", "), viewers: peopleOf(values).viewers.map((member) => member.name).join(", "), balance: Number(values.balance), balanceText: values.balance, order: values.order, access: values.access },
    }));

export const transactionRows = (transactions: readonly Rec<TransactionValues>[]): DataTableRow[] => transactions.map(({ id, values }) => ({ id, values: { ...values, amount: Number(values.amount), amountText: values.amount } }));

export const billRows = (bills: readonly Rec<BillValues>[], transactions: readonly Rec<TransactionValues>[]): DataTableRow[] =>
  bills
    .map(({ id, values }) => ({ id, values: { ...values, flag: values.flag ? capital(values.flag) : null, amount: Number(values.amount), amountText: values.amount, lastPaid: transactions.filter((row) => row.values.bill === id).map((row) => row.values.date).sort().at(-1) ?? null } }))
    .sort((a, b) => Number(Boolean(b.values.flag)) - Number(Boolean(a.values.flag)) || b.values.amount - a.values.amount);

export const debtRows = (accounts: readonly Rec<AccountValues>[]): DataTableRow[] =>
  accounts
    .filter(({ values }) => ["mortgage", "loan", "credit card"].includes(values.kind))
    .sort((a, b) => Number(a.values.balance) - Number(b.values.balance))
    .map(({ id, values }) => ({ id, values: { name: values.name, institution: values.institution, last4: values.last4, kind: capital(values.kind), rate: values.rate ?? null, limit: values.creditLimit ? Number(values.creditLimit) : null, owed: -Number(values.balance) } }));

/* The account the mortgage is paid from, as the ledger's own bill for it says, and who it is paid to. */
const PAYS_MORTGAGE = ACCOUNTS.find((account) => account.id === RECURRING.find((bill) => bill.id === "mortgage")?.account);
export const MORTGAGE_PAID = { account: PAYS_MORTGAGE?.id ?? "", accountName: PAYS_MORTGAGE ? accountName(PAYS_MORTGAGE) : "", to: INSTITUTIONS.rbc.name };

export const paymentRows = (payments: readonly Rec<MortgagePaymentValues>[]): DataTableRow[] =>
  [...payments]
    .sort((a, b) => a.values.number - b.values.number)
    .map(({ values: row }) => ({ id: row.date, values: { number: row.number, date: row.date, account: MORTGAGE_PAID.account, accountName: MORTGAGE_PAID.accountName, paidTo: MORTGAGE_PAID.to, payment: Number(row.payment), paymentText: row.payment, interest: Number(row.interest), interestText: row.interest, principal: Number(row.principal), principalText: row.principal, extra: Number(row.extra), extraText: row.extra, balance: Number(row.balance), balanceText: row.balance, rate: row.rate, status: row.status === "paid" ? "Paid" : "To come" } }));

export const FAMILY_TABLES = {
  accounts: {
    rowNoun: "accounts",
    rowKey: "name",
    about: "a family's accounts, one row each: those held at Rift, their own bank, and those connected from other Canadian banks. A balance is what the account holds; what is owed (a card, a loan, the mortgage) is negative",
    describe: "Savings and investments, largest first",
    columns: [
      { key: "name", header: "Account", sortable: true },
      { key: "institution", header: "Held at", sortable: true, groupable: true, options: BANKS },
      { key: "kind", header: "Type", sortable: true, groupable: true, options: KINDS },
      { key: "admins", header: "Admins", type: "text" },
      { key: "viewers", header: "Viewers", type: "text" },
      { key: "balance", header: "Balance", type: "currency", sortable: true },
    ],
  },
  transactions: {
    rowNoun: "transactions",
    rowKey: "payee",
    about: "a family's transactions since September 1, 2026, across every account, one row each. An amount is positive for money in and negative for money out; a move between two of their own accounts is two rows, filed under Transfer",
    describe: "Card purchases over $100 this month",
    columns: [
      { key: "payee", header: "To or from", sortable: true },
      { key: "date", header: "Date", type: "date", sortable: true },
      { key: "category", header: "Category", sortable: true, groupable: true, options: CATEGORIES },
      { key: "accountName", header: "Account", sortable: true, groupable: true },
      { key: "method", header: "Method", sortable: true, groupable: true, options: METHODS },
      { key: "amount", header: "Amount", type: "currency", sortable: true },
    ],
  },
  bills: {
    rowNoun: "bills",
    rowKey: "payee",
    about: "a family's bills and recurring charges, one row each, found in their transactions. `flag` says why one may be money leaking, and `note` gives the reason",
    describe: "Subscriptions worth a look",
    columns: [
      { key: "payee", header: "Bill", sortable: true },
      { key: "category", header: "Category", sortable: true, groupable: true, options: choices(SPEND_CATEGORIES) },
      { key: "accountName", header: "Paid from", sortable: true, groupable: true },
      { key: "amount", header: "Amount", type: "currency", sortable: true },
      { key: "cadence", header: "How often", sortable: true, groupable: true, options: choices(["Monthly", "Yearly"]) },
      { key: "nextDue", header: "Next due", type: "date", sortable: true },
      { key: "lastPaid", header: "Last paid", type: "date", sortable: true },
      { key: "flag", header: "Worth a look", sortable: true, groupable: true, options: FLAGS },
      { key: "note", header: "Why", type: "text" },
      { key: "status", header: "Status", groupable: true, options: [{ value: "active", label: "Active" }, { value: "cancelled", label: "Cancelled" }] },
    ],
  },
  debts: {
    rowNoun: "debts",
    rowKey: "name",
    about: "what a family owes, one row a debt: the mortgage, the car loan and their credit cards, with each one's rate, its limit where it has one, and what is owed on it",
    describe: "Highest rate first",
    columns: [
      { key: "name", header: "Debt", sortable: true },
      { key: "institution", header: "Held at", sortable: true, groupable: true, options: BANKS },
      { key: "kind", header: "Type", sortable: true, groupable: true, options: KINDS },
      { key: "rate", header: "Rate (%)", type: "number", sortable: true },
      { key: "limit", header: "Limit", type: "currency", sortable: true },
      { key: "owed", header: "Owed", type: "currency", sortable: true },
    ],
  },
  "mortgage-payments": {
    rowNoun: "mortgage payments",
    rowKey: "date",
    about: "a mortgage's whole schedule, one row a payment from July 2019 to the last in 2048: what was paid, how much of it was interest and how much principal, any lump sum, and what was owed after. Status says whether a payment is made or still to come",
    describe: "Payments made in 2026",
    columns: [
      { key: "number", header: "No.", type: "number", sortable: true },
      { key: "date", header: "Date", type: "date", sortable: true },
      { key: "accountName", header: "Paid from", type: "text" },
      { key: "paidTo", header: "Paid to", type: "text" },
      { key: "payment", header: "Paid", type: "currency", sortable: true },
      { key: "interest", header: "Interest", type: "currency", sortable: true },
      { key: "principal", header: "Principal", type: "currency", sortable: true },
      { key: "extra", header: "Lump sum", type: "currency", sortable: true },
      { key: "balance", header: "Owed after", type: "currency", sortable: true },
      { key: "rate", header: "Rate", type: "number", sortable: true },
      { key: "status", header: "Status", sortable: true, groupable: true, options: choices(["Paid", "To come"]) },
    ],
  },
} as const satisfies Record<string, { rowNoun: string; rowKey: string; about: string; describe: string; columns: readonly Spec[] }>;

export type FamilyTableId = keyof typeof FAMILY_TABLES;
export const isFamilyTable = (id: unknown): id is FamilyTableId => typeof id === "string" && id in FAMILY_TABLES;

/**
 * A page's columns with the table's types, choices, sorting and grouping laid on them, so a setup Describe
 * returns applies as it stands. A column the table has and the page does not draw joins hidden, there to filter and group by.
 */
export function describedColumns(id: FamilyTableId, drawn: readonly DataTableColumn[]): DataTableColumn[] {
  const specs: readonly Spec[] = FAMILY_TABLES[id].columns;
  const byKey = new Map(specs.map((spec) => [spec.key, spec]));
  const known = new Set(drawn.map((column) => column.key));
  return [...drawn.map((column) => ({ ...byKey.get(column.key), ...column }) as DataTableColumn), ...specs.filter((spec) => !known.has(spec.key)).map((spec) => ({ ...spec, defaultHidden: true }) as DataTableColumn)];
}
