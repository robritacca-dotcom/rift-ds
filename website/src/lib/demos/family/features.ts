/**
 * The family demo, declared as its features (rift-ds/app). This file is the
 * whole of its wiring: the chat, the MCP endpoint, permissions, the activity
 * log and undo all read it. Its records start from the seeded ledger
 * (data/family-ledger.ts), and a balance here is always that ledger's rows
 * plus the changes made since.
 *
 * The demo stands alone: nothing outside lib/demos/family, components/demos/family,
 * app/demo/family and app/api/demos/family knows it exists.
 */
import { defineApp, defineEntity, defineFeature, type ActingPerson, type ActionRecord, type AlsoChange } from "rift-ds/app";
import {
  ACCOUNTS, CAR_LOAN, CONNECTABLE, FAMILY_TODAY, CAR_LOAN_SCHEDULE, LEDGER_START, MORTGAGE, FUNDS, HOLDINGS, HOME, HOME_SALES, INSTITUTIONS, MONTHS, MONTH_SPENDING, MORTGAGE_SCHEDULE, RECURRING, MEMBERS, RAILS, SPEND_CATEGORIES, TRANSACTIONS,
  accessOf, balanceOf, estimateFromSales, holdingValue, memberById, money, perSquareFoot, type Account, type Category, type Member, type MemberId,
  TAX_DOCUMENTS,
} from "@/data/family-ledger";

export const FAMILY_PATH = "/demo/family";
export const FAMILY_API = "/api/demos/family";
/** What the codes an agent joins a household by start with, as in FAM-KX7Q2A (bridge.ts hands them out). */
export const FAMILY_CODE_PREFIX = "FAM";

export type AccountValues = {
  name: string;
  institution: string;
  kind: Account["kind"];
  owners: string;
  ownerIds: MemberId[];
  /** The child an RESP is for. */
  beneficiary: MemberId | null;
  last4: string | null;
  /** A decimal string; what is owed is negative. */
  balance: string;
  /** What the person signed in may do with it, set as the record is read (server.ts). */
  access: "control" | "view";
  cardDailyLimit: string | null;
  cardMonthlyLimit: string | null;
  /** The most one payment out of a Rift account may be; null where Rift sets none (an account at another bank). */
  sendLimit: string | null;
  /** Who may change the account and who may only see it, once a parent has set them; null while the household's own rule decides (the ledger's accessOf). */
  admins: MemberId[] | null;
  viewers: MemberId[] | null;
  /** Worked out as the account is read (the kind's `derive`), never kept: when a credit card's payment is next due and the least it takes, when a mortgage's term renews, and what someone needs to pay into a Rift account. */
  paymentDue?: string | null;
  minimumPayment?: string | null;
  renews?: string | null;
  depositDetails?: string | null;
  cardLocked: boolean | null;
  creditLimit: string | null;
  rate: number | null;
  /** Its place in the family's own order of their accounts, from 1. */
  order: number;
};

export type TransactionValues = {
  date: string;
  account: string;
  accountName: string;
  payee: string;
  category: Category;
  amount: string;
  method: string;
  /** The bill it is one payment of, by that bill's id. */
  bill: string | null;
  /** A memo the person wrote with a payment or a transfer; absent on what a bank reported. */
  note?: string | null;
  /** Whose account it is on, by first names, worked out as it is read: what "who spent the most" groups by. */
  owners?: string;
};

const first = (id: MemberId) => memberById(id)!.name.split(" ")[0];
/** What the family calls an account: "Vanessa’s RRSP", "Joint Chequing". */
export const accountName = (account: Pick<Account, "name" | "owners">) => (account.owners.length === 1 ? `${first(account.owners[0])}’s ${account.name}` : account.name);

const toCents = (amount: string) => Math.round(Number(amount) * 100);
const CASH: readonly string[] = ["chequing", "savings"];
const INVESTED: readonly string[] = ["RRSP", "TFSA", "RESP"];
const DEBTS: readonly string[] = ["credit card", "mortgage", "loan"];

/** Who is signed in on the demo's own page. One person for now: a parent, so both kinds of access show. */
export const SIGNED_IN = MEMBERS[0];
/** What parts a person's id: the member of the family, then whose household it is (server.ts). */
export const HOUSEHOLD_MARK = "~";
/** Which member of the family a change is for. A caller that names nobody is the demo's own page, which signs one parent in. */
export const memberAsking = (person?: Pick<ActingPerson, "id">): Member => memberById((person?.id ?? SIGNED_IN.id).split(HOUSEHOLD_MARK)[0]) ?? SIGNED_IN;
const PARENT_IDS = MEMBERS.filter((member) => member.role === "parent").map((member) => member.id);
const PARENT_NAMES = PARENT_IDS.map(first).join(" or ");
/* Why a child is not the one to make a change, with what they can do instead, or null for a parent. */
const parentsOnly = (person: ActingPerson | undefined, what: string, instead: string) => (memberAsking(person).role === "child" ? `${what} is a parent’s to do: ask ${PARENT_NAMES}. ${instead}` : null);
/* A name as it is told from another: case, accents and punctuation apart, so "vacation fund" is "Vacation Fund". */
const plainName = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/* The record that already goes by a name, if one does: two of a name cannot be told apart when the next request says it. */
const named = <Values,>(rows: readonly ActionRecord<Values>[], name: string, of: (values: Values) => string, except?: string) => rows.find((row) => row.id !== except && plainName(of(row.values)) === plainName(name));
const railOf = (id: string) => RAILS.find((rail) => rail.id === id)!;

/** Rift's own investing account, by id. */
export const INVEST_ACCOUNT = "rift-invest";
/**
 * What can be bought in it: real Canadian-listed funds and shares, by their Toronto tickers. The prices are samples set for the demo's date, not
 * quotes: nothing is fetched and nothing is traded.
 */
export const TICKERS = [
  { symbol: "XEQT", name: "iShares Core Equity ETF Portfolio", price: "34.18" },
  { symbol: "VEQT", name: "Vanguard All-Equity ETF Portfolio", price: "47.62" },
  { symbol: "VGRO", name: "Vanguard Growth ETF Portfolio", price: "39.05" },
  { symbol: "VFV", name: "Vanguard S&P 500 Index ETF", price: "151.30" },
  { symbol: "XIU", name: "iShares S&P/TSX 60 Index ETF", price: "40.74" },
  { symbol: "ZAG", name: "BMO Aggregate Bond Index ETF", price: "14.02" },
  { symbol: "CASH", name: "Global X High Interest Savings ETF", price: "50.04" },
  { symbol: "RY", name: "Royal Bank of Canada", price: "176.45" },
  { symbol: "TD", name: "Toronto-Dominion Bank", price: "84.90" },
  { symbol: "SHOP", name: "Shopify", price: "148.20" },
  { symbol: "ENB", name: "Enbridge", price: "61.35" },
  { symbol: "CNR", name: "Canadian National Railway", price: "152.80" },
] as const;
const tickerOf = (symbol: string) => TICKERS.find((row) => row.symbol === symbol)!;
/* Units to four places, as a brokerage holds a part of a share. */
const unitsFor = (cents: number, price: string) => Math.round((cents / toCents(price)) * 10000) / 10000;

/** Someone outside the family that money is sent to: how they are reached is how an e-Transfer or a PayPal payment finds them. */
export type RecipientValues = { name: string; /** What they are to the family: Babysitter, Piano lessons. */ relation: string; /** An email address or a phone number. */ contact: string; lastPaid: string | null };
/** The people the family already pays. Names, addresses and numbers are invented. */
export const RECIPIENT_SEED: { recipients: ActionRecord<RecipientValues>[] } = {
  recipients: [
    /* The two the ledger has paid: `lastPaid` is the day of their last payment in it (family-data.test.ts holds them to it). */
    { id: "mark-delaney", values: { name: "Mark Delaney", relation: "Friend, cottage weekends", contact: "mark.delaney@example.com", lastPaid: "2026-12-05" } },
    { id: "guelph-minor-hockey", values: { name: "Guelph Minor Hockey", relation: "Mark\u2019s hockey fees", contact: "registrar@guelphminorhockey.example", lastPaid: "2026-09-19" } },
    /* Saved, and not paid from a Rift account yet. */
    { id: "priya-nair", values: { name: "Priya Nair", relation: "Babysitter", contact: "519-555-0142", lastPaid: null } },
    { id: "guelph-piano", values: { name: "Guelph Piano Studio", relation: "Mia\u2019s piano lessons", contact: "lessons@guelphpiano.example", lastPaid: null } },
    { id: "ruth-bennett", values: { name: "Ruth Bennett", relation: "Kurt\u2019s mother, in Halifax", contact: "ruth.bennett@example.com", lastPaid: null } },
  ],
};

/** A transfer that repeats: from one Rift account to another of the family's accounts, the same amount each time. */
/** It goes to one of the family's accounts (`to`) or to a saved recipient outside it (`recipient`), never both; `toName` names whichever. Sent "Once", it is a transfer dated ahead. */
export type ScheduleValues = { name: string; from: string; fromName: string; to: string | null; recipient: string | null; toName: string; amount: string; cadence: "Once" | "Weekly" | "Every two weeks" | "Monthly"; next: string; last: string | null; status: "active" | "paused" | "cancelled" };
/* The two the ledger already runs: Mia's allowance each Friday, and the $20 she puts away on the 28th. */
export const SCHEDULE_SEED: { schedules: ActionRecord<ScheduleValues>[] } = {
  schedules: [
    { id: "allowance", values: { name: "Mia\u2019s allowance", from: "family", fromName: "Family Account", to: "mia-chequing", recipient: null, toName: "Mia\u2019s Youth Account", amount: "15.00", cadence: "Weekly", next: "2026-12-18", last: "2026-12-11", status: "active" } },
    { id: "mia-saving", values: { name: "Mia\u2019s savings", from: "mia-chequing", fromName: "Mia\u2019s Youth Account", to: "mia-savings", recipient: null, toName: "Mia\u2019s Youth Savings", amount: "20.00", cadence: "Monthly", next: "2026-12-28", last: "2026-11-28", status: "active" } },
  ],
};

/** A paper an account or the tax year produces: a statement for a period, a tax slip, a receipt. */
export type DocumentValues = {
  name: string;
  kind: "Statement" | "Tax slip" | "Receipt";
  /** The account it is for, by id, or null for a paper that belongs to a person and no account (a T4, a donation receipt). */
  account: string | null;
  accountName: string | null;
  /** Whose it is, by first names. */
  owner: string;
  issuer: string;
  period: string;
  /** The days a statement covers, so it can be made from the account's own transactions. */
  from: string | null;
  to: string | null;
  /** The day it was issued, or the day it is due by while it is still expected. */
  issued: string;
  status: "ready" | "expected";
  /** The amount a slip or a receipt reports. */
  amount: string | null;
};
const dayOf = (date: string, year = false) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-CA", { month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
/**
 * A document's two lines wherever it is listed: what it is, then what it says that its name does not. A statement's second line is the days it
 * covers (its name already gives the month); a tax paper's is what it reports, and for which year.
 */
export function documentLines(paper: Pick<DocumentValues, "name" | "kind" | "period" | "from" | "to">): { title: string; detail: string } {
  if (paper.kind === "Statement" && paper.from && paper.to) return { title: paper.name, detail: `Covers ${dayOf(paper.from)} to ${dayOf(paper.to, true)}` };
  const [year, reports] = paper.period.includes(": ") ? paper.period.split(": ") : ["", paper.period];
  return { title: /^T\d/.test(paper.name) ? `${paper.name} slip` : paper.name, detail: year ? `${reports}, ${year}` : reports };
}
const STATEMENT_MONTHS = [{ month: "2026-09", name: "September 2026", days: 30 }, { month: "2026-10", name: "October 2026", days: 31 }, { month: "2026-11", name: "November 2026", days: 30 }] as const;
const nextMonth = (month: string) => (month.endsWith("-12") ? `${Number(month.slice(0, 4)) + 1}-01` : `${month.slice(0, 5)}${String(Number(month.slice(5)) + 1).padStart(2, "0")}`);
/** Every account's statements since the ledger starts (monthly, or one a quarter for an investment account), and the tax year's papers. */
export const DOCUMENT_SEED: { documents: ActionRecord<DocumentValues>[] } = {
  documents: [
    ...ACCOUNTS.flatMap((account): ActionRecord<DocumentValues>[] => {
      const base = { kind: "Statement" as const, account: account.id, accountName: accountName(account), owner: account.owners.map(first).join(" and "), issuer: INSTITUTIONS[account.institution].name, status: "ready" as const, amount: null };
      return ["RRSP", "TFSA", "RESP"].includes(account.kind)
        ? [{ id: `${account.id}-2026-q3`, values: { ...base, name: "Third quarter 2026 statement", period: "July to September 2026", from: "2026-07-01", to: "2026-09-30", issued: "2026-10-07" } }]
        : STATEMENT_MONTHS.map(({ month, name, days }) => ({ id: `${account.id}-${month}`, values: { ...base, name: `${name} statement`, period: name, from: `${month}-01`, to: `${month}-${days}`, issued: `${nextMonth(month)}-03` } }));
    }),
    ...TAX_DOCUMENTS.map((paper): ActionRecord<DocumentValues> => ({
      id: paper.id,
      values: { name: paper.form, kind: /receipt|statement/i.test(paper.form) ? "Receipt" : "Tax slip", account: null, accountName: null, owner: first(paper.member), issuer: paper.issuer, period: `2026 tax year: ${paper.reports}`, from: null, to: null, issued: paper.date, status: paper.status === "received" ? "ready" : "expected", amount: paper.amount ? money(paper.amount) : null },
    })),
  ],
};

