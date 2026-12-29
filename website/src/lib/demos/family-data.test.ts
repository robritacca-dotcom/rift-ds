/**
 * The family demo's database, held together: every record the app starts
 * with is checked against the records it points at and the figures it should
 * add up to. A seed that names an account that is not there, a bill with no
 * payment, a schedule the transactions do not show, a balance its
 * transactions do not make: each fails here, by name.
 */
import { describe, expect, it } from "vitest";
import { ACCOUNTS, FAMILY_TODAY, LEDGER_START } from "@/data/family-ledger";
import { DOCUMENT_SEED, FAMILY_SEED, MONEY_OUT_SEED, PEOPLE_SEED, RECIPIENT_SEED, REPORT_SEED, SCHEDULE_SEED, INVEST_ACCOUNT } from "./family/features";

const cents = (amount: string) => Math.round(Number(amount) * 100);
const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);
const accounts = new Map(FAMILY_SEED.accounts.map((row) => [row.id, row.values]));
const { transactions } = FAMILY_SEED;
const bills = MONEY_OUT_SEED.bills;

describe("the family demo's records", () => {
  it("every transaction is on an account that exists, under that account's name, within the ledger's dates", () => {
    for (const { id, values } of transactions) {
      expect(accounts.has(values.account), `${id} is on ${values.account}`).toBe(true);
      expect(values.accountName, `${id} names its account`).toBe(accounts.get(values.account)!.name);
      expect(values.date >= LEDGER_START && values.date <= FAMILY_TODAY, `${id} is dated ${values.date}`).toBe(true);
      expect(cents(values.amount), `${id} moves nothing`).not.toBe(0);
    }
  });

  it("each account's balance is its opening balance plus its transactions", () => {
    for (const account of ACCOUNTS) {
      if (["RRSP", "TFSA", "RESP"].includes(account.kind)) continue;
      const moved = sum(transactions.filter((row) => row.values.account === account.id).map((row) => cents(row.values.amount)));
      expect(cents(accounts.get(account.id)!.balance), account.id).toBe(account.opening + moved);
    }
  });

  it("a move between two of the family's accounts is two rows that cancel", () => {
    const moves = transactions.filter((row) => row.values.method === "Transfer");
    expect(sum(moves.map((row) => cents(row.values.amount)))).toBe(0);
    for (const row of moves.filter((entry) => entry.values.payee.startsWith("To "))) {
      const other = moves.find((entry) => entry.values.date === row.values.date && entry.values.payee === `From ${row.values.accountName}` && cents(entry.values.amount) === -cents(row.values.amount) && `To ${entry.values.accountName}` === row.values.payee);
      expect(other, `${row.id}: ${row.values.payee} on ${row.values.date}`).toBeDefined();
    }
  });

  it("every bill is paid from an account that exists, has payments, and costs what its last payment was", () => {
    for (const { id, values } of bills) {
      expect(accounts.get(values.account)?.name, `${id} is paid from ${values.account}`).toBe(values.accountName);
      const paid = transactions.filter((row) => row.values.bill === id).sort((x, y) => x.values.date.localeCompare(y.values.date));
      expect(paid.length, `${id} has payments`).toBeGreaterThan(0);
      /* A bill costs what its payment this cycle is. A utility's moves with the season, so one not yet taken this month is the bill already issued and may differ from last month's. */
      const thisCycle = paid.at(-1)!.values.date.startsWith(FAMILY_TODAY.slice(0, 7)) || values.category !== "Utilities";
      if (thisCycle) expect(-cents(paid.at(-1)!.values.amount), `${id}'s amount`).toBe(cents(values.amount));
      else expect(cents(values.amount), `${id} has an amount`).toBeGreaterThan(0);
      for (const row of paid) expect(row.values.account, `${row.id} is paid from the bill's account`).toBe(values.account);
      expect(values.nextDue > paid.at(-1)!.values.date, `${id} is next due after its last payment`).toBe(true);
    }
    for (const row of transactions.filter((entry) => entry.values.bill)) expect(bills.some((bill) => bill.id === row.values.bill), `${row.id} names bill ${row.values.bill}`).toBe(true);
  });

  it("every holding is in an investment account, and an account's holdings add up to its balance", () => {
    for (const { id, values } of REPORT_SEED.holdings) {
      expect(accounts.get(values.account)?.name, `${id} is in ${values.account}`).toBe(values.accountName);
      expect(Math.round(values.units * cents(values.price)), `${id}: units times price`).toBeCloseTo(cents(values.value), -1);
      expect(cents(values.value) - cents(values.cost), `${id}'s gain`).toBe(cents(values.gain));
    }
    for (const [id, account] of accounts) {
      if (!["RRSP", "TFSA", "RESP"].includes(account.kind) || id === INVEST_ACCOUNT) continue;
      /* An investment account is what it holds plus the cash in it that is not invested yet: its opening cash and whatever was paid in since. */
      const cash = ACCOUNTS.find((row) => row.id === id)!.opening + sum(transactions.filter((row) => row.values.account === id).map((row) => cents(row.values.amount)));
      expect(cash, `${id}'s uninvested cash`).toBeGreaterThanOrEqual(0);
      expect(sum(REPORT_SEED.holdings.filter((row) => row.values.account === id).map((row) => cents(row.values.value))) + cash, id).toBe(cents(account.balance));
    }
    expect(cents(accounts.get(INVEST_ACCOUNT)!.balance), "the Rift investing account opens empty").toBe(0);
  });

  it("the loan schedules end where the loan accounts stand", () => {
    const owedAfter = (rows: typeof MONEY_OUT_SEED["mortgage-payments"]) => cents(rows.filter((row) => row.values.status === "paid").sort((x, y) => x.values.number - y.values.number).at(-1)!.values.balance);
    expect(owedAfter(MONEY_OUT_SEED["mortgage-payments"])).toBe(-cents(accounts.get("mortgage")!.balance));
    expect(owedAfter(MONEY_OUT_SEED["car-loan-payments"])).toBe(-cents(accounts.get("car-loan")!.balance));
    for (const row of MONEY_OUT_SEED["mortgage-payments"]) expect(cents(row.values.interest) + cents(row.values.principal), `mortgage payment ${row.values.number}`).toBe(cents(row.values.payment));
  });

  it("the months add up: kept is in less out, net worth is what is held less what is owed, and the categories make the spending", () => {
    for (const { id, values } of REPORT_SEED.months) {
      expect(cents(values.income) - cents(values.spending), `${id} kept`).toBe(cents(values.kept));
      expect(cents(values.cash) + cents(values.invested) + cents(values.home) - cents(values.owed), `${id} net worth`).toBe(cents(values.netWorth));
      expect(sum(REPORT_SEED["month-spending"].filter((row) => row.values.month === id).map((row) => cents(row.values.amount))), `${id} spending by category`).toBe(cents(values.spending));
    }
  });

  it("the last month ends where the accounts stand today", () => {
    const last = REPORT_SEED.months.at(-1)!.values;
    const of = (kinds: readonly string[]) => sum([...accounts].filter(([id, account]) => kinds.includes(account.kind) && id !== INVEST_ACCOUNT).map(([, account]) => cents(account.balance)));
    expect(cents(last.cash), "cash").toBe(of(["chequing", "savings"]));
    expect(cents(last.invested), "invested").toBe(of(["RRSP", "TFSA", "RESP"]));
    expect(cents(last.owed), "owed").toBe(-of(["credit card", "loan", "mortgage"]));
    expect(cents(last.home), "home").toBe(cents(MONEY_OUT_SEED.home[0].values.value));
  });

  it("a recipient's last payment is the last one the transactions show, or none", () => {
    for (const { id, values } of RECIPIENT_SEED.recipients) {
      const paid = transactions.filter((row) => cents(row.values.amount) < 0 && row.values.payee.startsWith(values.name)).map((row) => row.values.date).sort();
      expect(values.lastPaid, id).toBe(paid.at(-1) ?? null);
    }
  });

  it("a scheduled transfer is one the transactions already show, last sent when they say and next due one cycle on", () => {
    for (const { id, values } of SCHEDULE_SEED.schedules) {
      expect(accounts.get(values.from)?.name, `${id} from`).toBe(values.fromName);
      expect(accounts.get(values.to ?? "")?.name, `${id} to`).toBe(values.toName);
      const sent = transactions.filter((row) => row.values.account === values.from && row.values.payee === `To ${values.toName}` && cents(row.values.amount) === -cents(values.amount)).map((row) => row.values.date).sort();
      expect(sent.length, `${id} has been sent`).toBeGreaterThan(1);
      expect(values.last, `${id} last sent`).toBe(sent.at(-1));
      const next = new Date(`${values.last}T00:00:00Z`);
      if (values.cadence === "Monthly") next.setUTCMonth(next.getUTCMonth() + 1);
      else next.setUTCDate(next.getUTCDate() + (values.cadence === "Weekly" ? 7 : 14));
      expect(values.next, `${id} next`).toBe(next.toISOString().slice(0, 10));
      expect(values.next > FAMILY_TODAY, `${id} is still to come`).toBe(true);
    }
  });

  it("every document belongs to an account that exists or to a member, and a statement covers days the ledger has", () => {
    const names = new Set(PEOPLE_SEED.members.map((row) => row.values.name.split(" ")[0]));
    for (const { id, values } of DOCUMENT_SEED.documents) {
      if (values.account) expect(accounts.get(values.account)?.name, `${id} is for ${values.account}`).toBe(values.accountName);
      for (const owner of values.owner.split(" and ")) expect(names.has(owner), `${id} belongs to ${owner}`).toBe(true);
      if (values.kind === "Statement") {
        expect(values.from! < values.to! && values.to! < values.issued && values.issued <= FAMILY_TODAY, `${id}: ${values.from} to ${values.to}, issued ${values.issued}`).toBe(true);
      }
      expect(values.status === "ready" ? values.issued <= FAMILY_TODAY : values.issued > FAMILY_TODAY, `${id} is ${values.status}, dated ${values.issued}`).toBe(true);
    }
    for (const account of ACCOUNTS) expect(DOCUMENT_SEED.documents.some((row) => row.values.account === account.id), `${account.id} has a statement`).toBe(true);
  });

  it("who owns an account is someone in the family, and a child's account is run by the parents", () => {
    const ids = new Set(PEOPLE_SEED.members.map((row) => row.id));
    for (const [id, account] of accounts) {
      expect(account.ownerIds.length, id).toBeGreaterThan(0);
      for (const owner of account.ownerIds) expect(ids.has(owner), `${id} is owned by ${owner}`).toBe(true);
      if (account.beneficiary) expect(ids.has(account.beneficiary), `${id} is held for ${account.beneficiary}`).toBe(true);
    }
  });
});