const riftCard = (account: Account) => account.institution === "hearth" && CASH.includes(account.kind);

/** The seeded records, as the app's data starts. */
export const FAMILY_SEED: { accounts: ActionRecord<AccountValues>[]; transactions: ActionRecord<TransactionValues>[] } = {
  accounts: ACCOUNTS.map((account, index): ActionRecord<AccountValues> => ({
    id: account.id,
    values: {
      name: accountName(account),
      institution: INSTITUTIONS[account.institution].name,
      kind: account.kind,
      owners: account.owners.map(first).join(" and "),
      ownerIds: [...account.owners],
      beneficiary: account.beneficiary ?? null,
      last4: account.last4 ?? null,
      balance: money(balanceOf(account)),
      access: "control",
      /* Every Rift chequing and savings account has a Rift debit card: a child's with the limits its parents set, the rest with the bank's own. An account at another bank has a card too, which is that bank's to report. */
      cardDailyLimit: account.guardrails ? money(account.guardrails.dailyLimit) : riftCard(account) ? money(account.owners.includes("mia") ? 2000 : 100000) : null,
      cardMonthlyLimit: account.guardrails ? money(account.guardrails.monthlyLimit) : riftCard(account) ? money(account.owners.includes("mia") ? 10000 : 500000) : null,
      cardLocked: account.guardrails ? account.guardrails.locked : riftCard(account) ? false : null,
      creditLimit: account.limit ? money(account.limit) : null,
      rate: account.rate ?? null,
      sendLimit: account.institution === "hearth" ? money(account.owners.includes("mia") ? (account.kind === "savings" ? 25000 : 10000) : 1000000) : null,
      /* Every account names who runs it and who only sees it, by the household's rule until a parent changes them. */
      ...accessLists({ ownerIds: [...account.owners], beneficiary: account.beneficiary ?? null }),
      order: index + 1,
    },
  })).concat([
    /* Rift's own investing account: opened and empty, so nothing in the family's history changes. What it holds is bought from a Rift account (buy-investment). */
    {
      id: INVEST_ACCOUNT,
      values: { name: "Rift Invest TFSA", institution: INSTITUTIONS.hearth.name, kind: "TFSA", owners: "Vanessa", ownerIds: ["vanessa"], beneficiary: null, last4: "7731", balance: "0.00", access: "control", cardDailyLimit: null, cardMonthlyLimit: null, cardLocked: null, creditLimit: null, rate: null, sendLimit: null, admins: ["vanessa"], viewers: ["kurt"], order: ACCOUNTS.length + 1 },
    },
  ]),
  transactions: TRANSACTIONS.map((row) => ({
    id: row.id,
    values: { date: row.date, account: row.account, accountName: accountName(ACCOUNTS.find((account) => account.id === row.account)!), payee: row.payee, category: row.category, amount: money(row.amount), method: row.method, bill: row.recurring ?? null },
  })),
};

/** `date` is the month's first day: a real date, so a figure by month draws as a line over time and groups by quarter or year. */
export type MonthValues = { month: string; date: string; year: number; income: string; spending: string; kept: string; contributed: string; cash: string; invested: string; owed: string; home: string; netWorth: string; partial: boolean };
export type MonthSpendingValues = { month: string; date: string; year: number; category: string; amount: string };
export type HoldingValues = { account: string; accountName: string; fund: string; symbol: string; units: number; price: string; value: string; cost: string; gain: string };

/** The reports' records, as the app's data starts: the months, what each spent by category, and what the investment accounts hold. */
export const REPORT_SEED: { months: ActionRecord<MonthValues>[]; "month-spending": ActionRecord<MonthSpendingValues>[]; holdings: ActionRecord<HoldingValues>[]; "saved-reports": ActionRecord<{ name: string; shows: string; period: string; category: string | null; made: string }>[] } = {
  /* One the family made already, so the page shows what a made report is. */
  "saved-reports": [{ id: "report-1", values: { name: "Groceries this year", shows: "spending", period: "this-year", category: "Groceries", made: "2026-11-02" } }],
  months: MONTHS.map((row) => ({
    id: row.month,
    values: {
      month: row.month,
      date: `${row.month}-01`,
      year: Number(row.month.slice(0, 4)),
      income: money(row.income),
      spending: money(row.spending),
      kept: money(row.income - row.spending),
      contributed: money(row.contributed),
      cash: money(row.cash),
      invested: money(row.invested),
      owed: money(row.owed),
      home: money(row.home),
      netWorth: money(row.cash + row.invested + row.home - row.owed),
      partial: row.partial,
    },
  })),
  "month-spending": MONTH_SPENDING.map((row) => ({ id: `${row.month}-${row.category.toLowerCase().replace(/[^a-z]+/g, "-")}`, values: { month: row.month, date: `${row.month}-01`, year: Number(row.month.slice(0, 4)), category: row.category, amount: money(row.amount) } })),
  holdings: HOLDINGS.map((holding) => {
    const fund = FUNDS.find((row) => row.symbol === holding.symbol)!;
    const value = holdingValue(holding);
    return { id: holding.id, values: { account: holding.account, accountName: accountName(ACCOUNTS.find((account) => account.id === holding.account)!), fund: fund.name, symbol: fund.symbol, units: holding.units, price: money(fund.price), value: money(value), cost: money(holding.cost), gain: money(value - holding.cost) } };
  }),
};

export type HomeValues = { address: string; kind: string; built: number; bedrooms: number; bathrooms: number; area: number; lot: string; value: string; estimate: string; low: string; high: string; valueFrom: "sales" | "own"; bought: string; paid: string; downPayment: string; propertyTax: string };
export type HomeSaleValues = { address: string; sold: string; price: string; area: number; perSquareFoot: string; bedrooms: number; bathrooms: number; distance: number };
export type MortgagePaymentValues = { number: number; date: string; year: number; payment: string; interest: string; principal: string; extra: string; balance: string; rate: number; status: "paid" | "scheduled" };
export type BillValues = { payee: string; category: string; account: string; accountName: string; amount: string; cadence: string; day: number; nextDue: string; status: "active" | "cancelled"; flag: string | null; note: string | null };

/* The next day a charge taken on a day of the month falls due, on or after today. */
const nextDue = (day: number, yearly: boolean) => {
  const [year, month, today] = [Number(FAMILY_TODAY.slice(0, 4)), Number(FAMILY_TODAY.slice(5, 7)), Number(FAMILY_TODAY.slice(8))];
  if (yearly) return `${year + 1}-10-${String(day).padStart(2, "0")}`;
  /* A charge taken today is already in the transactions, so its next one is a month on. */
  const next = new Date(Date.UTC(year, month - 1 + (day > today ? 0 : 1), day));
  return next.toISOString().slice(0, 10);
};

/** The home, the mortgage's schedule and the bills, as the app's data starts. */
const SALES_ESTIMATE = estimateFromSales(HOME_SALES, HOME.area);
const paymentRecords = (schedule: typeof MORTGAGE_SCHEDULE): ActionRecord<MortgagePaymentValues>[] =>
  schedule.map((row) => ({ id: row.date, values: { number: row.number, date: row.date, year: Number(row.date.slice(0, 4)), payment: money(row.payment), interest: money(row.interest), principal: money(row.principal), extra: money(row.extra), balance: money(row.balance), rate: row.rate, status: row.status } }));

export const MONEY_OUT_SEED: { home: ActionRecord<HomeValues>[]; "home-sales": ActionRecord<HomeSaleValues>[]; "mortgage-payments": ActionRecord<MortgagePaymentValues>[]; "car-loan-payments": ActionRecord<MortgagePaymentValues>[]; bills: ActionRecord<BillValues>[] } = {
  "home-sales": HOME_SALES.map((sale) => ({ id: sale.id, values: { address: sale.address, sold: sale.sold, price: money(sale.price), area: sale.area, perSquareFoot: money(perSquareFoot(sale)), bedrooms: sale.bedrooms, bathrooms: sale.bathrooms, distance: sale.distance } })),
  "car-loan-payments": paymentRecords(CAR_LOAN_SCHEDULE),
  home: [{ id: "home", values: { estimate: money(SALES_ESTIMATE.value), low: money(SALES_ESTIMATE.low), high: money(SALES_ESTIMATE.high), valueFrom: "sales", address: HOME.address, kind: HOME.kind, built: HOME.built, bedrooms: HOME.bedrooms, bathrooms: HOME.bathrooms, area: HOME.area, lot: HOME.lot, value: money(HOME.value), bought: HOME.bought, paid: money(HOME.paid), downPayment: money(HOME.downPayment), propertyTax: money(HOME.propertyTax) } }],
  "mortgage-payments": paymentRecords(MORTGAGE_SCHEDULE),
  bills: RECURRING.map((bill) => ({ id: bill.id, values: { payee: bill.payee, category: bill.category, account: bill.account, accountName: accountName(ACCOUNTS.find((account) => account.id === bill.account)!), amount: money(bill.amount), cadence: bill.cadence, day: bill.day, nextDue: nextDue(bill.day, bill.cadence === "Yearly"), status: "active", flag: bill.flag?.kind ?? null, note: bill.flag?.note ?? null } })),
};

export type MemberValues = { name: string; role: string; age: number; employer: string | null; jobTitle: string | null; jobSince: number | null; salary: string | null; netPay: string | null; paySchedule: string | null; note: string | null; /** Worked out as the member is read: the next day their pay arrives. */ nextPay?: string | null; /** How the member is drawn wherever they are named: their initials, a pixel character, or a picture kept on the device that chose it. */ avatar: "initials" | "pixel" | "picture" };
/** The family's members, as the app's data starts. */
export const PEOPLE_SEED: { members: ActionRecord<MemberValues>[] } = {
  members: MEMBERS.map((member) => ({ id: member.id, values: { name: member.name, role: member.role, age: member.age, employer: member.job?.employer ?? null, jobTitle: member.job?.title ?? null, jobSince: member.job?.since ?? null, salary: member.job ? money(member.job.salary) : null, netPay: member.job ? money(member.job.netPay) : null, paySchedule: member.job?.schedule ?? null, note: member.note ?? null , avatar: "initials" as const } })),
};

const CAD = { format: "money", currency: "CAD" } as const;
/** A month's figures that follow the records as they stand: all of them, for the month still running. */
const LIVE_MONTH_FIELDS = ["income", "spending", "kept", "cash", "invested", "owed", "home", "netWorth"] as const;
/**
 * Where the month still running stands, from the accounts, the transactions and the home as they are now: a payment
 * made a moment ago is in it, so the month's net worth and the accounts' own sum are one figure, never two.
 */
export function monthFacts(month: string, accounts: readonly AccountValues[], rows: readonly TransactionValues[], home: string): Pick<MonthValues, (typeof LIVE_MONTH_FIELDS)[number]> {
  const held = (kinds: readonly string[]) => accounts.filter((account) => kinds.includes(account.kind)).reduce((sum, account) => sum + toCents(account.balance), 0);
  const income = rows.filter((row) => row.date.startsWith(month) && row.category === "Income").reduce((sum, row) => sum + toCents(row.amount), 0);
  const spending = [...spendingOf(month, rows).values()].reduce((sum, cents) => sum + cents, 0);
  const [cash, invested, owed] = [held(CASH), held(INVESTED), -held(DEBTS)];
  return { income: money(income), spending: money(spending), kept: money(income - spending), cash: money(cash), invested: money(invested), owed: money(owed), home, netWorth: money(cash + invested + toCents(home) - owed) };
}
const valuesOf = async <Values,>(all: (kind: string) => Promise<readonly ActionRecord[]>, kind: string) => ((await all(kind)) as unknown as ActionRecord<Values>[]).map((record) => record.values);

const months = defineEntity<MonthValues>("months", {
  /* The months behind are the record. The one still running is worked out as it is read, from the accounts the person sees. */
  derive: {
    fields: LIVE_MONTH_FIELDS,
    from: async (records, all, { today }) => {
      const running = records.find((record) => record.id === today.slice(0, 7));
      if (!running) return {};
      const [accounts, rows, homes] = await Promise.all([valuesOf<AccountValues>(all, "accounts"), valuesOf<TransactionValues>(all, "transactions"), valuesOf<HomeValues>(all, "home")]);
      return { [running.id]: monthFacts(running.id, accounts, rows, homes[0]?.value ?? running.values.home) };
    },
  },
  one: "month",
  many: "months",
  name: (row) => row.month,
  fields: { month: "Month", date: { label: "Month, as a date", format: "date" }, year: "Year", income: { label: "Money in", ...CAD }, spending: { label: "Money out", ...CAD }, kept: { label: "Kept", ...CAD }, contributed: { label: "Put into investments", ...CAD }, cash: { label: "Cash at month end", ...CAD }, invested: { label: "Invested at month end", ...CAD }, owed: { label: "Owed at month end", ...CAD }, home: { label: "Home value", ...CAD }, netWorth: { label: "Net worth at month end", ...CAD }, partial: "Month still running" },
});
const monthSpending = defineEntity<MonthSpendingValues>("month-spending", {
  /* The months the transactions cover are worked out from them, so a transaction filed elsewhere moves its month with it; the months before are the record. */
  derive: {
    fields: ["amount"],
    from: async (records, all) => {
      const live = records.filter((record) => record.values.month >= LEDGER_START.slice(0, 7));
      if (!live.length) return {};
      const rows = await valuesOf<TransactionValues>(all, "transactions");
      const spent = new Map([...new Set(live.map((record) => record.values.month))].map((month) => [month, spendingOf(month, rows)]));
      return Object.fromEntries(live.map((record) => [record.id, { amount: money(spent.get(record.values.month)!.get(record.values.category) ?? 0) }]));
    },
  },
  one: "month's spending in a category",
  many: "months' spending by category",
  name: (row) => `${row.category}, ${row.month}`,
  fields: { month: "Month", date: { label: "Month, as a date", format: "date" }, year: "Year", category: "Category", amount: { label: "Spent", ...CAD } },
});
const holdings = defineEntity<HoldingValues>("holdings", {
  one: "holding",
  many: "holdings",
  name: (row) => `${row.symbol} in ${row.accountName}`,
  fields: { account: { label: "Account id", hidden: true }, accountName: "Account", fund: "Fund", symbol: "Symbol", units: { label: "Units", format: "number" }, price: { label: "Unit price", ...CAD }, value: { label: "Value", ...CAD }, cost: { label: "Cost", ...CAD }, gain: { label: "Gain", ...CAD } },
});

/** Each member by id, as a card and a reply name them. */
const MEMBER_NAMES: Record<string, string> = Object.fromEntries(MEMBERS.map((member) => [member.id, member.name.split(" ")[0]]));

/**
 * What an account says about itself that is worked out, not kept: read with
 * it by the page, Rift AI and an agent alike, and never written. `access` is
 * the one the kind's `derive` does not work out: it turns on who is reading,
 * so the server lays it on as it reads (server.ts), and naming it here keeps
 * it out of what is written all the same.
 */
export const DERIVED_ACCOUNT_FIELDS = ["access", "paymentDue", "minimumPayment", "renews", "depositDetails"] as const;

const accounts = defineEntity<AccountValues>("accounts", {
  derive: { fields: DERIVED_ACCOUNT_FIELDS, from: (records, _all, { today }) => Object.fromEntries(records.map((record) => [record.id, accountFacts(record.id, record.values, today)])) },
  page: (id) => `${FAMILY_PATH}/accounts/${id}`,
  one: "account",
  many: "accounts",
  name: (account) => account.name,
  fields: {
    name: "Name",
    institution: "Held at",
    kind: "Type",
    owners: "Owners",
    ownerIds: { label: "Owner ids", hidden: true },
    beneficiary: { label: "Held for", options: { vanessa: "Vanessa", kurt: "Kurt", mia: "Mia", mark: "Mark" } },
    last4: "Ends in",
    balance: { label: "Balance", format: "money", currency: "CAD" },
    /* Worked out from who it is for, never asked: not on the receipt of an account just opened. */
    access: { label: "Your access", options: { control: "You control it", view: "View only" }, derived: true },
    cardDailyLimit: { label: "Card daily limit", format: "money", currency: "CAD" },
    cardMonthlyLimit: { label: "Card monthly limit", format: "money", currency: "CAD" },
    cardLocked: { label: "Card locked" },
    creditLimit: { label: "Credit limit", format: "money", currency: "CAD" },
    rate: { label: "Rate", format: (value) => `${String(value)}%` },
    sendLimit: { label: "Most in one payment", format: "money", currency: "CAD", derived: true },
    admins: { label: "Admins", options: MEMBER_NAMES, derived: true },
    viewers: { label: "Viewers", options: MEMBER_NAMES, derived: true },
    paymentDue: { label: "Payment due", format: "date" },
    minimumPayment: { label: "Least it takes", format: "money", currency: "CAD" },
    renews: { label: "Term renews", format: "date" },
    depositDetails: { label: "Direct deposit details" },
    order: { label: "Place in the list", format: "number", derived: true },
  },
});

const documents = defineEntity<DocumentValues>("documents", {
  page: (id) => `${FAMILY_PATH}/documents?beside=${encodeURIComponent(`documents:${id}`)}`,
  one: "document",
  many: "documents",
  name: (row) => (row.accountName ? `${row.name}, ${row.accountName}` : `${row.name}, ${row.issuer}`),
  fields: { name: "Document", kind: "Type", account: { label: "Account id", hidden: true }, accountName: "Account", owner: "Whose", issuer: "From", period: "Covers", from: { label: "From", format: "date" }, to: { label: "To", format: "date" }, issued: { label: "Issued or due", format: "date" }, status: { label: "Status", options: { ready: "Ready", expected: "Expected" } }, amount: { label: "Amount", format: "money", currency: "CAD" } },
});

const recipients = defineEntity<RecipientValues>("recipients", {
  page: (id) => `${FAMILY_PATH}/move/recipients?beside=${encodeURIComponent(`recipients:${id}`)}`,
  one: "recipient",
  many: "recipients",
  name: (row) => row.name,
  fields: { name: "Name", relation: "What for", contact: "Email or phone", lastPaid: { label: "Last paid", format: "date" } },
});

const schedules = defineEntity<ScheduleValues>("schedules", {
  page: (id) => `${FAMILY_PATH}/move/scheduled?beside=${encodeURIComponent(`schedules:${id}`)}`,
  one: "scheduled transfer",
  many: "scheduled transfers",
  name: (row) => row.name,
  fields: { name: "Name", from: { label: "From account id", hidden: true }, fromName: "From", to: { label: "To account id", hidden: true }, recipient: { label: "To recipient id", hidden: true }, toName: "To", amount: { label: "Amount", format: "money", currency: "CAD" }, cadence: "Repeats", next: { label: "Next", format: "date" }, last: { label: "Last sent", format: "date" }, status: { label: "Status", options: { active: "Active", paused: "Paused", cancelled: "Cancelled" } } },
});
const CADENCES = [{ value: "Once", label: "Once, on its date" }, { value: "Weekly", label: "Weekly" }, { value: "Every two weeks", label: "Every two weeks" }, { value: "Monthly", label: "Monthly" }] as const;
const notRunning = (schedule: ScheduleValues) => (schedule.status === "cancelled" ? "cancelled" : null);

const transactions = defineEntity<TransactionValues>("transactions", {
  /* Whose account each is on, from the accounts as they stand: an account connected or opened since is named too. */
  derive: {
    fields: ["owners"],
    from: async (records, all) => {
      const whose = new Map(((await all("accounts")) as unknown as ActionRecord<AccountValues>[]).map((account) => [account.id, account.values.owners]));
      return Object.fromEntries(records.flatMap((record) => (whose.has(record.values.account) ? [[record.id, { owners: whose.get(record.values.account)! }]] : [])));
    },
  },
  page: (id) => `${FAMILY_PATH}/accounts/transactions?beside=${encodeURIComponent(`transactions:${id}`)}`,
  one: "transaction",
  many: "transactions",
  name: (row) => `${row.payee}, ${new Date(`${row.date}T00:00:00Z`).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" })}`,
  nextId: (ids) => `txn-${String(ids.length + 1).padStart(4, "0")}`,
  fields: {
    date: { label: "Date", format: "date" },
    account: { label: "Account id", hidden: true },
    accountName: "Account",
    owners: { label: "Whose account", derived: true },
    payee: "To or from",
    category: "Category",
    amount: { label: "Amount", format: "money", currency: "CAD" },
    method: "Method",
    bill: { label: "Bill id", hidden: true },
    note: "Memo",
  },
});

/** The day of the month a credit card's payment is due. */
export const CARD_DUE_DAY = 24;
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** An account's worked-out facts, from the account as it stands on a day. */
export function accountFacts(id: string, values: AccountValues, today = FAMILY_TODAY): Pick<AccountValues, "paymentDue" | "minimumPayment" | "renews" | "depositDetails"> {
  const owed = values.kind === "credit card" ? Math.max(0, -Math.round(Number(values.balance) * 100)) : 0;
  const thisMonth = `${today.slice(0, 8)}${CARD_DUE_DAY}`;
  return {
    paymentDue: values.kind === "credit card" ? (thisMonth > today ? thisMonth : `${addDays(`${today.slice(0, 8)}28`, 7).slice(0, 8)}${CARD_DUE_DAY}`) : null,
    /* The greater of $10 and 3% of what is owed, and never more than is owed. */
    minimumPayment: values.kind === "credit card" ? money(Math.min(owed, Math.max(1000, Math.round(owed * 0.03)))) : null,
    renews: ACCOUNTS.find((account) => account.id === id)?.renews ?? null,
    /* As a void cheque gives it: transit, institution and account number. The numbers are invented. */
    depositDetails: values.institution === INSTITUTIONS.hearth.name && CASH.includes(values.kind) && values.last4 ? `Transit 00412, institution 621, account 100${values.last4}` : null,
  };
}

/** A parent's next payday: every second Friday on from the last pay the transactions show. */
export function nextPayday(employer: string | null, pays: readonly { payee: string; date: string }[], today = FAMILY_TODAY): string | null {
  const last = employer ? pays.filter((row) => row.payee.startsWith(employer)).map((row) => row.date).sort().at(-1) : undefined;
  if (!last) return null;
  let next = addDays(last, 14);
  while (next <= today) next = addDays(next, 14);
  return next;
}

/** What a month spent by category, from its transactions: purchases and bills, never a move between the family's own accounts. */
export function spendingOf(month: string, rows: readonly TransactionValues[]): Map<string, number> {
  const spent = new Map<string, number>();
  for (const row of rows) {
    const cents = Math.round(Number(row.amount) * 100);
    if (row.date.startsWith(month) && cents < 0 && row.method !== "Transfer" && (SPEND_CATEGORIES as readonly string[]).includes(row.category)) spent.set(row.category, (spent.get(row.category) ?? 0) - cents);
  }
  return spent;
}

/** Who may change an account and who may only see it: what a parent set, else the household's rule (a child's account is its parents' to run and the child's to see). */
export function accessLists(account: Pick<AccountValues, "ownerIds" | "beneficiary"> & Partial<Pick<AccountValues, "admins" | "viewers">>): { admins: MemberId[]; viewers: MemberId[] } {
  if (account.admins) return { admins: [...account.admins], viewers: [...(account.viewers ?? [])] };
  const who = (level: "control" | "view") => MEMBERS.filter((member) => accessOf({ owners: account.ownerIds, beneficiary: account.beneficiary ?? undefined }, member.id) === level).map((member) => member.id);
  return { admins: who("control"), viewers: who("view") };
}

/* Why money cannot leave an account, or null when it can. */
const cannotPay = (account: AccountValues) => (account.access !== "control" ? "view only for you" : !CASH.includes(account.kind) ? `not an account money is sent from (${account.kind})` : null);
/* An account at another bank is read here and managed there (owner, 2026-12-26), so the way to bring its money in is said: sent from that bank, to a Rift account's own details. */
const notRift = (account: AccountValues) => cannotPay(account) ?? (account.institution !== INSTITUTIONS.hearth.name ? `held at ${account.institution}, which Rift reads and cannot move money at: send it from ${account.institution} itself, to a Rift account’s direct deposit details` : null);
const noCard = (account: AccountValues) => (account.access !== "control" ? "view only for you" : account.cardLocked === null ? "has no card that Rift issued" : null);
const childs = (account: Pick<AccountValues, "ownerIds">) => account.ownerIds.some((owner) => memberById(owner)?.role === "child");
/* The most a Rift card may be set to spend: a child's is kept small, an adult's goes as far as a card just issued does. */
const CARD_BOUNDS = { child: { daily: "500.00", monthly: "5000.00" }, adult: { daily: "5000.00", monthly: "25000.00" } } as const;
const cardBound = (limit: "daily" | "monthly") => (values: Record<string, unknown>) => CARD_BOUNDS[childs(values as unknown as AccountValues) ? "child" : "adult"][limit];
const row = (account: ActionRecord<AccountValues>, today: string, payee: string, category: Category, cents: number, method: string): TransactionValues => ({ date: today, account: account.id, accountName: account.values.name, payee, category, amount: money(cents), method, bill: null });

/* A due date moved on by one cycle: a month, or a year. */
const cycleOn = (date: string, cadence: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const next = cadence === "Yearly" ? new Date(Date.UTC(year + 1, month - 1, day)) : new Date(Date.UTC(year, month, Math.min(day, 28)));
  return next.toISOString().slice(0, 10);
};

/* Why a payment is more than its Rift account allows in one go, or null. */
/** An amount as a card and a refusal write it: "$3,000.00". */
const dollarsOf = (amount: string) => Number(amount).toLocaleString("en-CA", { style: "currency", currency: "CAD" }).replace(/^CA/, "");
const overLimit = (account: AccountValues | undefined, cents: number) => (account?.sendLimit && cents > toCents(account.sendLimit) ? `This account sends at most ${dollarsOf(account.sendLimit)} in one payment. Its limit is changed under Account limits.` : null);
/* Why a payment onto a card or a loan is more than it takes, or null: nothing is paid past what is owed. */
const overpaid = (account: AccountValues, cents: number) => {
  if (!DEBTS.includes(account.kind)) return null;
  const owed = Math.max(0, -toCents(account.balance));
  return cents <= owed ? null : owed === 0 ? `${account.name} owes nothing, so there is nothing to pay onto it.` : `${account.name} owes ${dollarsOf(money(owed))}: that is the most that can be paid onto it.`;
};
/* The two loans with a schedule of their own, by the id the account and its bill share: the kind that holds each one's payments. */
const LOAN_SCHEDULES: Readonly<Record<string, string>> = { mortgage: "mortgage-payments", "car-loan": "car-loan-payments" };
const byDate = (rows: readonly ActionRecord<MortgagePaymentValues>[]) => [...rows].sort((a, b) => a.values.date.localeCompare(b.values.date));
/* A loan's next payment still to come, and its last one made. */
const nextPayment = (rows: readonly ActionRecord<MortgagePaymentValues>[]) => byDate(rows).find((row) => row.values.status === "scheduled" && toCents(row.values.payment) > 0);
const lastPayment = (rows: readonly ActionRecord<MortgagePaymentValues>[]) => byDate(rows).filter((row) => row.values.status === "paid").at(-1);
/* A lump sum onto a loan goes on its last payment made, so the schedule's "owed after it" falls with the account's balance and every payment to come is worked out from there. */
const lumpSum = (loan: string, cents: number, all: <Other>(entity: string) => readonly ActionRecord<Other>[]): AlsoChange[] => {
  const kind = LOAN_SCHEDULES[loan];
  const last = kind ? lastPayment(all<MortgagePaymentValues>(kind)) : undefined;
  return last ? [{ entity: kind, id: last.id, set: { extra: money(toCents(last.values.extra) + cents) } }] : [];
};

/* Why the person asking is not the one to change a scheduled transfer, or null: it is run by whoever controls the account it leaves. */
const notTheirs = (schedules: readonly ActionRecord<ScheduleValues>[], accounts: readonly ActionRecord<AccountValues>[], person?: ActingPerson) => {
  const held = schedules.find((schedule) => accounts.find((account) => account.id === schedule.values.from)?.values.access !== "control");
  if (!held) return null;
  return memberAsking(person).role === "child"
    ? `${held.values.name} is a parent’s to change: ask ${PARENT_NAMES}. You can see how much it sends and when it is next sent.`
    : `${held.values.name} leaves ${held.values.fromName}, which is view only for you: whoever controls that account changes it.`;
};
/* What stands in the way of a scheduled transfer as it would be: where it leaves, and the one place it goes. */
const scheduleProblem = (plan: { from: string; to: string | null; recipient: string | null; amount: string }, accounts: readonly ActionRecord<AccountValues>[]) => {
  const source = accounts.find((account) => account.id === plan.from);
  const why = source && notRift(source.values);
  if (plan.to && plan.recipient) return "A scheduled transfer goes to one place: one of the family’s accounts, or a saved recipient, not both.";
  if (plan.from === plan.to) return "Pick a different account to send it to: it cannot go to the same account it leaves.";
  if (why) return `A transfer is scheduled from a Rift chequing or savings account, and ${source.values.name} is ${why}.`;
  if (plan.recipient && toCents(plan.amount) > railOf("e-transfer").limit!) return `It reaches a recipient by Interac e-Transfer, which sends at most ${dollarsOf(money(railOf("e-transfer").limit!))} at a time.`;
  return overLimit(source?.values, toCents(plan.amount));
};

/* An account's admins and viewers once some of the family are given a level of access, or none: the rest stay as they were, in the family's own order. */
const accessAfter = (account: Pick<AccountValues, "ownerIds" | "beneficiary" | "admins" | "viewers">, people: readonly string[], level: string): { admins: MemberId[]; viewers: MemberId[] } => {
  const now = accessLists(account);
  const kept = (list: readonly MemberId[], joins: boolean) => MEMBERS.map((member) => member.id).filter((id) => (people.includes(id) ? joins : list.includes(id)));
  return { admins: kept(now.admins, level === "admin"), viewers: kept(now.viewers, level === "viewer") };
};
const namesOf = (ids: readonly string[]) => ids.map((id) => first(id as MemberId)).join(" and ");

const riftOnly = (account: AccountValues) => (account.access !== "control" ? "view only for you" : account.institution !== INSTITUTIONS.hearth.name ? "held at another bank, where it is managed" : null);
const PEOPLE = MEMBERS.map((member) => ({ value: member.id, label: member.name.split(" ")[0] }));

const MEMO = { kind: "text", label: "Memo", description: "A few words that go with it and show on the transaction: what it is for.", maxLength: 80, singleLine: true, optional: true } as const;
const AMOUNT = { kind: "amount", label: "Amount", description: "How much, in Canadian dollars.", min: "0.01", max: (values: Record<string, unknown>) => String(values.balance) } as const;

export const money_ = defineFeature({
  id: "accounts",
  label: "Accounts",
  icon: "account_balance",
  path: `${FAMILY_PATH}/accounts`,
  about: `Every account the Bennett family holds: those at Rift, which is this bank, and those connected from other banks. Today is ${FAMILY_TODAY}. A parent controls their own, the joint and the children's accounts, and can only view their partner's; a child sees their own and changes nothing. Money is sent only from a Rift account: an account at another bank is read here, and its money is moved at that bank.`,
  records: [accounts, transactions, recipients, schedules, documents],
  prompts: [
    { say: "Move $50 to Mia’s savings", action: "move-money", records: ["family"], params: { to: "mia-savings", amount: "50.00" } },
    { say: "Lock Mia’s card", action: "lock-card", records: ["mia-chequing"] },
    { say: "Pause Mia’s allowance", action: "pause-schedule", records: ["allowance"] },
    { say: "Raise Mia’s daily limit to $60", action: "set-card-limits", records: ["mia-chequing"], params: { cardDailyLimit: "60.00" } },
  ],
  actions: [
    accounts.action({
      id: "move-money",
      label: "Move money",
      description: "Moves money today from one of the family's Rift chequing or savings accounts to another of their accounts, at Rift or at a connected bank: a transfer, a top-up of a child's account, a payment onto a card or a loan (never more than it owes; onto the mortgage or the car loan it is a lump sum that its schedule follows), a contribution to an RRSP, TFSA or RESP. Acts on the account the money leaves. For a later date, use schedule-transfer with Once.",
      done: "moved",
      wording: { title: (name) => `Move money from ${name}`, done: (name) => `Money moved from ${name}`, record: "From which account?" },
      icon: "swap_horiz",
      effect: "Leaves this account and arrives in the other at once between Rift accounts, or in 1 to 2 business days to or from another bank.",
      impact: "high",
      single: true,
      params: { to: { kind: "record", entity: "accounts", label: "To", description: "The account the money goes to." }, amount: AMOUNT, note: MEMO },
      reads: ["transactions", "mortgage-payments", "car-loan-payments"],
      skip: notRift,
      check: ({ records, params, all }) => {
        if (records[0]?.id === params.to) return "Pick a different account to move it to.";
        const to = all<AccountValues>("accounts").find((account) => account.id === params.to);
        return (to ? overpaid(to.values, toCents(params.amount)) : null) ?? overLimit(records[0]?.values, toCents(params.amount));
      },
      apply: (account, { amount }) => ({ balance: money(toCents(account.balance) - toCents(amount)) }),
      also: ({ records: [from], params, all, today }) => {
        const to = all<AccountValues>("accounts").find((account) => account.id === params.to)!;
        const cents = toCents(params.amount);
        return [
          ...lumpSum(to.id, cents, all),
          { entity: "accounts", id: to.id, set: { balance: money(toCents(to.values.balance) + cents) } },
          { entity: "transactions", create: { ...row(from, today, `To ${to.values.name}`, "Transfer", -cents, "Transfer"), note: params.note ?? null } },
          { entity: "transactions", create: { ...row(to, today, `From ${from.values.name}`, "Transfer", cents, "Transfer"), note: params.note ?? null } },
        ];
      },
    }),
    accounts.action({
      id: "send-money",
      label: "Send money",
      description: "Sends money from a Rift account to a saved recipient outside the family, by Interac e-Transfer (to their email or phone, up to $3,000) or PayPal (up to $5,000). Acts on the Rift account it leaves. Use send-wire for a wire.",
      done: "sent from",
      wording: { title: (name) => `Send money from ${name}`, done: (name) => `Money sent from ${name}`, record: "From which account?" },
      icon: "send",
      effect: "An e-Transfer arrives within 30 minutes and can be cancelled until it is deposited.",
      impact: "high",
      single: true,
      params: {
        rail: { kind: "choice", label: "Send by", description: "How it is sent.", options: [{ value: "e-transfer", label: "Interac e-Transfer" }, { value: "paypal", label: "PayPal" }] },
        to: { kind: "record", entity: "recipients", label: "To", description: "The recipient it is for, one of those the family has saved. Add one first with add-recipient if they are new." },
        amount: AMOUNT,
        note: MEMO,
      },
      defaults: () => ({ rail: "e-transfer" }),
      reads: ["transactions", "recipients"],
      skip: notRift,
      check: ({ records, params }) => (toCents(params.amount) > railOf(params.rail).limit! ? `${railOf(params.rail).name} sends at most ${dollarsOf(money(railOf(params.rail).limit!))} at a time.` : overLimit(records[0]?.values, toCents(params.amount))),
      apply: (account, { amount }) => ({ balance: money(toCents(account.balance) - toCents(amount)) }),
      also: ({ records: [from], params, all, today }) => {
        const to = all<RecipientValues>("recipients").find((row) => row.id === params.to)!;
        return [
          { entity: "transactions", create: { ...row(from, today, to.values.name, "Transfer", -toCents(params.amount), params.rail === "paypal" ? "PayPal" : "e-Transfer"), note: params.note ?? null } },
          { entity: "recipients", id: to.id, set: { lastPaid: today } },
        ];
      },
    }),
    accounts.action({
      id: "send-wire",
      label: "Send a wire",
      description: "Wires money from a Rift account to a bank account anywhere, up to $50,000, for a $15 fee. Acts on the Rift account it leaves.",
      done: "wired from",
      wording: { title: (name) => `Send a wire from ${name}`, done: (name) => `Wire sent from ${name}`, record: "From which account?" },
      icon: "public",
      effect: "Costs $15.00. Arrives the same day when sent by 3 pm Eastern, or in 2 to 4 days abroad.",
      impact: "high",
      undo: { irreversible: "A wire cannot be taken back once it is sent." },
      single: true,
      params: {
        to: { kind: "text", label: "To", description: "Who it is for, by name.", maxLength: 60, singleLine: true },
        amount: { ...AMOUNT, max: (values: Record<string, unknown>) => money(Math.min(railOf("wire").limit!, toCents(String(values.balance)) - railOf("wire").fee)) },
      },
      reads: ["transactions"],
      skip: notRift,
      apply: (account, { amount }) => ({ balance: money(toCents(account.balance) - toCents(amount) - railOf("wire").fee) }),
      also: ({ records: [from], params, today }) => [
        { entity: "transactions", create: row(from, today, params.to, "Transfer", -toCents(params.amount), "Wire") },
        { entity: "transactions", create: row(from, today, "Wire fee", "Transfer", -railOf("wire").fee, "Wire") },
      ],
    }),
    accounts.action({
      id: "set-card-limits",
      label: "Set card limits",
      description: "Changes what a Rift debit card may spend in a day and in a month: a child's card, or an adult's own. Only someone who controls the account can. A child's card goes up to $500 a day and $5,000 a month, an adult's to $5,000 and $25,000. Anything left out stays as it is.",
      done: "limits changed",
      icon: "tune",
      impact: "medium",
      category: "Cards",
      params: {
        cardDailyLimit: { kind: "amount", label: "Daily limit", description: "The most the card spends in a day.", min: "0.00", max: cardBound("daily") },
        cardMonthlyLimit: { kind: "amount", label: "Monthly limit", description: "The most the card spends in a calendar month.", min: "0.00", max: cardBound("monthly") },
      },
      skip: noCard,
      check: ({ params }) => (toCents(params.cardDailyLimit) > toCents(params.cardMonthlyLimit) ? "The daily limit cannot be more than the monthly limit." : null),
      apply: (_account, params) => params,
    }),
    accounts.action({
      id: "lock-card",
      label: "Lock card",
      description: "Locks a Rift debit card, a child's or an adult's own, so every purchase is refused until someone who controls the account unlocks it. The account and its balance are untouched.",
      done: "card locked",
      /* "Her card" is one card: aimed at two accounts, the person is asked which. */
      wording: { thing: { one: "card", many: "cards" } },
      icon: "lock",
      impact: "medium",
      category: "Cards",
      skip: (account) => noCard(account) ?? (account.cardLocked ? "already locked" : null),
      apply: () => ({ cardLocked: true }),
    }),
    accounts.action({
      id: "unlock-card",
      label: "Unlock card",
      description: "Unlocks a Rift debit card that was locked, so it can be used again.",
      done: "card unlocked",
      /* "Her card" is one card: aimed at two accounts, the person is asked which. */
      wording: { thing: { one: "card", many: "cards" } },
      icon: "lock_open",
      impact: "medium",
      category: "Cards",
      skip: (account) => noCard(account) ?? (account.cardLocked ? null : "not locked"),
      apply: () => ({ cardLocked: false }),
    }),
    accounts.action({
      id: "rename-account",
      label: "Rename account",
      description: "Gives an account the nickname the family knows it by, such as \"Vacation fund\". Its bank and its number stay as they are.",
      done: "renamed",
      icon: "edit",
      impact: "low",
      single: true,
      params: { name: { kind: "text", label: "Nickname", description: "What the family calls it.", maxLength: 40, singleLine: true } },
      skip: (account) => (account.access !== "control" ? "view only for you" : null),
      check: ({ records, params, all }) => {
        const other = named(all<AccountValues>("accounts"), params.name, (account) => account.name, records[0]?.id);
        return other ? `There is already an account called ${other.values.name}, held at ${other.values.institution}. Pick a nickname that tells them apart.` : null;
      },
      apply: (_account, { name }) => ({ name }),
    }),
    accounts.action({
      id: "reorder-account",
      label: "Move account",
      description: "Moves an account to another place in the family's list of accounts: 1 is the top. The accounts between move over by one.",
      done: "moved in the list",
      icon: "swap_vert",
      impact: "low",
      single: true,
      params: { position: { kind: "number", label: "Place", description: "Its new place in the list, counting from 1 at the top.", min: 1, max: 200 } },
      apply: (_account, { position }) => ({ order: position }),
      also: ({ records: [moved], params, all }) => {
        const rest = all<AccountValues>("accounts").filter((account) => account.id !== moved.id).sort((a, b) => a.values.order - b.values.order);
        const list = [...rest.slice(0, params.position - 1), moved, ...rest.slice(params.position - 1)];
        return list.flatMap((account, index) => (account.id === moved.id || account.values.order === index + 1 ? [] : [{ entity: "accounts", id: account.id, set: { order: index + 1 } }]));
      },
    }),
    accounts.action({
      id: "connect-account",
      label: "Connect an account",
      description: "Connects an account the family holds at another Canadian bank, so its balance shows beside the rest. It reads the account and moves nothing. `found` names the account by its bank.",
      done: "connected",
      icon: "add_link",
      effect: "Rift reads its balance and its transactions. It cannot move money at the other bank.",
      impact: "medium",
      category: "Connections",
      params: {
        found: { kind: "choice", label: "Account", description: "The account to connect, of those its bank reports.", options: CONNECTABLE.map((account) => ({ value: account.id, label: `${INSTITUTIONS[account.institution].name}: ${account.name} ••${account.last4}` })) },
        owner: { kind: "choice", label: "Whose it is", description: "The own account of the parent connecting it, or one both parents hold jointly.", options: [{ value: "mine", label: "Mine" }, { value: "joint", label: "Joint, both parents" }] },
      },
      defaults: () => ({ owner: "mine" }),
      check: ({ params, all, person }) => {
        const account = CONNECTABLE.find((row) => row.id === params.found);
        const there = account && all<AccountValues>("accounts").find((row) => row.values.institution === INSTITUTIONS[account.institution].name && row.values.last4 === account.last4);
        return parentsOnly(person, "Connecting an account from another bank", "You can see your own accounts and what is in them.") ?? (there ? `That account is already connected: it is ${there.values.name} in the family’s list.` : null);
      },
      create: ({ found, owner }, { all, person }) => {
        const account = CONNECTABLE.find((row) => row.id === found)!;
        /* It is the parent's who connects it, whichever of them that is. */
        const owners: MemberId[] = owner === "joint" ? [...PARENT_IDS] : [memberAsking(person).id];
        return {
          name: accountName({ name: account.name, owners }),
          institution: INSTITUTIONS[account.institution].name,
          kind: account.kind,
          owners: owners.map(first).join(" and "),
          ownerIds: owners,
          beneficiary: null,
          last4: account.last4,
          balance: money(account.balance),
          access: "control",
          cardDailyLimit: null,
          cardMonthlyLimit: null,
          cardLocked: null,
          creditLimit: account.limit ? money(account.limit) : null,
          rate: account.rate ?? null,
          sendLimit: null,
          ...accessLists({ ownerIds: owners, beneficiary: null }),
          order: all("accounts").length + 1,
        };
      },
    }),
    accounts.action({
      id: "set-account-limits",
      label: "Account limits",
      description: "Changes the most a Rift account may send in one payment: a transfer, an e-Transfer, a wire or a bill. Only for an account held at Rift that the person controls. A lower limit on a child's account keeps a slip small.",
      done: "limit changed",
      icon: "speed",
      impact: "medium",
      single: true,
      effect: "A payment over the limit is refused until the limit is raised.",
      params: { sendLimit: { kind: "amount", label: "Most in one payment", description: "The largest single payment the account sends.", min: "1.00", max: "50000.00" } },
      skip: (account) => riftOnly(account) ?? (CASH.includes(account.kind) ? null : "not an account money is sent from"),
      apply: (_account, { sendLimit }) => ({ sendLimit }),
    }),
    accounts.action({
      id: "set-account-access",
      label: "Change who has access",
      description: "Gives one or more of the family a level of access to a Rift account, or takes it away: admin (may move money and change the account, parents only), viewer (sees its balance and transactions and changes nothing), or none. Only the people named change: everyone else keeps the access they have, so a list is added to and taken from, never replaced. \"Take me off\" names the person asking. An owner always sees their own account, and an account always keeps one admin.",
      done: "access changed",
      icon: "group",
      impact: "high",
      single: true,
      effect: "An admin can move money and change the account. A viewer sees its balance and transactions and can change nothing. Everyone not named keeps the access they have.",
      params: {
        people: { kind: "choice", multiple: true, label: "Who", description: "The members of the family whose access changes. \"Me\" is the person asking.", options: PEOPLE },
        level: { kind: "choice", label: "Access", description: "What they may do with the account from now on.", options: [{ value: "admin", label: "Admin: can change it" }, { value: "viewer", label: "Viewer: sees it only" }, { value: "none", label: "No access" }] },
      },
      skip: riftOnly,
      check: ({ records: [account], params, person }) => {
        if (!account) return null;
        const me = memberAsking(person).id;
        const children = params.people.filter((id) => memberById(id)?.role === "child");
        if (params.level === "admin" && children.length) return `Only a parent can be an admin: ${namesOf(children)} can be a viewer.`;
        /* An owner keeps sight of what is theirs, and a child of the account held in their name. */
        const owners = params.people.filter((id) => account.values.ownerIds.includes(id as MemberId));
        if (params.level === "none" && owners.length) return `${namesOf(owners)} ${owners.length === 1 ? "owns" : "own"} ${account.values.name} and always ${owners.length === 1 ? "sees" : "see"} it: an owner can be made a viewer, never taken off.`;
        if (!accessAfter(account.values, params.people, params.level).admins.length) {
          const others = PARENT_IDS.filter((id) => !params.people.includes(id));
          return `${params.people.includes(me) ? "That would leave you" : "That would leave the account"} with no admin, and nobody could change ${account.values.name} again. ${others.length ? `Make ${namesOf(others)} an admin first, then ${params.people.includes(me) ? "you can step back" : "this can be done"}.` : "Keep one parent as an admin."}`;
        }
        return null;
      },
      apply: (account, { people, level }) => accessAfter(account, people, level),
    }),
    accounts.action({
      id: "add-card",
      label: "Add a card",
      description: "Issues a Rift debit card on a Rift chequing or savings account that has none, such as one just opened, with a daily and a monthly spending limit. The card can be locked and its limits changed afterwards.",
      done: "card added",
      icon: "add_card",
      impact: "medium",
      single: true,
      effect: "A virtual card works at once. The plastic card arrives by mail in 5 to 7 business days.",
      params: {
        cardDailyLimit: { kind: "amount", label: "Daily limit", description: "The most the card spends in a day.", min: "0.00", max: "5000.00" },
        cardMonthlyLimit: { kind: "amount", label: "Monthly limit", description: "The most the card spends in a calendar month.", min: "0.00", max: "25000.00" },
      },
      defaults: () => ({ cardDailyLimit: "1000.00", cardMonthlyLimit: "5000.00" }),
      skip: (account) => riftOnly(account) ?? (!CASH.includes(account.kind) ? "not a chequing or savings account" : account.cardLocked !== null ? "already has a card" : null),
      check: ({ params }) => (toCents(params.cardDailyLimit) > toCents(params.cardMonthlyLimit) ? "The daily limit cannot be more than the monthly limit." : null),
      apply: (_account, { cardDailyLimit, cardMonthlyLimit }) => ({ cardDailyLimit, cardMonthlyLimit, cardLocked: false }),
    }),
    accounts.action({
      id: "close-account",
      label: "Close account",
      description: "Closes a Rift chequing or savings account that holds nothing, for good: its card stops working and any transfer scheduled into or out of it ends. Move its money out first. Only for an account held at Rift that the person controls.",
      done: "closed",
      icon: "delete",
      impact: "high",
      destructive: true,
      single: true,
      effect: "The account leaves the family's list, its card stops working and its scheduled transfers end. Its past statements stay under Documents.",
      reads: ["schedules"],
      skip: (account) => riftOnly(account) ?? (!CASH.includes(account.kind) ? "not a chequing or savings account" : toCents(account.balance) !== 0 ? `still holding ${dollarsOf(account.balance)}: move it out first` : null),
      remove: true,
      also: ({ records, all }) =>
        all<ScheduleValues>("schedules")
          .filter((row) => records.some((account) => account.id === row.values.from || account.id === row.values.to))
          .map((row) => ({ entity: "schedules", id: row.id, remove: true as const })),
    }),
    accounts.action({
      id: "open-account",
      label: "Open an account",
      description: "Opens a new chequing or savings account at Rift, for the person, jointly with their partner, or for one of the children with both parents in control. It opens empty: money is added from another Rift account.",
      done: "opened",
      icon: "add_circle",
      impact: "medium",
      category: "Accounts",
      effect: "It opens with nothing in it and no fee. A chequing account can have a card added.",
      params: {
        kind: { kind: "choice", label: "Type", description: "Chequing for day-to-day money, savings for money set aside.", options: [{ value: "chequing", label: "Chequing" }, { value: "savings", label: "Savings, 2.25%" }] },
        holder: { kind: "choice", label: "Who it is for", description: "The parent asking alone, both parents jointly, or a child with both parents in control.", options: [{ value: "mine", label: "Me" }, { value: "joint", label: "Joint, both parents" }, { value: "mia", label: "Mia" }, { value: "mark", label: "Mark" }] },
        nickname: { kind: "text", label: "Nickname", description: "What the family calls it: Vacation, Hockey fees.", maxLength: 30, singleLine: true },
      },
      defaults: () => ({ kind: "savings", holder: "mine" }),
      check: ({ params, all, person }) => {
        const other = named(all<AccountValues>("accounts"), params.nickname, (account) => account.name);
        return parentsOnly(person, "Opening an account", "You can see your own accounts and what is in them.") ?? (other ? `There is already an account called ${other.values.name}, held at ${other.values.institution}. Pick a nickname that tells them apart.` : null);
      },
      create: ({ kind, holder, nickname }, { all, person }) => {
        const child = holder === "mia" || holder === "mark";
        /* "Me" is whichever parent is asking: Kurt's new account is Kurt's. */
        const owners: MemberId[] = child ? [holder] : holder === "joint" ? [...PARENT_IDS] : [memberAsking(person).id];
        const count = all("accounts").length;
        return {
          name: nickname,
          institution: INSTITUTIONS.hearth.name,
          kind,
          owners: owners.map(first).join(" and "),
          ownerIds: owners,
          beneficiary: null,
          last4: String(1000 + ((count * 2371) % 9000)),
          balance: "0.00",
          access: "control",
          cardDailyLimit: null,
          cardMonthlyLimit: null,
          cardLocked: null,
          creditLimit: null,
          rate: kind === "savings" ? 2.25 : null,
          sendLimit: child ? "100.00" : "10000.00",
          ...accessLists({ ownerIds: owners, beneficiary: null }),
          order: count + 1,
        };
      },
    }),
    accounts.action({
      id: "buy-investment",
      label: "Buy an investment",
      description: "Buys a fund or a share, by its Toronto ticker, into the Rift Invest TFSA with money from a Rift chequing or savings account. Acts on the Rift account the money leaves. Part of a share can be bought, so any dollar amount works. Prices are samples, not live quotes.",
      done: "bought an investment from",
      wording: { title: (name) => `Buy an investment from ${name}`, done: (name) => `Investment bought from ${name}`, record: "From which account?" },
      icon: "trending_up",
      effect: "The order fills at the price shown, with no commission. The money leaves the account today.",
      impact: "high",
      single: true,
      params: {
        symbol: { kind: "choice", label: "Investment", description: "The fund or share to buy.", options: TICKERS.map((row) => ({ value: row.symbol, label: `${row.symbol}: ${row.name}, $${row.price}` })) },
        amount: AMOUNT,
      },
      reads: ["holdings", "transactions"],
      skip: notRift,
      check: ({ records, params, all }) => {
        const invest = all<AccountValues>("accounts").find((account) => account.id === INVEST_ACCOUNT);
        return invest?.values.access !== "control" ? `The Rift Invest TFSA is ${invest?.values.owners ?? "its owner"}’s, and only its owner buys into it. You can move money to one of your own accounts instead.` : overLimit(records[0]?.values, toCents(params.amount));
      },
      apply: (account, { amount }) => ({ balance: money(toCents(account.balance) - toCents(amount)) }),
      also: ({ records: [from], params, all, today }) => {
        const ticker = tickerOf(params.symbol);
        const cents = toCents(params.amount);
        const invest = all<AccountValues>("accounts").find((account) => account.id === INVEST_ACCOUNT)!;
        const held = all<HoldingValues>("holdings").find((row) => row.values.account === INVEST_ACCOUNT && row.values.symbol === ticker.symbol);
        const units = Math.round(((held?.values.units ?? 0) + unitsFor(cents, ticker.price)) * 10000) / 10000;
        const [value, cost] = [toCents(held?.values.value ?? "0") + cents, toCents(held?.values.cost ?? "0") + cents];
        const holding: HoldingValues = { account: INVEST_ACCOUNT, accountName: invest.values.name, fund: ticker.name, symbol: ticker.symbol, units, price: ticker.price, value: money(value), cost: money(cost), gain: money(value - cost) };
        return [
          { entity: "accounts", id: invest.id, set: { balance: money(toCents(invest.values.balance) + cents) } },
          held ? { entity: "holdings", id: held.id, set: holding } : { entity: "holdings", create: holding },
          { entity: "transactions", create: row(from, today, `Bought ${ticker.symbol}`, "Savings and investing", -cents, "Transfer") },
          { entity: "transactions", create: row(invest, today, `Bought ${ticker.symbol} from ${from.values.name}`, "Savings and investing", cents, "Transfer") },
        ];
      },
    }),
    accounts.action({
      id: "pay-bill",
      label: "Pay a bill",
      description: "Pays one of the family's bills today from a Rift account, ahead of the date its biller would take it. Acts on the Rift account the money leaves; `bill` names the bill. The payment shows in that account's transactions and the bill's next due date moves on by one cycle. Paying the mortgage's or the car loan's bill makes that loan's next payment, so what it owes falls by the payment's principal. A cancelled bill cannot be paid until it is resumed (resume-bill).",
      done: "paid a bill from",
      wording: { title: (name) => `Pay a bill from ${name}`, done: (name) => `Bill paid from ${name}`, record: "From which account?" },
      icon: "payments",
      effect: "The money leaves the Rift account today, and the bill's next payment moves on by one cycle.",
      impact: "high",
      single: true,
      params: { bill: { kind: "record", entity: "bills", label: "Bill", description: "The bill to pay." } },
      reads: ["bills", "transactions", "mortgage-payments", "car-loan-payments"],
      skip: notRift,
      check: ({ records, params, all }) => {
        const bill = RECURRING.find((row) => row.id === params.bill);
        const held = all<BillValues>("bills").find((row) => row.id === params.bill);
        if (held?.values.status === "cancelled") return `${held.values.payee} was cancelled, so there is nothing to pay. Resume the bill first, and it can be paid again.`;
        if (held && LOAN_SCHEDULES[held.id] && !nextPayment(all<MortgagePaymentValues>(LOAN_SCHEDULES[held.id]))) return `${held.values.payee} has no payment left to make: the loan is paid off.`;
        return bill && records[0] && bill.amount > toCents(records[0].values.balance) ? `That account holds less than the bill, ${dollarsOf(money(bill.amount))}.` : overLimit(records[0]?.values, bill?.amount ?? 0);
      },
      apply: (account, { bill }) => ({ balance: money(toCents(account.balance) - (RECURRING.find((row) => row.id === bill)?.amount ?? 0)) }),
      also: ({ records: [from], params, all, today }) => {
        const bill = all<BillValues>("bills").find((row) => row.id === params.bill)!;
        /* A loan's bill is that loan's next payment: it is marked paid, its principal comes off what the account owes, and the account shows the payment and its interest as the lender's own rows do. */
        const kind = LOAN_SCHEDULES[bill.id];
        const loan = kind ? all<AccountValues>("accounts").find((account) => account.id === bill.id) : undefined;
        const next = kind ? nextPayment(all<MortgagePaymentValues>(kind)) : undefined;
        return [
          { entity: "bills", id: bill.id, set: { nextDue: cycleOn(bill.values.nextDue, bill.values.cadence) } },
          { entity: "transactions", create: { ...row(from, today, bill.values.payee, bill.values.category as Category, -toCents(bill.values.amount), "Bill payment"), bill: bill.id } },
          ...(loan && next
            ? ([
                { entity: kind, id: next.id, set: { status: "paid" } },
                { entity: "accounts", id: loan.id, set: { balance: money(toCents(loan.values.balance) + toCents(next.values.principal)) } },
                { entity: "transactions", create: row(loan, today, "Payment received", "Debt payment", toCents(next.values.payment), "Bill payment") },
                { entity: "transactions", create: row(loan, today, "Interest charged", "Interest", -toCents(next.values.interest), "Interest") },
              ] satisfies AlsoChange[])
            : []),
        ];
      },
    }),
    recipients.action({
      id: "add-recipient",
      label: "Add a recipient",
      description: "Saves someone outside the family to send money to: their name, what they are to the family, and the email address or phone number an Interac e-Transfer or a PayPal payment reaches them at.",
      done: "added",
      icon: "person_add",
      impact: "low",
      category: "Recipients",
      params: {
        name: { kind: "text", label: "Name", description: "The person or the business.", maxLength: 60, singleLine: true },
        contact: { kind: "text", label: "Email or phone", description: "Where the money is sent.", maxLength: 80, singleLine: true, check: (text: string) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text) || /^[0-9+()\-. ]{10,}$/.test(text) ? null : "must be an email address or a phone number") },
        relation: { kind: "text", label: "What for", description: "Who they are to the family: Babysitter, Piano lessons.", maxLength: 60, singleLine: true, optional: true },
      },
      check: ({ params, all, person }) => {
        const saved = named(all<RecipientValues>("recipients"), params.name, (recipient) => recipient.name);
        return parentsOnly(person, "Saving someone to send money to", "You can see who the family already pays.") ?? (saved ? `${saved.values.name} is already a saved recipient, reached at ${saved.values.contact}. Send to them as they are, or save this one under a name that tells the two apart.` : null);
      },
      create: ({ name, contact, relation }) => ({ name, contact, relation: relation ?? "", lastPaid: null }),
    }),
    schedules.action({
      id: "schedule-transfer",
      label: "Schedule a transfer",
      description: "Sets up a transfer for a date ahead: an amount from one of the family's Rift chequing or savings accounts to another of their accounts (`to`) or to a saved recipient (`recipient`), once on its date, or repeating weekly, every two weeks or monthly. An allowance, a babysitter paid each week and a transfer for next Friday are all this. Never assume the account it leaves or the day it starts: they are asked. A day said in words (\"next Friday\") is given as its date.",
      done: "set up",
      icon: "event_repeat",
      impact: "medium",
      category: "Scheduled transfers",
      effect: "It is sent on the start date and then on each cycle, until it is paused or cancelled; one set to Once is sent on its date and not again. Nothing moves today unless today is the start date.",
      params: {
        from: { kind: "record", entity: "accounts", label: "From", description: "The Rift chequing or savings account the money leaves each time." },
        to: { kind: "record", entity: "accounts", label: "To account", description: "The family's account the money goes to. Leave out when it goes to a recipient.", optional: true },
        recipient: { kind: "record", entity: "recipients", label: "To recipient", description: "The saved recipient outside the family it is sent to, by Interac e-Transfer. Leave out when it goes to one of the family's accounts.", optional: true },
        amount: { kind: "amount", label: "Amount", description: "How much each time, in Canadian dollars.", min: "1.00", max: "10000.00" },
        cadence: { kind: "choice", label: "Repeats", description: "How often it is sent: once on its date, or again each cycle.", options: CADENCES },
        start: { kind: "date", label: "Starts", description: "The first day it is sent: the one day, for a transfer sent once.", min: FAMILY_TODAY },
        name: { kind: "text", label: "Name", description: "What the family calls it: Allowance, Vacation fund.", maxLength: 40, singleLine: true, optional: true },
      },
      /* Where it leaves and when it starts are the person's to say, so neither has a default: a schedule that began today unasked was money moved by a guess. */
      defaults: () => ({ cadence: "Weekly" }),
      reads: ["accounts", "recipients"],
      check: ({ params, all }) => {
        if (!params.to && !params.recipient) return { problem: "Say where it goes: one of the family’s accounts, or a saved recipient.", ask: ["to"] };
        return scheduleProblem({ from: params.from, to: params.to ?? null, recipient: params.recipient ?? null, amount: params.amount }, all<AccountValues>("accounts"));
      },
      create: ({ from, to, recipient, amount, cadence, start, name }, { all }) => {
        const every = all<AccountValues>("accounts");
        const source = every.find((account) => account.id === from)!;
        const target = recipient ? all<RecipientValues>("recipients").find((row) => row.id === recipient)! : every.find((account) => account.id === to)!;
        return { name: name ?? `To ${target.values.name}`, from, fromName: source.values.name, to: recipient ? null : target.id, recipient: recipient ?? null, toName: target.values.name, amount, cadence, next: start, last: null, status: "active" };
      },
    }),
    schedules.action({
      id: "change-schedule",
      label: "Change a scheduled transfer",
      description: "Changes a scheduled transfer from its next date on: how much it sends, how often, the next day it is sent, the Rift account it leaves, where it goes (another of the family's accounts with `to`, or a saved recipient with `recipient`) and what it is called. Anything left out stays as it is. Only someone who controls the account it leaves can.",
      done: "changed",
      icon: "edit_calendar",
      impact: "medium",
      single: true,
      params: {
        amount: { kind: "amount", label: "Amount", description: "How much each time.", min: "1.00", max: "10000.00" },
        cadence: { kind: "choice", label: "Repeats", description: "How often it is sent.", options: CADENCES },
        next: { kind: "date", label: "Next date", description: "The next day it is sent.", min: FAMILY_TODAY },
        from: { kind: "record", entity: "accounts", label: "From", description: "The Rift chequing or savings account the money leaves each time." },
        /* Where it goes is said anew or left alone: one of the two, so neither starts from the record and each clears the other. */
        to: { kind: "record", entity: "accounts", label: "To account", description: "The family's account it goes to from now on. Leave out to keep where it goes.", optional: true, fresh: true, ask: false },
        recipient: { kind: "record", entity: "recipients", label: "To recipient", description: "The saved recipient it goes to from now on. Leave out to keep where it goes.", optional: true, fresh: true, ask: false },
        name: { kind: "text", label: "Name", description: "What the family calls it.", maxLength: 40, singleLine: true },
      },
      reads: ["accounts", "recipients"],
      skip: notRunning,
      check: ({ records, params, all, person }) => {
        const [schedule] = records;
        if (!schedule) return null;
        const moved = Boolean(params.to || params.recipient);
        return notTheirs(records, all<AccountValues>("accounts"), person) ?? scheduleProblem({ from: params.from, to: moved ? (params.to ?? null) : schedule.values.to, recipient: moved ? (params.recipient ?? null) : schedule.values.recipient, amount: params.amount }, all<AccountValues>("accounts"));
      },
      apply: (_schedule, { amount, cadence, next, name }) => ({ amount, cadence, next, name }),
      /* The names kept beside each end are looked up as the ends move, so the record changes in one piece. */
      also: ({ records: [schedule], params, all }) => {
        const every = all<AccountValues>("accounts");
        const source = every.find((account) => account.id === params.from);
        const target = params.recipient ? all<RecipientValues>("recipients").find((row) => row.id === params.recipient) : params.to ? every.find((account) => account.id === params.to) : undefined;
        return [{ entity: "schedules", id: schedule.id, set: { from: params.from, ...(source ? { fromName: source.values.name } : {}), ...(target ? { to: params.recipient ? null : target.id, recipient: params.recipient ? target.id : null, toName: target.values.name } : {}) } }];
      },
    }),
    schedules.action({
      id: "pause-schedule",
      label: "Pause a scheduled transfer",
      description: "Stops a scheduled transfer from being sent until it is resumed. Nothing already sent changes.",
      done: "paused",
      icon: "pause_circle",
      impact: "low",
      reads: ["accounts"],
      skip: (schedule) => notRunning(schedule) ?? (schedule.status === "paused" ? "already paused" : null),
      check: ({ records, all, person }) => notTheirs(records, all<AccountValues>("accounts"), person),
      apply: () => ({ status: "paused" }),
    }),
    schedules.action({
      id: "resume-schedule",
      label: "Resume a scheduled transfer",
      description: "Starts a paused scheduled transfer again, from its next date.",
      done: "resumed",
      icon: "play_circle",
      impact: "low",
      reads: ["accounts"],
      skip: (schedule) => notRunning(schedule) ?? (schedule.status === "active" ? "not paused" : null),
      check: ({ records, all, person }) => notTheirs(records, all<AccountValues>("accounts"), person),
      apply: () => ({ status: "active" }),
    }),
    schedules.action({
      id: "cancel-schedule",
      label: "Cancel a scheduled transfer",
      description: "Ends a scheduled transfer for good: it is never sent again. Transfers already made stay.",
      done: "cancelled",
      icon: "event_busy",
      destructive: true,
      impact: "medium",
      effect: (count) => `${count === 1 ? "It is" : "They are"} not sent again. Undo brings ${count === 1 ? "it" : "them"} back.`,
      reads: ["accounts"],
      skip: notRunning,
      check: ({ records, all, person }) => notTheirs(records, all<AccountValues>("accounts"), person),
      apply: () => ({ status: "cancelled" }),
    }),
    transactions.action({
      id: "recategorize",
      label: "Change category",
      description: "Files one or more transactions under a different spending category.",
      done: "recategorized",
      icon: "label",
      impact: "low",
      category: "Transactions",
      params: { category: { kind: "choice", label: "Category", description: "The category to file it under.", options: SPEND_CATEGORIES.map((value) => ({ value, label: value })) } },
      apply: (_row, { category }) => ({ category }),
    }),
  ],
});

const home = defineEntity<HomeValues>("home", {
  one: "home",
  many: "homes",
  name: (row) => row.address,
  fields: { address: "Address", kind: "Type", built: "Built", bedrooms: "Bedrooms", bathrooms: "Bathrooms", area: "Floor area (sq ft)", lot: "Lot", value: { label: "Value in use", ...CAD }, estimate: { label: "Estimate from nearby sales", ...CAD }, low: { label: "Estimate, low", ...CAD }, high: { label: "Estimate, high", ...CAD }, valueFrom: { label: "Value comes from", options: { sales: "Recent sales nearby", own: "The family's own figure" } }, bought: { label: "Bought", format: "date" }, paid: { label: "Price paid", ...CAD }, downPayment: { label: "Down payment", ...CAD }, propertyTax: { label: "Property tax a year", ...CAD } },
});
/** What a loan's payment has that is worked out from the payments before it. */
const SCHEDULE_FIELDS = ["payment", "interest", "principal", "balance"] as const;
/**
 * A loan's schedule from the ledger's first day on, worked out as it is read:
 * each payment's interest is on what was owed before it, and a lump sum on a
 * payment comes straight off. The payments before the ledger are the record
 * it starts from. So a lump sum paid today moves what is owed after the last
 * payment made, every payment to come, and the day the loan ends, together.
 */
export function scheduleFacts(rows: readonly ActionRecord<MortgagePaymentValues>[], payment: number): Record<string, Pick<MortgagePaymentValues, (typeof SCHEDULE_FIELDS)[number]>> {
  const facts: Record<string, Pick<MortgagePaymentValues, (typeof SCHEDULE_FIELDS)[number]>> = {};
  let owed: number | null = null;
  for (const { id, values } of byDate(rows)) {
    if (values.date < LEDGER_START) {
      owed = toCents(values.balance);
      continue;
    }
    owed ??= toCents(values.balance) + toCents(values.principal) + toCents(values.extra);
    const interest = owed > 0 ? Math.round(owed * (values.rate / 100 / 12)) : 0;
    const paid = owed > 0 ? Math.min(payment, owed + interest) : 0;
    owed = Math.max(0, owed - (paid - interest) - toCents(values.extra));
    facts[id] = { payment: money(paid), interest: money(interest), principal: money(paid - interest), balance: money(owed) };
  }
  return facts;
}
const scheduleOf = (kind: string, payment: number) => ({
  derive: { fields: SCHEDULE_FIELDS, from: async (_records: readonly ActionRecord<MortgagePaymentValues>[], all: (kind: string) => Promise<readonly ActionRecord[]>) => scheduleFacts((await all(kind)) as unknown as ActionRecord<MortgagePaymentValues>[], payment) },
  /* A payment the loan no longer needs, once a lump sum has ended it sooner, is not there. */
  exists: (values: MortgagePaymentValues) => !(values.status === "scheduled" && toCents(values.payment) === 0),
});
const mortgagePayments = defineEntity<MortgagePaymentValues>("mortgage-payments", {
  ...scheduleOf("mortgage-payments", MORTGAGE.payment),
  one: "mortgage payment",
  many: "mortgage payments",
  name: (row) => `Payment ${row.number}, ${row.date}`,
  fields: { number: "Payment number", date: { label: "Date", format: "date" }, year: "Year", payment: { label: "Paid", ...CAD }, interest: { label: "Interest", ...CAD }, principal: { label: "Principal", ...CAD }, extra: { label: "Lump sum", ...CAD }, balance: { label: "Owed after it", ...CAD }, rate: "Rate (%)", status: { label: "Status", options: { paid: "Paid", scheduled: "To come" } } },
});
const PAYMENT_FIELDS = { number: "Payment number", date: { label: "Date", format: "date" }, year: "Year", payment: { label: "Paid", ...CAD }, interest: { label: "Interest", ...CAD }, principal: { label: "Principal", ...CAD }, extra: { label: "Lump sum", ...CAD }, balance: { label: "Owed after it", ...CAD }, rate: "Rate (%)", status: { label: "Status", options: { paid: "Paid", scheduled: "To come" } } } as const;
const carLoanPayments = defineEntity<MortgagePaymentValues>("car-loan-payments", {
  ...scheduleOf("car-loan-payments", CAR_LOAN.payment),
  one: "car loan payment",
  many: "car loan payments",
  name: (row) => `Payment ${row.number}, ${row.date}`,
  fields: PAYMENT_FIELDS,
});
const homeSales = defineEntity<HomeSaleValues>("home-sales", {
  one: "nearby sale",
  many: "nearby sales",
  name: (row) => row.address,
  fields: { address: "Address", sold: { label: "Sold", format: "date" }, price: { label: "Sold for", ...CAD }, area: { label: "Floor area (sq ft)", format: "number" }, perSquareFoot: { label: "A square foot", ...CAD }, bedrooms: "Bedrooms", bathrooms: "Bathrooms", distance: "Distance (km)" },
});
const bills = defineEntity<BillValues>("bills", {
  page: (id) => `${FAMILY_PATH}/move/bills?beside=${encodeURIComponent(`bills:${id}`)}`,
  one: "bill",
  many: "bills",
  name: (row) => row.payee,
  fields: { payee: "Bill", category: "Category", account: { label: "Account id", hidden: true }, accountName: "Paid from", amount: { label: "Amount", ...CAD }, cadence: "How often", day: "Day of the month", nextDue: { label: "Next due", format: "date" }, status: { label: "Status", options: { active: "Active", cancelled: "Cancelled" } }, flag: "Worth a look", note: "Why" },
});

export const debts = defineFeature({
  id: "debts",
  label: "Liabilities",
  icon: "home_work",
  path: `${FAMILY_PATH}/accounts/debts`,
  about: "What the family owes: the mortgage, the car loan and the credit cards (their balances are accounts). The home's details, the nearby sales its value is estimated from (the middle price a square foot of them, times its floor area), and whether the value in use is that estimate or the family's own figure. The car loan's schedule, a record a payment, as the mortgage's is. The mortgage's whole schedule, one record a payment from July 2019 to the last, each with its interest, principal and what is owed after it; `status` says whether it is paid or still to come, and the payments to come run at today's rate, which the renewal on June 1, 2028 will change. A lump sum (move-money onto the mortgage or the car loan) comes off what is owed at once, and the payments to come and the day the loan ends follow it. Total the interest with the find tool, never by hand.",
  records: [home, homeSales, mortgagePayments, carLoanPayments],
  actions: [
    home.action({
      id: "update-home-value",
      label: "Use my own value",
      description: "Sets the home's value to the family's own figure, in place of the estimate from nearby sales. Net worth and equity are worked out from the value in use.",
      done: "value set",
      icon: "edit",
      impact: "low",
      params: { value: { kind: "amount", label: "Home value", description: "What the family takes the home to be worth, in Canadian dollars.", min: "1.00" } },
      apply: (_home, { value }) => ({ value, valueFrom: "own" }),
    }),
    home.action({
      id: "use-sales-estimate",
      label: "Use the sales estimate",
      description: "Goes back to valuing the home from the houses that sold nearby, after the family set a figure of their own.",
      done: "valued from nearby sales",
      icon: "auto_awesome",
      impact: "low",
      skip: (row) => (row.valueFrom === "sales" ? "already valued from nearby sales" : null),
      apply: (row) => ({ value: row.estimate, valueFrom: "sales" }),
    }),
  ],
});


export const expenses = defineFeature({
  id: "expenses",
  label: "Expenses",
  icon: "receipt_long",
  path: `${FAMILY_PATH}/accounts/expenses`,
  about: "Where the money goes: spending by category is worked out from the transactions, and the bills are the charges that come back on a schedule, found in those same transactions (each payment names its bill). A bill's `flag` says why it may be money leaking: a price that went up, a duplicate, a forgotten trial, or something not used. A cancelled bill is not charged and cannot be paid until it is resumed.",
  records: [bills],
  prompts: [{ say: "Cancel the gym membership", action: "cancel-bill", records: ["gym"] }, { say: "Pay the gas bill now", action: "pay-bill", records: ["family"], params: { bill: "gas" } }],
  actions: [
    bills.action({
      id: "cancel-bill",
      label: "Cancel bill",
      description: "Cancels a recurring charge: Rift asks the biller to cancel it on the family's behalf, so it is not charged again. Payments already made stay.",
      done: "cancelled",
      icon: "cancel",
      destructive: true,
      impact: "medium",
      effect: (count) => `Rift asks ${count === 1 ? "the biller" : "each biller"} to cancel, so nothing more is charged. Undo keeps ${count === 1 ? "it" : "them"} running.`,
      skip: (bill) => (bill.status === "cancelled" ? "already cancelled" : ["Housing", "Insurance"].includes(bill.category) ? "a mortgage, loan or insurance payment, which is changed with the lender" : null),
      apply: () => ({ status: "cancelled" }),
    }),
    bills.action({
      id: "resume-bill",
      label: "Resume bill",
      description: "Starts a cancelled bill again: Rift asks the biller to take it back up, so it is charged on its next date and can be paid from a Rift account once more. Only for a bill that was cancelled.",
      done: "resumed",
      icon: "play_circle",
      impact: "medium",
      effect: (count) => `Rift asks ${count === 1 ? "the biller" : "each biller"} to start again, so ${count === 1 ? "it is" : "they are"} charged from ${count === 1 ? "its" : "their"} next date. Undo leaves ${count === 1 ? "it" : "them"} cancelled.`,
      skip: (bill) => (bill.status === "cancelled" ? null : "not cancelled, so there is nothing to resume"),
      apply: () => ({ status: "active" }),
    }),
    bills.action({
      id: "keep-bill",
      label: "Keep bill",
      description: "Clears the flag on a bill the family has looked at and wants to keep, so it stops being counted as a possible saving.",
      done: "kept",
      icon: "check_circle",
      impact: "low",
      skip: (bill) => (bill.flag ? null : "not flagged"),
      apply: () => ({ flag: null, note: null }),
    }),
  ],
});

const members = defineEntity<MemberValues>("members", {
  /* A parent's next payday follows the pay the transactions show: read through the person's own access, so a child, who sees no pay, is told none. */
  derive: {
    fields: ["nextPay"],
    from: async (records, all, { today }) => {
      const pays = (await valuesOf<TransactionValues>(all, "transactions")).filter((row) => row.method === "Payroll");
      return Object.fromEntries(records.map((record) => [record.id, { nextPay: nextPayday(record.values.employer, pays, today) }]));
    },
  },
  page: (id) => `${FAMILY_PATH}/people/${id}`,
  one: "family member",
  many: "family members",
  name: (row) => row.name,
  fields: { name: "Name", role: { label: "Role", options: { parent: "Parent", child: "Child" } }, age: "Age", employer: "Employer", jobTitle: "Job", jobSince: "In the job since", salary: { label: "Salary a year, before tax", ...CAD }, netPay: { label: "Each pay, after tax", ...CAD }, paySchedule: "Paid", nextPay: { label: "Next payday", format: "date" }, note: "About their money" },
});

export const people = defineFeature({
  id: "family",
  label: "Family",
  icon: "group",
  about: `The four members of the family and what each does for pay. A member's own page is ${FAMILY_PATH}/people/ followed by their first name in lower case (vanessa, kurt, mia, mark): it shows their total, their job, their accounts, what they spend on and their transactions. An account's owners say whose it is.`,
  records: [members],
  actions: [
    members.action({
      id: "set-avatar",
      label: "Change avatar",
      description: "Sets how a member of the family is drawn wherever they are named: their initials, a pixel character made from their name, or a picture. A picture is chosen on the member's own page and stays on that device, so pick initials or pixel when asked from a chat.",
      done: "avatar changed",
      icon: "face",
      impact: "low",
      single: true,
      params: { style: { kind: "choice", label: "Avatar", description: "Initials, a pixel character, or the picture uploaded on this device.", options: [{ value: "initials", label: "Initials" }, { value: "pixel", label: "Pixel art" }, { value: "picture", label: "Picture" }] } },
      defaults: (member) => ({ style: member?.avatar ?? "initials" }),
      /* A parent sets anyone's; a child sets their own. */
      skip: (member, _params, context) => {
        const me = memberAsking(context?.person);
        return me.role === "child" && member.name !== me.name ? `${member.name.split(" ")[0]}’s to change, or a parent’s: you can change your own avatar` : null;
      },
      apply: (_member, { style }) => ({ avatar: style }),
    }),
  ],
});

/** What a report the family made shows, how it is cut, and over which months. */
export const REPORT_SHOWS = [
  { value: "spending-by-category", label: "Spending by category" },
  { value: "spending", label: "Money out, by month" },
  { value: "income", label: "Money in, by month" },
  { value: "kept", label: "Kept, by month" },
  { value: "net-worth", label: "Net worth, by month" },
] as const;
export const REPORT_PERIODS = [
  { value: "this-month", label: "This month" },
  { value: "last-3-months", label: "Last 3 months" },
  { value: "last-12-months", label: "Last 12 months" },
  { value: "this-year", label: "This year" },
  { value: "last-year", label: "Last year" },
  { value: "all", label: "Everything on file" },
] as const;
export type SavedReportValues = { name: string; shows: (typeof REPORT_SHOWS)[number]["value"]; period: (typeof REPORT_PERIODS)[number]["value"]; category: string | null; made: string };

/** The months a period covers, of those on file, oldest first, read from the ledger's own day. */
export function monthsIn(period: SavedReportValues["period"], all: readonly string[], today: string = FAMILY_TODAY): string[] {
  const sorted = [...all].sort();
  const now = today.slice(0, 7);
  const year = today.slice(0, 4);
  const upTo = sorted.filter((month) => month <= now);
  if (period === "this-month") return upTo.slice(-1);
  if (period === "last-3-months") return upTo.slice(-3);
  if (period === "last-12-months") return upTo.slice(-12);
  if (period === "this-year") return upTo.filter((month) => month.startsWith(year));
  if (period === "last-year") return upTo.filter((month) => month.startsWith(String(Number(year) - 1)));
  return upTo;
}

const savedReports = defineEntity<SavedReportValues>("saved-reports", {
  page: (id) => `${FAMILY_PATH}/reports/${id}`,
  one: "saved report",
  many: "saved reports",
  name: (row) => row.name,
  nextId: (ids) => `report-${ids.filter((id) => /^report-\d+$/.test(id)).reduce((most, id) => Math.max(most, Number(id.slice(7))), 0) + 1}`,
  fields: {
    name: "Name",
    shows: { label: "Shows", options: Object.fromEntries(REPORT_SHOWS.map((row) => [row.value, row.label])) },
    period: { label: "Period", options: Object.fromEntries(REPORT_PERIODS.map((row) => [row.value, row.label])) },
    category: "Category",
    made: { label: "Made on", format: "date" },
  },
});

export const reports = defineFeature({
  id: "reports",
  label: "Reports",
  icon: "analytics",
  path: `${FAMILY_PATH}/reports`,
  about: "The family's money over time: every month of 2025 and 2026 (money in, money out, what was kept, and cash, investments, debts and net worth at each month's end), what each month spent by category, and what the investment accounts hold. Compare years and months from these records; sum them with the find tool rather than by hand.",
  records: [months, monthSpending, holdings, savedReports],
  actions: [
    savedReports.action({
      id: "create-report",
      label: "Create a report",
      description: "Makes a report of the family's own and keeps it on the Reports page: what it shows (spending by category, or money out, money in, what was kept or net worth month by month), over which months, and for spending, one category alone when asked. Its figures are worked out from the months on file, never typed. Use it whenever the person asks to create, make, build or save a report.",
      done: "created",
      icon: "add_chart",
      impact: "low",
      category: "Reports",
      params: {
        name: { kind: "text", label: "Name", description: "What to call it, in a few words: Groceries this year. When the person gave no name, pass the one you would give it: it is shown to them as a suggestion to keep or change.", maxLength: 40, singleLine: true, said: true },
        shows: { kind: "choice", label: "Shows", description: "What the report is of.", options: [...REPORT_SHOWS] },
        period: { kind: "choice", label: "Period", description: "The months it covers.", options: [...REPORT_PERIODS] },
        category: { kind: "choice", label: "Category", description: "One spending category alone. Leave out for all of them. Only for a spending report.", options: SPEND_CATEGORIES.map((category) => ({ value: category, label: category })), optional: true },
      },
      check: ({ params, all, person }) => {
        const made = named(all<SavedReportValues>("saved-reports"), params.name, (report) => report.name);
        return (
          parentsOnly(person, "Making a report of the household’s money", "You can ask about your own accounts and what you spent.") ??
          (made ? `There is already a report called ${made.values.name}. Open that one, or give this one a name that tells them apart.` : null) ??
          (params.category && !String(params.shows).startsWith("spending") ? "A category only narrows a spending report. Leave it out, or make it a spending report." : null)
        );
      },
      create: ({ name, shows, period, category }, { today }) => ({ name, shows, period, category: category ?? null, made: today }),
    }),
    savedReports.action({
      id: "delete-report",
      label: "Delete a report",
      description: "Removes a report the family made from the Reports page. The five reports the app comes with cannot be deleted. Nothing it was worked out from changes.",
      done: "deleted",
      icon: "delete",
      destructive: true,
      impact: "low",
      category: "Reports",
      remove: true,
    }),
    holdings.action({
      id: "sell-investment",
      label: "Sell an investment",
      description: "Sells part or all of a holding in the Rift Invest TFSA, by dollar amount, and puts the money in the Family Account. Only what is held at Rift can be sold here: a holding at another brokerage is sold there. Prices are samples, not live quotes.",
      done: "sold",
      icon: "sell",
      impact: "high",
      single: true,
      effect: "The order fills at the price shown, with no commission, and the money is in the Family Account today.",
      params: { amount: { kind: "amount", label: "Amount", description: "How much of it to sell, in Canadian dollars.", min: "0.01", max: (values: Record<string, unknown>) => String(values.value) } },
      reads: ["accounts", "transactions"],
      skip: (holding) => (holding.account === INVEST_ACCOUNT ? null : "held at another brokerage, where it is sold"),
      check: ({ all }) => {
        const invest = all<AccountValues>("accounts").find((account) => account.id === INVEST_ACCOUNT);
        return invest?.values.access !== "control" ? `The Rift Invest TFSA is ${invest?.values.owners ?? "its owner"}’s, and only its owner sells what it holds.` : null;
      },
      apply: (holding, { amount }) => {
        const [sold, value] = [toCents(amount), toCents(holding.value)];
        const left = value - sold;
        const cost = Math.round(toCents(holding.cost) * (left / value));
        return { units: Math.round(holding.units * (left / value) * 10000) / 10000, value: money(left), cost: money(cost), gain: money(left - cost) };
      },
      also: ({ records: [holding], params, all, today }) => {
        const cents = toCents(params.amount);
        const every = all<AccountValues>("accounts");
        const [invest, to] = [every.find((account) => account.id === INVEST_ACCOUNT)!, every.find((account) => account.id === "family")!];
        return [
          { entity: "accounts", id: invest.id, set: { balance: money(toCents(invest.values.balance) - cents) } },
          { entity: "accounts", id: to.id, set: { balance: money(toCents(to.values.balance) + cents) } },
          { entity: "transactions", create: row(invest, today, `Sold ${holding.values.symbol} to ${to.values.name}`, "Savings and investing", -cents, "Transfer") },
          { entity: "transactions", create: row(to, today, `Sold ${holding.values.symbol}`, "Savings and investing", cents, "Transfer") },
        ];
      },
    }),
  ],
});

/**
 * Every page of the app beyond each feature's own, so Rift AI can take the
 * person to any of them and the composer names the one they are on. A page
 * added to the rail is a row here too (family-ai.test.ts holds the two
 * together through the pages on disk).
 */
export const FAMILY_PAGES = [
  { id: "dashboard", label: "Dashboard", icon: "home", path: FAMILY_PATH, about: "The family's totals, accounts, latest transactions and growth over time." },
  { id: "transactions", label: "Transactions", icon: "receipt_long", path: `${FAMILY_PATH}/accounts/transactions`, about: "Every transaction across every account, with search and filters." },
  { id: "calendar", label: "Calendar", icon: "calendar_month", path: `${FAMILY_PATH}/calendar`, about: "Every date money moves on: paydays, bills, loan and card payments, scheduled transfers." },
  { id: "move-money", label: "Move money", icon: "swap_horiz", path: `${FAMILY_PATH}/move`, about: "Send money, transfer between accounts, pay a bill, send a wire." },
  { id: "scheduled", label: "Scheduled", icon: "event_repeat", path: `${FAMILY_PATH}/move/scheduled`, about: "The transfers and payments that repeat." },
  { id: "bills", label: "Bills", icon: "receipt", path: `${FAMILY_PATH}/move/bills`, about: "The bills and subscriptions that come back each month or year." },
  { id: "recipients", label: "Recipients", icon: "contacts", path: `${FAMILY_PATH}/move/recipients`, about: "The people and companies the family pays." },
  { id: "cards", label: "Cards", icon: "credit_card", path: `${FAMILY_PATH}/cards`, about: "Every debit and credit card, its limits and its lock." },
  { id: "mortgage", label: "Mortgage", icon: "home_work", path: `${FAMILY_PATH}/accounts/debts/mortgage`, about: "The mortgage, its payments and the home's value." },
  { id: "documents", label: "Documents", icon: "description", path: `${FAMILY_PATH}/documents`, about: "Every statement, tax slip and receipt." },
  { id: "activity", label: "Activity", icon: "history", path: `${FAMILY_PATH}/activity`, about: "Every change made, by whom, with Undo." },
  { id: "report-year-over-year", label: "Year over year", icon: "calendar_month", path: `${FAMILY_PATH}/reports/year-over-year`, about: "2026 against 2025: money in, money out, what was kept, by category." },
  { id: "report-month-to-month", label: "Month to month", icon: "bar_chart", path: `${FAMILY_PATH}/reports/month-to-month`, about: "The last twelve months side by side, and net worth at each month's end." },
  { id: "report-investments", label: "Investments report", icon: "trending_up", path: `${FAMILY_PATH}/reports/investments`, about: "What the RRSPs, TFSAs and RESPs hold, what it cost, how it has grown." },
  { id: "report-mortgage", label: "Mortgage report", icon: "home_work", path: `${FAMILY_PATH}/reports/mortgage`, about: "The mortgage year by year: paid, interest, still owed." },
  { id: "report-car-loan", label: "Car loan report", icon: "directions_car", path: `${FAMILY_PATH}/reports/car-loan`, about: "The car loan year by year, to its last payment." },
  { id: "settings-theme", label: "Theme", icon: "palette", path: `${FAMILY_PATH}/settings`, about: "The app's theme." },
  { id: "settings-background", label: "Background", icon: "wallpaper", path: `${FAMILY_PATH}/settings/background`, about: "The app's background." },
  { id: "settings-mode", label: "Mode", icon: "contrast", path: `${FAMILY_PATH}/settings/mode`, about: "Light or dark." },
  { id: "settings-layout", label: "Layout", icon: "space_dashboard", path: `${FAMILY_PATH}/settings/layout`, about: "Density, shell and page width." },
  { id: "permissions", label: "AI permissions", icon: "shield_person", path: `${FAMILY_PATH}/permissions`, about: "What Rift AI and each connected agent may do." },
  { id: "how-it-works", label: "How it works", icon: "school", path: `${FAMILY_PATH}/how-it-works`, about: "How this demo works: the three ways to change the household, what each permission setting does, and how to connect an agent over MCP." },
  { id: "spec", label: "Spec", icon: "fact_check", path: `${FAMILY_PATH}/how-it-works/spec`, about: "What this demo is for: who uses it and what they want, what each flow can do (moving money, the children's cards, accounts, scheduled transfers, bills, investments and the home, reports), the whole conversations it is held to, and how each is tested." },
  { id: "get-started", label: "Get started", icon: "rocket_launch", path: `${FAMILY_PATH}/get-started`, about: "The short way to build your own app with Rift, the system this demo is made of: install it, hand it to an agent, build an app like this one, and theme it." },
] as const;

export const familyApp = defineApp({
  name: "Rift",
  assistant: "Rift AI",
  permissionsPath: `${FAMILY_PATH}/permissions`,
  activityPath: `${FAMILY_PATH}/activity`,
  features: [money_, people, debts, expenses, reports],
  pages: FAMILY_PAGES,
});

