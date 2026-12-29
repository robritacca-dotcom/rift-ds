/**
 * The family demo's AI layer, held from a parent's chair, with no model called.
 *
 * Each case is what a parent says and the tool calls that answer it, run
 * against the very tools Rift AI gets (`server.chat.tools`) and an agent over
 * MCP gets (`appTools(server, "agent")`), on a household of its own. What a
 * model adds is choosing the call; what is held here is everything after
 * that choice, which is where a figure is made up or an action faked:
 *
 *   reach     every piece of the family's money a parent asks about is one or
 *             two finds away, and its figure is the ledger's own
 *   do        every action the app declares is made from a chat, lands in the
 *             records, is logged and is taken back by Undo
 *   allow     one permission an action, for every action: blocked changes
 *             nothing, Ask first waits for the card, Always allow acts at once
 *   chain     a request in several steps uses what the step before made
 *   agent     an agent over MCP reads the same records and makes the same
 *             change, under permissions of its own
 *   honest    what cannot be done is refused in words, and nothing moves
 *
 * `ACTIONS` has a row for every action; a new action with no row fails here.
 */
import { describe, expect, test } from "vitest";
import { appTools, type AppPreview, type AppTool } from "rift-ds/app/server";
import { ACCOUNTS, CAR_LOAN_SCHEDULE, FAMILY_TODAY, HOLDINGS, LEDGER, MEMBERS, MONTHS, MONTH_SPENDING, MORTGAGE_SCHEDULE, RECURRING, TRANSACTIONS, accessOf, balanceOf, holdingValue, money } from "@/data/family-ledger";
import { SUGGESTION_MAX_CHARS } from "rift-ds/chat";
import { STARTER_PATHS, startersFor } from "@/components/demos/family/starters";
import { createFamilyServer } from "./family/server";
import { FAMILY_PATH, familyApp, monthsIn } from "./family/features";

const VANESSA = { id: "vanessa", name: "Vanessa Bennett", team: "bennett" };
const KURT = { id: "kurt", name: "Kurt Bennett", team: "bennett" };
const MIA = { id: "mia", name: "Mia Bennett", team: "bennett" };

type Row = Record<string, unknown>;
interface Found {
  count: number;
  sum?: { field: string; total: string };
  records: Row[];
  error?: string;
}
interface Proposed {
  proposed?: boolean;
  made?: boolean;
  title?: string;
  will?: Record<string, string>;
  moved?: Record<string, string>;
  left_alone?: Record<string, number>;
  error?: string;
  next?: string;
  change_id?: string;
  applied?: boolean;
}

/** A household of its own, and the two sets of tools over it. */
function household(person = VANESSA) {
  const server = createFamilyServer({ history: false, person: () => person });
  const tool = (tools: readonly AppTool[], name: string) => tools.find((row) => row.name === name)!;
  const mine = server.chat.tools;
  const run = async (tools: readonly AppTool[], name: string, args: Row, at: Parameters<AppTool["run"]>[1]) => {
    const result = await tool(tools, name).run(args, at);
    return { ...result, json: JSON.parse(result.text) as Row };
  };
  const find = async (kind: string, args: Row = {}) => (await run(mine, "find_records", { kind, ...args }, { person })).json as unknown as Found;
  const one = async (kind: string, id: string) => (await find(kind, { where: [{ field: "id", op: "is", value: id }] })).records[0];
  const propose = async (action: string, records: string[] = [], params: Row = {}) => {
    const result = await run(mine, "propose_change", { action, records, params }, { person });
    return { said: result.json as Proposed, preview: result.preview as AppPreview | undefined };
  };
  /** The person's press on the card. */
  const press = async (preview: AppPreview, answer: "once" | "always" | "no" = "once") => {
    const after = await server.answer(person, preview.id, answer);
    return answer !== "no" && after.status === "open" ? server.confirm(person, preview.id) : after;
  };
  /** Ask for a change and see it through, whatever its permission starts at. */
  const make = async (action: string, records: string[] = [], params: Row = {}) => {
    const { said, preview } = await propose(action, records, params);
    if (!preview) throw new Error(`${action} proposed nothing: ${JSON.stringify(said)}`);
    return preview.status === "confirmed" ? preview : press(preview);
  };
  return { server, person, find, one, propose, press, make, run, mine };
}

const dollars = (cents: number) => money(cents);
const total = (rows: readonly { amount: number }[]) => rows.reduce((sum, row) => sum + row.amount, 0);
const seen = (viewer: "vanessa" | "kurt" | "mia" | "mark") => ACCOUNTS.filter((account) => accessOf(account, viewer) !== "none");

/* ------------------------------------------------------------------ reach */

describe("reach: what a parent asks is a find away, and the figure is the ledger's", () => {
  const h = household();

  test("How much is in the Family Account?", async () => {
    const found = await h.find("accounts", { search: "Family Account" });
    expect(found.records[0].balance).toBe(dollars(balanceOf(ACCOUNTS.find((row) => row.id === "family")!)));
  });

  test("How much cash do we have across every bank?", async () => {
    const chequing = await h.find("accounts", { where: [{ field: "kind", op: "is", value: "chequing" }], sum: "balance" });
    const savings = await h.find("accounts", { where: [{ field: "kind", op: "is", value: "savings" }], sum: "balance" });
    const cash = seen("vanessa").filter((row) => row.kind === "chequing" || row.kind === "savings");
    expect(Math.round((Number(chequing.sum!.total) + Number(savings.sum!.total)) * 100)).toBe(cash.reduce((sum, row) => sum + balanceOf(row), 0));
  });

  test("What do we owe on the credit cards, and what are their limits?", async () => {
    const cards = await h.find("accounts", { where: [{ field: "kind", op: "is", value: "credit card" }], sum: "balance" });
    const owed = ACCOUNTS.filter((row) => row.kind === "credit card");
    expect(cards.sum!.total).toBe(dollars(owed.reduce((sum, row) => sum + balanceOf(row), 0)));
    expect(cards.records.every((row) => Number(row.creditLimit) > 0)).toBe(true);
  });

  test("When is my Visa payment due, and how much is the least I can pay?", async () => {
    const visa = (await h.find("accounts", { search: "Cash Back Visa" })).records[0];
    expect(visa.paymentDue, "a credit card says when its payment is due").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(String(visa.paymentDue) > FAMILY_TODAY).toBe(true);
    expect(Number(visa.minimumPayment), "a credit card says the least it takes").toBeGreaterThan(0);
  });

  test("What is our net worth today? The accounts and the home add up to the month's figure", async () => {
    const accounts = await h.find("accounts", { sum: "balance" });
    const home = (await h.find("home")).records[0];
    const month = (await h.find("months", { where: [{ field: "month", op: "is", value: FAMILY_TODAY.slice(0, 7) }] })).records[0];
    expect(Math.round((Number(accounts.sum!.total) + Number(home.value)) * 100)).toBe(Math.round(Number(month.netWorth) * 100));
  });

  test("What did we spend on groceries in November? Transactions and the month's report agree", async () => {
    const found = await h.find("transactions", { where: [{ field: "category", op: "is", value: "Groceries" }, { field: "date", op: "at_least", value: "2026-11-01" }, { field: "date", op: "at_most", value: "2026-11-30" }], sum: "amount" });
    const rows = TRANSACTIONS.filter((row) => row.category === "Groceries" && row.date.startsWith("2026-11") && seen("vanessa").some((account) => account.id === row.account));
    expect(found.count).toBe(rows.length);
    expect(found.sum!.total).toBe(dollars(total(rows)));
    const report = (await h.find("month-spending", { where: [{ field: "month", op: "is", value: "2026-11" }, { field: "category", op: "is", value: "Groceries" }] })).records[0];
    expect(report.amount).toBe(dollars(MONTH_SPENDING.find((row) => row.month === "2026-11" && row.category === "Groceries")!.amount));
  });

  test("How much have we spent at Costco since September?", async () => {
    const found = await h.find("transactions", { search: "costco", sum: "amount" });
    const rows = TRANSACTIONS.filter((row) => /costco/i.test(row.payee));
    expect(rows.length).toBeGreaterThan(0);
    expect(found.sum!.total).toBe(dollars(total(rows)));
  });

  test("What were the last five things on Mia's account? (typed with a plain apostrophe)", async () => {
    const found = await h.find("transactions", { where: [{ field: "accountName", op: "is", value: "Mia's Youth Account" }], sort: "date", order: "desc", limit: 5 });
    const rows = TRANSACTIONS.filter((row) => row.account === "mia-chequing").sort((a, b) => b.date.localeCompare(a.date));
    expect(found.count).toBe(rows.length);
    expect(found.records.map((row) => row.date)).toEqual(rows.slice(0, 5).map((row) => row.date));
  });

  test("What was our biggest purchase this month?", async () => {
    const found = await h.find("transactions", { where: [{ field: "date", op: "at_least", value: "2026-12-01" }, { field: "method", op: "is", value: "Card" }], sort: "amount", order: "asc", limit: 1 });
    const rows = TRANSACTIONS.filter((row) => row.date >= "2026-12-01" && row.method === "Card" && seen("vanessa").some((account) => account.id === row.account)).sort((a, b) => a.amount - b.amount);
    expect(found.records[0].amount).toBe(dollars(rows[0].amount));
    expect(found.records[0].payee).toBe(rows[0].payee);
  });

  test("How much pay came in during November?", async () => {
    const found = await h.find("transactions", { where: [{ field: "method", op: "is", value: "Payroll" }, { field: "date", op: "at_least", value: "2026-11-01" }, { field: "date", op: "at_most", value: "2026-11-30" }], sum: "amount" });
    const rows = TRANSACTIONS.filter((row) => row.method === "Payroll" && row.date.startsWith("2026-11") && seen("vanessa").some((account) => account.id === row.account));
    expect(found.sum!.total).toBe(dollars(total(rows)));
  });

  test("When is the next payday, mine and Kurt's?", async () => {
    const members = (await h.find("members", { where: [{ field: "role", op: "is", value: "parent" }] })).records;
    for (const member of members) {
      expect(member.nextPay, `${String(member.name)} has a next payday`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(String(member.nextPay) > FAMILY_TODAY).toBe(true);
      expect(new Date(`${String(member.nextPay)}T12:00:00Z`).getUTCDay(), "a Friday").toBe(5);
    }
    /* Each parent is paid on their own week. */
    expect(members[0].nextPay).not.toBe(members[1].nextPay);
  });

  test("Which bills come out in the next seven days?", async () => {
    const found = await h.find("bills", { where: [{ field: "nextDue", op: "at_most", value: "2026-12-22" }, { field: "status", op: "is", value: "active" }], sort: "nextDue", sum: "amount" });
    const due = RECURRING.filter((row) => row.cadence !== "Yearly" && row.day > 15 && row.day <= 22);
    expect(found.records.map((row) => row.id).sort()).toEqual(due.map((row) => row.id).sort());
    expect(found.sum!.total).toBe(dollars(total(due)));
  });

  test("Which subscriptions are worth a second look, and what would dropping them save?", async () => {
    const found = await h.find("bills", { where: [{ field: "flag", op: "not_empty" }], sum: "amount" });
    const flagged = RECURRING.filter((row) => row.flag);
    expect(found.count).toBe(flagged.length);
    expect(found.sum!.total).toBe(dollars(total(flagged)));
    expect(found.records.every((row) => String(row.note).length > 10 && String(row.accountName).length > 0), "each says why, and which account pays it").toBe(true);
  });

  test("What do we still owe on the mortgage, at what rate, and how much interest have we paid this year?", async () => {
    const mortgage = await h.one("accounts", "mortgage");
    expect(mortgage.balance).toBe(dollars(balanceOf(ACCOUNTS.find((row) => row.id === "mortgage")!)));
    expect(Number(mortgage.rate)).toBeGreaterThan(0);
    const paid = await h.find("mortgage-payments", { where: [{ field: "year", op: "is", value: 2026 }, { field: "status", op: "is", value: "paid" }], sum: "interest" });
    const rows = MORTGAGE_SCHEDULE.filter((row) => row.date.startsWith("2026") && row.date <= FAMILY_TODAY);
    expect(paid.count).toBe(rows.length);
    expect(paid.sum!.total).toBe(dollars(rows.reduce((sum, row) => sum + row.interest, 0)));
  });

  test("When is the mortgage paid off, when does it renew, and when is the car paid off?", async () => {
    const last = (await h.find("mortgage-payments", { sort: "date", order: "desc", limit: 1 })).records[0];
    expect(last.date).toBe(MORTGAGE_SCHEDULE[MORTGAGE_SCHEDULE.length - 1].date);
    expect(last.balance).toBe("0.00");
    const mortgage = await h.one("accounts", "mortgage");
    expect(mortgage.renews, "the mortgage says when its term renews").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const car = (await h.find("car-loan-payments", { sort: "date", order: "desc", limit: 1 })).records[0];
    expect(car.date).toBe(CAR_LOAN_SCHEDULE[CAR_LOAN_SCHEDULE.length - 1].date);
  });

  test("What is the house worth, what did we pay, and what sold nearby?", async () => {
    const home = (await h.find("home")).records[0];
    expect(Number(home.value)).toBeGreaterThan(Number(home.paid));
    const sales = await h.find("home-sales", { sort: "sold", order: "desc" });
    expect(sales.count).toBeGreaterThan(3);
    expect(sales.records[0].price).toBeTruthy();
  });

  test("Did we bring in more in 2026 than 2025, and what did we keep?", async () => {
    for (const year of [2025, 2026]) {
      const found = await h.find("months", { where: [{ field: "year", op: "is", value: year }], sum: "income" });
      expect(found.sum!.total).toBe(dollars(MONTHS.filter((row) => row.month.startsWith(String(year))).reduce((sum, row) => sum + row.income, 0)));
    }
    const kept = await h.find("months", { where: [{ field: "year", op: "is", value: 2026 }], sum: "kept" });
    expect(kept.sum!.total).toBe(dollars(MONTHS.filter((row) => row.month.startsWith("2026")).reduce((sum, row) => sum + row.income - row.spending, 0)));
  });

  test("Where did last month's money go, biggest first?", async () => {
    const found = await h.find("month-spending", { where: [{ field: "month", op: "is", value: "2026-11" }], sort: "amount", order: "desc", limit: 25, sum: "amount" });
    const rows = MONTH_SPENDING.filter((row) => row.month === "2026-11").sort((a, b) => b.amount - a.amount);
    expect(found.records[0].category).toBe(rows[0].category);
    expect(found.sum!.total).toBe(dollars(total(rows)));
  });

  test("What is in my RRSP, which holding has done best, and is anything down?", async () => {
    const mine = await h.find("holdings", { where: [{ field: "accountName", op: "is", value: "Vanessa's RRSP" }], sum: "value" });
    const held = HOLDINGS.filter((row) => row.account === "vanessa-rrsp");
    expect(mine.count).toBe(held.length);
    expect(Math.abs(Number(mine.sum!.total) - held.reduce((sum, row) => sum + holdingValue(row), 0) / 100), "to the dollar").toBeLessThan(held.length);
    const best = (await h.find("holdings", { sort: "gain", order: "desc", limit: 1 })).records[0];
    expect(Number(best.gain)).toBeGreaterThan(0);
    const down = await h.find("holdings", { where: [{ field: "gain", op: "below", value: 0 }] });
    expect(down.count).toBeGreaterThan(0);
    expect(down.records.every((row) => Number(row.gain) < 0)).toBe(true);
  });

  test("What does Kurt earn, and where does he work?", async () => {
    const kurt = (await h.find("members", { search: "kurt" })).records[0];
    const job = MEMBERS.find((row) => row.id === "kurt")!.job!;
    expect(kurt.salary).toBe(dollars(job.salary));
    expect(kurt.employer).toBe(job.employer);
  });

  test("When does Mia get her allowance next, how much, and from which account?", async () => {
    const found = await h.find("schedules", { search: "allowance" });
    expect(found.records[0]).toMatchObject({ amount: "15.00", cadence: "Weekly", fromName: "Family Account", toName: "Mia’s Youth Account", status: "active" });
    expect(String(found.records[0].next) > FAMILY_TODAY).toBe(true);
  });

  test("What are Mia's card limits, and is her card locked?", async () => {
    const mia = await h.one("accounts", "mia-chequing");
    expect(Number(mia.cardDailyLimit)).toBeGreaterThan(0);
    expect(Number(mia.cardMonthlyLimit)).toBeGreaterThan(Number(mia.cardDailyLimit));
    expect(mia.cardLocked).toBe(false);
  });

  test("Who can move money out of the Family Account, and who can only see Mia's?", async () => {
    const family = await h.one("accounts", "family");
    expect(family.admins, "an account names its admins").toEqual(["vanessa", "kurt"]);
    const mia = await h.one("accounts", "mia-chequing");
    expect(mia.admins).toEqual(["vanessa", "kurt"]);
    expect(mia.viewers, "a child sees her own account").toEqual(["mia"]);
    const kurt = await h.one("accounts", "kurt-chequing");
    expect(kurt.access).toBe("view");
  });

  test("What are the Family Account's details for a direct deposit?", async () => {
    const family = await h.one("accounts", "family");
    expect(String(family.depositDetails), "a Rift account gives its transit, institution and account numbers").toMatch(/\d{5}.*\d{3}.*\d{7}/);
  });

  test("Who can I send money to, and when did I last pay Mark Delaney?", async () => {
    const found = await h.find("recipients", { search: "delaney" });
    const last = TRANSACTIONS.filter((row) => /Mark Delaney/.test(row.payee)).sort((a, b) => b.date.localeCompare(a.date))[0];
    expect(found.records[0].lastPaid).toBe(last.date);
    expect((await h.find("recipients")).count).toBeGreaterThanOrEqual(5);
  });

  test("Is my T4 in yet, and where is November's Visa statement?", async () => {
    const slips = await h.find("documents", { search: "T4" });
    expect(slips.count).toBeGreaterThan(0);
    expect(slips.records.every((row) => row.status === "ready" || row.status === "expected")).toBe(true);
    const statement = await h.find("documents", { where: [{ field: "accountName", op: "contains", value: "Cash Back Visa" }, { field: "period", op: "is", value: "November 2026" }] });
    expect(statement.count).toBe(1);
    expect(statement.records[0].status).toBe("ready");
  });

  test("Which papers are we still waiting on for taxes?", async () => {
    const waiting = await h.find("documents", { where: [{ field: "status", op: "is", value: "expected" }], sort: "issued" });
    expect(waiting.count).toBeGreaterThan(0);
    expect(waiting.records.every((row) => String(row.issued) > FAMILY_TODAY)).toBe(true);
  });

  test("Every kind of record is listed to the assistant and answers a find", async () => {
    for (const entity of h.server.app.entities) {
      const found = await h.find(entity.id, { limit: 1 });
      expect(found.count, entity.id).toBeGreaterThan(0);
      expect(h.server.chat.system).toContain(`\`${entity.id}\``);
    }
  });
});

/* --------------------------------------------------------------------- do */

interface Ask {
  /** What the parent says. */
  says: string;
  records?: string[];
  params?: Row;
  /** Something to do first, so the request makes sense. */
  first?: (h: ReturnType<typeof household>) => Promise<unknown>;
  /** What must be true once it is made. */
  then: (h: ReturnType<typeof household>) => Promise<void>;
}

const balance = async (h: ReturnType<typeof household>, id: string) => Number((await h.one("accounts", id)).balance);

const ACTIONS: Record<string, Ask> = {
  "move-money": {
    says: "Move $50 from the family account to Mia's savings for her birthday",
    records: ["family"],
    params: { to: "Mia's Youth Savings", amount: "50.00", note: "Birthday" },
    then: async (h) => {
      expect(await balance(h, "family")).toBeCloseTo(3110.75 - 50, 2);
      expect(await balance(h, "mia-savings")).toBeCloseTo(491.2 + 50, 2);
      const rows = await h.find("transactions", { where: [{ field: "note", op: "is", value: "Birthday" }] });
      expect(rows.count, "both halves carry the memo").toBe(2);
      expect(rows.records.map((row) => row.date)).toEqual([FAMILY_TODAY, FAMILY_TODAY]);
    },
  },
  "send-money": {
    says: "Send Priya $45 for babysitting",
    records: ["Family Account"],
    params: { rail: "e-transfer", to: "Priya Nair", amount: "45.00", note: "Babysitting" },
    then: async (h) => {
      expect(await balance(h, "family")).toBeCloseTo(3110.75 - 45, 2);
      expect((await h.one("recipients", "priya-nair")).lastPaid).toBe(FAMILY_TODAY);
      const sent = await h.find("transactions", { where: [{ field: "payee", op: "contains", value: "Priya Nair" }] });
      expect(sent.records[0]).toMatchObject({ amount: "-45.00", accountName: "Family Account", method: "e-Transfer" });
    },
  },
  "send-wire": {
    says: "Wire $2,000 to Ruth Bennett in Halifax",
    records: ["family"],
    params: { to: "Ruth Bennett", amount: "2000.00" },
    then: async (h) => {
      expect(await balance(h, "family"), "the wire and its $15 fee").toBeCloseTo(3110.75 - 2015, 2);
    },
  },
  "set-card-limits": {
    says: "Drop Mia's card to $25 a day",
    records: ["mia-chequing"],
    params: { cardDailyLimit: "25.00" },
    then: async (h) => {
      const mia = await h.one("accounts", "mia-chequing");
      expect(mia.cardDailyLimit).toBe("25.00");
      expect(mia.cardMonthlyLimit, "what was not asked for stays").toBe("200.00");
    },
  },
  "lock-card": {
    says: "Lock Mia's card, she lost it",
    records: ["mia-chequing"],
    then: async (h) => expect((await h.one("accounts", "mia-chequing")).cardLocked).toBe(true),
  },
  "unlock-card": {
    says: "She found it, unlock Mia's card",
    records: ["mia-chequing"],
    first: (h) => h.make("lock-card", ["mia-chequing"]),
    then: async (h) => expect((await h.one("accounts", "mia-chequing")).cardLocked).toBe(false),
  },
  "rename-account": {
    says: "Call the Tangerine savings our Vacation fund",
    records: ["joint-savings"],
    params: { name: "Vacation fund" },
    then: async (h) => expect((await h.one("accounts", "joint-savings")).name).toBe("Vacation fund"),
  },
  "reorder-account": {
    says: "Put the joint chequing at the top of the list",
    records: ["joint-chequing"],
    params: { position: 1 },
    then: async (h) => {
      expect((await h.one("accounts", "joint-chequing")).order).toBe(1);
      const orders = (await h.find("accounts", { limit: 25 })).records.map((row) => row.order as number).sort((a, b) => a - b);
      expect(orders, "no two share a place").toEqual(orders.map((_, index) => index + 1));
    },
  },
  "connect-account": {
    says: "Connect my Scotiabank Visa",
    params: { found: "scotia-visa", owner: "mine" },
    then: async (h) => {
      const found = await h.find("accounts", { where: [{ field: "institution", op: "contains", value: "Scotia" }] });
      expect(found.count).toBe(1);
      expect(found.records[0]).toMatchObject({ kind: "credit card", access: "control" });
    },
  },
  "set-account-limits": {
    says: "Mia's account shouldn't send more than $40 at a time",
    records: ["mia-chequing"],
    params: { sendLimit: "40.00" },
    then: async (h) => {
      expect((await h.one("accounts", "mia-chequing")).sendLimit).toBe("40.00");
      const over = await h.propose("move-money", ["mia-chequing"], { to: "mia-savings", amount: "60.00" });
      expect(JSON.stringify(over.said), "the new limit holds the next payment").toMatch(/limit|\$40/i);
      expect(await balance(h, "mia-chequing")).toBeCloseTo(167.66, 2);
    },
  },
  "set-account-access": {
    says: "Let Mark see Mia's savings too",
    records: ["mia-savings"],
    params: { people: ["mark"], level: "viewer" },
    then: async (h) => {
      const account = await h.one("accounts", "mia-savings");
      expect(account.viewers).toEqual(["mia", "mark"]);
      expect(account.access).toBe("control");
    },
  },
  "add-card": {
    says: "Add a debit card to the new Hockey account, $100 a day",
    first: (h) => h.make("open-account", [], { kind: "chequing", holder: "mark", nickname: "Hockey" }),
    records: ["Hockey"],
    params: { cardDailyLimit: "100.00", cardMonthlyLimit: "500.00" },
    then: async (h) => {
      const hockey = (await h.find("accounts", { search: "Hockey" })).records[0];
      expect(hockey).toMatchObject({ cardDailyLimit: "100.00", cardMonthlyLimit: "500.00", cardLocked: false });
    },
  },
  "open-account": {
    says: "Open a savings account for Mark called Hockey fund",
    params: { kind: "savings", holder: "mark", nickname: "Hockey fund" },
    then: async (h) => {
      const opened = (await h.find("accounts", { search: "Hockey fund" })).records[0];
      expect(opened).toMatchObject({ institution: "Rift", kind: "savings", balance: "0.00", access: "control" });
      expect(String(opened.owners)).toMatch(/Mark/);
    },
  },
  "close-account": {
    says: "We never used the Hockey account, close it",
    first: async (h) => {
      await h.make("open-account", [], { kind: "savings", holder: "mark", nickname: "Hockey" });
      await h.make("schedule-transfer", [], { from: "family", to: "Hockey", amount: "10.00", cadence: "Monthly", start: "2027-01-01" });
    },
    records: ["Hockey"],
    then: async (h) => {
      expect((await h.find("accounts", { search: "Hockey" })).count).toBe(0);
      expect((await h.find("schedules", { where: [{ field: "toName", op: "is", value: "Hockey" }] })).count, "what was scheduled into it ends with it").toBe(0);
    },
  },
  "buy-investment": {
    says: "Put $500 into XEQT from the family account",
    records: ["family"],
    params: { symbol: "XEQT", amount: "500.00" },
    then: async (h) => {
      expect(await balance(h, "family")).toBeCloseTo(3110.75 - 500, 2);
      const held = await h.find("holdings", { where: [{ field: "symbol", op: "is", value: "XEQT" }] });
      expect(held.records[0]).toMatchObject({ accountName: "Rift Invest TFSA", value: "500.00" });
      expect(await balance(h, "rift-invest")).toBeCloseTo(500, 2);
    },
  },
  "pay-bill": {
    says: "Pay the gas bill now from the family account",
    records: ["family"],
    params: { bill: "Enbridge Gas" },
    then: async (h) => {
      expect(await balance(h, "family")).toBeCloseTo(3110.75 - 148.6, 2);
      expect((await h.one("bills", "gas")).nextDue).toBe("2027-01-18");
      const paid = await h.find("transactions", { where: [{ field: "payee", op: "contains", value: "Enbridge" }, { field: "date", op: "is", value: FAMILY_TODAY }] });
      expect(paid.records[0]).toMatchObject({ amount: "-148.60", accountName: "Family Account" });
    },
  },
  "add-recipient": {
    says: "Save Sam Okafor as a recipient, he coaches Mark, sam.okafor@example.com",
    params: { name: "Sam Okafor", contact: "sam.okafor@example.com", relation: "Mark’s coach" },
    then: async (h) => expect((await h.find("recipients", { search: "okafor" })).records[0]).toMatchObject({ name: "Sam Okafor", lastPaid: null }),
  },
  "schedule-transfer": {
    says: "Start giving Mia $10 every two weeks into her savings, from January 1",
    params: { from: "family", to: "mia-savings", amount: "10.00", cadence: "Every two weeks", start: "2027-01-01", name: "Mia’s savings top-up" },
    then: async (h) => {
      const made = (await h.find("schedules", { search: "top-up" })).records[0];
      expect(made).toMatchObject({ fromName: "Family Account", toName: "Mia’s Youth Savings", amount: "10.00", cadence: "Every two weeks", next: "2027-01-01", status: "active" });
      expect(await balance(h, "family"), "nothing moves today").toBeCloseTo(3110.75, 2);
    },
  },
  "change-schedule": {
    says: "Raise Mia's allowance to $20",
    records: ["Mia's allowance"],
    params: { amount: "20.00" },
    then: async (h) => expect(await h.one("schedules", "allowance")).toMatchObject({ amount: "20.00", cadence: "Weekly" }),
  },
  "pause-schedule": {
    says: "Pause Mia's allowance",
    records: ["allowance"],
    then: async (h) => expect((await h.one("schedules", "allowance")).status).toBe("paused"),
  },
  "resume-schedule": {
    says: "Start Mia's allowance again",
    records: ["allowance"],
    first: (h) => h.make("pause-schedule", ["allowance"]),
    then: async (h) => expect((await h.one("schedules", "allowance")).status).toBe("active"),
  },
  "create-report": {
    says: "Make me a report of what we spent eating out over the last 12 months, call it Eating out",
    params: { name: "Eating out", shows: "spending", period: "last-12-months", category: "Eating out" },
    then: async (h) => expect((await h.find("saved-reports", { search: "eating out" })).records[0]).toMatchObject({ name: "Eating out", shows: "spending", period: "last-12-months", category: "Eating out", made: FAMILY_TODAY }),
  },
  "delete-report": {
    says: "Delete the groceries report",
    records: ["Groceries this year"],
    then: async (h) => expect((await h.find("saved-reports")).records).toHaveLength(0),
  },
  "cancel-schedule": {
    says: "Stop the monthly move into Mia's savings for good",
    records: ["mia-saving"],
    then: async (h) => expect((await h.one("schedules", "mia-saving")).status).toBe("cancelled"),
  },
  recategorize: {
    says: "File the Costco runs under Shopping",
    records: TRANSACTIONS.filter((row) => /costco/i.test(row.payee)).map((row) => row.id),
    params: { category: "Shopping" },
    then: async (h) => {
      const costco = await h.find("transactions", { search: "costco", limit: 25 });
      expect(costco.records.every((row) => row.category === "Shopping")).toBe(true);
    },
  },
  "set-avatar": {
    says: "Make Mark's avatar pixel art",
    records: ["mark"],
    params: { style: "pixel" },
    then: async (h) => expect((await h.one("members", "mark")).avatar).toBe("pixel"),
  },
  "update-home-value": {
    says: "I think the house is worth $810,000",
    records: ["home"],
    params: { value: "810000.00" },
    then: async (h) => expect((await h.find("home")).records[0]).toMatchObject({ value: "810000.00", valueFrom: "own" }),
  },
  "use-sales-estimate": {
    says: "Go back to the estimate from nearby sales",
    records: ["home"],
    first: (h) => h.make("update-home-value", ["home"], { value: "810000.00" }),
    then: async (h) => expect((await h.find("home")).records[0]).toMatchObject({ value: "784000.00", valueFrom: "sales" }),
  },
  "cancel-bill": {
    says: "Cancel the gym, nobody goes",
    records: ["GoodLife Fitness"],
    then: async (h) => expect((await h.one("bills", "gym")).status).toBe("cancelled"),
  },
  "resume-bill": {
    says: "We do want the gym after all, start it again",
    records: ["GoodLife Fitness"],
    first: (h) => h.make("cancel-bill", ["gym"]),
    then: async (h) => expect((await h.one("bills", "gym")).status).toBe("active"),
  },
  "keep-bill": {
    says: "Netflix is fine, keep it",
    records: ["netflix"],
    then: async (h) => expect((await h.one("bills", "netflix")).flag).toBeNull(),
  },
  "sell-investment": {
    says: "Sell $200 of the XEQT",
    first: (h) => h.make("buy-investment", ["family"], { symbol: "XEQT", amount: "500.00" }),
    records: ["XEQT in Rift Invest TFSA"],
    params: { amount: "200.00" },
    then: async (h) => {
      expect(await balance(h, "family")).toBeCloseTo(3110.75 - 500 + 200, 2);
      expect((await h.find("holdings", { where: [{ field: "symbol", op: "is", value: "XEQT" }] })).records[0].value).toBe("300.00");
    },
  },
};

const snapshot = async (h: ReturnType<typeof household>) => {
  const all: Record<string, unknown> = {};
  for (const entity of h.server.app.entities) all[entity.id] = (await h.server.read(h.person, entity.id)).map((record) => ({ id: record.id, values: record.values }));
  return JSON.stringify(all);
};

describe("do: every action is made from a chat, lands, is logged and is taken back", () => {
  test("every action the app declares has a case", () => {
    expect(Object.keys(ACTIONS).sort()).toEqual(household().server.app.actions.map((action) => action.id).sort());
  });

  for (const [action, ask] of Object.entries(ACTIONS)) {
    test(`${action}: “${ask.says}”`, async () => {
      const h = household();
      await ask.first?.(h);
      const before = await snapshot(h);
      const { said, preview } = await h.propose(action, ask.records, ask.params);
      expect(said.error, JSON.stringify(said)).toBeUndefined();
      expect(preview, JSON.stringify(said)).toBeDefined();
      /* Its permission starts where its impact puts it: the most harmful ask first. */
      const starts = h.server.app.action(action)!.impact === "high" ? "open" : "confirmed";
      expect(preview!.status, "its starting permission follows its impact").toBe(starts);
      if (starts === "open") {
        expect(said.proposed).toBe(true);
        expect(await snapshot(h), "nothing moves before the card is answered").toBe(before);
        expect(Object.keys(said.will ?? {}).length, "the card says what will change").toBeGreaterThan(0);
        expect((await h.press(preview!)).status).toBe("confirmed");
      } else {
        expect(said.made).toBe(true);
        expect(Object.keys(said.moved ?? {}).length, "the card says what changed").toBeGreaterThan(0);
      }
      await ask.then(h);
      /* It is in the log, as the assistant's, with what moved. */
      const log = await h.server.log(h.person, 1);
      expect(log[0]).toMatchObject({ action, source: "assistant" });
      /* Undo puts every record back, unless the action says it cannot be. */
      if (typeof h.server.app.action(action)!.undo === "object") {
        await expect(h.server.undo(h.person, log[0].id)).rejects.toThrow();
      } else {
        await h.server.undo(h.person, log[0].id);
        expect(await snapshot(h), "Undo puts every record back").toBe(before);
      }
    });
  }
});

/* ------------------------------------------------------------------ allow */

describe("allow: one permission an action, the same for all of them", () => {
  for (const [action, ask] of Object.entries(ACTIONS)) {
    test(`${action}: blocked changes nothing, Ask first waits, a no is a no, Always allow acts at once`, async () => {
      const h = household();
      await ask.first?.(h);
      const before = await snapshot(h);

      await h.server.setPermission(h.person, "assistant", action, "blocked");
      const blocked = await h.propose(action, ask.records, ask.params);
      expect(blocked.preview?.step.step).toBe("refuse");
      expect(blocked.said.will, "a blocked change's figures stay out of the reply").toBeUndefined();
      expect(blocked.said.next).toMatch(/Permissions page/);
      await expect(h.server.answer(h.person, blocked.preview!.id, "once"), "a card cannot lift a block").rejects.toThrow(/blocked/i);
      expect(await snapshot(h)).toBe(before);

      await h.server.setPermission(h.person, "assistant", action, "ask");
      const asked = await h.propose(action, ask.records, ask.params);
      expect(asked.preview?.status).toBe("open");
      /* The assistant has a card in front of the person, and allowing the change there is what makes it. */
      expect(asked.preview?.step.step).toBe("confirm");
      expect(await snapshot(h)).toBe(before);
      expect((await h.press(asked.preview!, "no")).status).not.toBe("confirmed");
      expect(await snapshot(h), "a no changes nothing").toBe(before);

      const again = await h.propose(action, ask.records, ask.params);
      expect((await h.press(again.preview!, "always")).status, "Always allow makes this one").toBe("confirmed");
      expect(await snapshot(h)).not.toBe(before);
      expect((await h.server.state(h.person)).permissions.assistant.find((row) => row.id === action)?.permission).toBe("always");
      /* And the next one needs no card. */
      expect((await h.propose(action, ask.records, ask.params)).preview?.status === "open").toBe(false);
    });
  }

  test("a message that is typed confirms nothing, whatever it says", async () => {
    const h = household();
    const { preview } = await h.propose("move-money", ["family"], { to: "mia-savings", amount: "50.00" });
    const lines = await h.server.chat.lines(h.person, { path: null });
    expect(lines).toMatch(/typed, not pressed/);
    expect((await h.server.look(h.person, preview!.id)).status).toBe("open");
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
  });

  test("a press that was already made is not made twice", async () => {
    const h = household();
    const { preview } = await h.propose("move-money", ["family"], { to: "mia-savings", amount: "50.00" });
    await h.press(preview!);
    await h.server.confirm(h.person, preview!.id);
    const pressed = await h.run(h.mine, "propose_change", { action: "move-money", records: ["family"], params: { to: "mia-savings", amount: "50.00" } }, { person: h.person, pressed: true });
    expect(pressed.json.proposed).toBe(false);
    expect(await balance(h, "family")).toBeCloseTo(3110.75 - 50, 2);
  });
});

/* ------------------------------------------------------------------ chain */

describe("chain: a request in several steps uses what the step before made", () => {
  test("Open a Vacation account, move $200 into it, and add $50 to it every month", async () => {
    const h = household();
    await h.make("open-account", [], { kind: "savings", holder: "joint", nickname: "Vacation" });
    await h.make("move-money", ["family"], { to: "Vacation", amount: "200.00" });
    await h.make("schedule-transfer", [], { from: "family", to: "Vacation", amount: "50.00", cadence: "Monthly", start: "2027-01-01" });
    const vacation = (await h.find("accounts", { search: "Vacation" })).records[0];
    expect(vacation.balance).toBe("200.00");
    expect((await h.find("schedules", { where: [{ field: "toName", op: "is", value: "Vacation" }] })).count).toBe(1);
  });

  test("Money moves out of an account opened a moment ago, and it can be scheduled from", async () => {
    const h = household();
    await h.make("open-account", [], { kind: "chequing", holder: "joint", nickname: "Bills" });
    await h.make("move-money", ["family"], { to: "Bills", amount: "400.00" });
    await h.make("move-money", ["Bills"], { to: "family", amount: "100.00" });
    expect((await h.find("accounts", { search: "Bills" })).records[0].balance).toBe("300.00");
    const scheduled = await h.propose("schedule-transfer", [], { from: "Bills", to: "mia-savings", amount: "10.00", cadence: "Monthly", start: "2027-01-01" });
    expect(scheduled.said.error, "a Rift account opened since the seed can be a schedule's source").toBeUndefined();
    expect(scheduled.preview).toBeDefined();
  });

  test("Save a new recipient, pay them, and take the payment back", async () => {
    const h = household();
    await h.make("add-recipient", [], { name: "Sam Okafor", contact: "sam.okafor@example.com", relation: "Mark’s coach" });
    const sent = await h.make("send-money", ["family"], { rail: "e-transfer", to: "Sam Okafor", amount: "60.00" });
    expect((await h.find("recipients", { search: "okafor" })).records[0].lastPaid).toBe(FAMILY_TODAY);
    const log = await h.server.log(h.person, 1);
    expect(log[0].id).toBeTruthy();
    expect(sent.status).toBe("confirmed");
    await h.server.undo(h.person, log[0].id);
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
    expect((await h.find("recipients", { search: "okafor" })).records[0].lastPaid).toBeNull();
  });

  test("Find what is worth a second look, cancel the two that double up, keep the rest, and the saving falls", async () => {
    const h = household();
    const doubled = await h.find("bills", { where: [{ field: "flag", op: "is", value: "duplicate" }] });
    expect(doubled.count).toBe(2);
    await h.make("cancel-bill", [String(doubled.records[0].id)]);
    const rest = await h.find("bills", { where: [{ field: "flag", op: "not_empty" }, { field: "status", op: "is", value: "active" }] });
    await h.make("keep-bill", rest.records.map((row) => String(row.id)));
    const left = await h.find("bills", { where: [{ field: "flag", op: "not_empty" }, { field: "status", op: "is", value: "active" }] });
    expect(left.count).toBe(0);
  });

  test("Pay off Vanessa's Visa from the family account, and both sides show it", async () => {
    const h = household();
    const owed = -(await balance(h, "vanessa-visa"));
    await h.make("move-money", ["family"], { to: "Vanessa's Cash Back Visa", amount: owed.toFixed(2), note: "Visa in full" });
    expect(await balance(h, "vanessa-visa")).toBeCloseTo(0, 2);
    expect(await balance(h, "family")).toBeCloseTo(3110.75 - owed, 2);
  });

  test("Lock Mia's card, lower its limits while it is locked, then unlock it", async () => {
    const h = household();
    await h.make("lock-card", ["mia-chequing"]);
    await h.make("set-card-limits", ["mia-chequing"], { cardDailyLimit: "20.00", cardMonthlyLimit: "100.00" });
    await h.make("unlock-card", ["mia-chequing"]);
    expect(await h.one("accounts", "mia-chequing")).toMatchObject({ cardLocked: false, cardDailyLimit: "20.00", cardMonthlyLimit: "100.00" });
    const changes = (await h.run(h.mine, "recent_changes", { limit: 3 }, { person: h.person })).json.changes as Row[];
    expect(changes.map((row) => row.through)).toEqual(["Rift AI", "Rift AI", "Rift AI"]);
    expect(changes.map((row) => row.what).sort()).toEqual(["Mia’s Youth Account card locked", "Mia’s Youth Account card unlocked", "Mia’s Youth Account limits changed"]);
  });

  test("Buy, then sell, and the cash, the holding and the account's balance agree at each step", async () => {
    const h = household();
    await h.make("buy-investment", ["family"], { symbol: "VFV", amount: "1000.00" });
    await h.make("buy-investment", ["family"], { symbol: "VFV", amount: "250.00" });
    const held = (await h.find("holdings", { where: [{ field: "symbol", op: "is", value: "VFV" }] })).records;
    expect(held.length, "a second buy adds to the holding").toBe(1);
    expect(held[0].value).toBe("1250.00");
    await h.make("sell-investment", [String(held[0].id)], { amount: "1250.00" });
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
    expect(await balance(h, "rift-invest")).toBeCloseTo(0, 2);
  });

  test("A change made in chat moves this month's spending by category with it", async () => {
    const h = household();
    const month = FAMILY_TODAY.slice(0, 7);
    const groceries = async () => Number((await h.find("month-spending", { where: [{ field: "month", op: "is", value: month }, { field: "category", op: "is", value: "Groceries" }] })).records[0]?.amount ?? 0);
    const before = await groceries();
    const moved = (await h.find("transactions", { where: [{ field: "category", op: "is", value: "Groceries" }, { field: "date", op: "at_least", value: `${month}-01` }], limit: 1 })).records[0];
    await h.make("recategorize", [String(moved.id)], { category: "Shopping" });
    expect(await groceries(), "the month's report follows the transactions").toBeCloseTo(before + Number(moved.amount), 2);
  });
});

/* ------------------------------------------------------------------ agent */

describe("agent: over MCP, the same records and the same change, under its own permissions", () => {
  const connect = async (h: ReturnType<typeof household>, name = "Claude") => {
    const { id } = await h.server.connect(h.person, name);
    const tools = appTools(h.server, "agent");
    const at = { person: h.person, agent: { id, name } };
    const call = async (tool: string, args: Row = {}) => (await h.run(tools, tool, args, at)).json;
    return { id, call, tools, at };
  };

  test("its overview names every kind of record and every action", async () => {
    const h = household();
    const agent = await connect(h);
    const overview = await agent.call("app_overview");
    for (const entity of h.server.app.entities) expect(String(overview.app)).toContain(`\`${entity.id}\``);
    for (const action of h.server.app.actions) expect(String(overview.app)).toContain(`\`${action.id}\``);
    expect(overview.today).toBe(FAMILY_TODAY);
  });

  test("it reads the figures the assistant reads", async () => {
    const h = household();
    const agent = await connect(h);
    for (const entity of h.server.app.entities) {
      const theirs = await agent.call("find_records", { kind: entity.id, limit: 25 });
      const ours = await h.find(entity.id, { limit: 25 });
      expect(theirs.records, entity.id).toEqual(ours.records);
    }
  });

  for (const [action, ask] of Object.entries(ACTIONS)) {
    test(`${action}: an agent it always allows makes the change the assistant makes`, async () => {
      const mine = household();
      await ask.first?.(mine);
      const made = await mine.make(action, ask.records, ask.params);

      const h = household();
      await ask.first?.(h);
      const agent = await connect(h);
      await h.server.setPermission(h.person, agent.id, action, "always");
      const before = await snapshot(h);
      const preview = await agent.call("preview_change", { action, records: ask.records ?? [], params: ask.params ?? {} });
      expect(preview.error, JSON.stringify(preview)).toBeUndefined();
      expect(await snapshot(h), "a preview changes nothing").toBe(before);
      const applied = await agent.call("apply_change", { change_id: preview.change_id });
      expect(applied.applied, JSON.stringify(applied)).toBe(true);
      expect(applied.moved, "the same facts the assistant's card showed").toEqual(Object.fromEntries(made.facts.map((fact) => [fact.label, fact.value])));
      await ask.then(h);
      expect((await h.server.log(h.person, 1))[0]).toMatchObject({ action, source: "agent" });
      /* The same call again makes nothing new. */
      const after = await snapshot(h);
      await agent.call("apply_change", { change_id: preview.change_id });
      expect(await snapshot(h)).toBe(after);
    });
  }

  test("what the person lets the assistant do says nothing of the agent", async () => {
    const h = household();
    const agent = await connect(h);
    await h.server.setPermission(h.person, "assistant", "lock-card", "always");
    await h.server.setPermission(h.person, agent.id, "lock-card", "blocked");
    const preview = await agent.call("preview_change", { action: "lock-card", records: ["mia-chequing"] });
    const applied = preview.change_id ? await agent.call("apply_change", { change_id: preview.change_id }) : preview;
    expect(applied.applied).not.toBe(true);
    expect((await h.one("accounts", "mia-chequing")).cardLocked).toBe(false);
  });

  test("on Ask first the agent waits, and the person's yes on their page makes it", async () => {
    const h = household();
    const agent = await connect(h);
    const preview = await agent.call("preview_change", { action: "move-money", records: ["family"], params: { to: "mia-savings", amount: "30.00" } });
    const waiting = agent.call("apply_change", { change_id: preview.change_id });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await balance(h, "family"), "nothing moves while it waits").toBeCloseTo(3110.75, 2);
    expect((await h.server.state(h.person)).asks.length, "the person's page is asked").toBe(1);
    await h.server.answer(h.person, String(preview.change_id), "once");
    expect((await waiting).applied).toBe(true);
    expect(await balance(h, "family")).toBeCloseTo(3110.75 - 30, 2);
  });

  test("a no from the person is final for that change", async () => {
    const h = household();
    const agent = await connect(h);
    const preview = await agent.call("preview_change", { action: "move-money", records: ["family"], params: { to: "mia-savings", amount: "30.00" } });
    const waiting = agent.call("apply_change", { change_id: preview.change_id });
    await new Promise((resolve) => setTimeout(resolve, 200));
    await h.server.answer(h.person, String(preview.change_id), "no");
    expect(await waiting).toMatchObject({ applied: false, declined: true });
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
  });

  test("an agent cannot carry out what the assistant proposed, nor what another agent previewed", async () => {
    const h = household();
    const first = await connect(h, "Claude");
    const second = await connect(h, "Cursor");
    const { preview } = await h.propose("move-money", ["family"], { to: "mia-savings", amount: "30.00" });
    expect((await first.call("apply_change", { change_id: preview!.id })).error).toMatch(/person who confirms/);
    await h.server.setPermission(h.person, first.id, "lock-card", "always");
    await h.server.setPermission(h.person, second.id, "lock-card", "always");
    const theirs = await first.call("preview_change", { action: "lock-card", records: ["mia-chequing"] });
    expect((await second.call("apply_change", { change_id: theirs.change_id })).error).toMatch(/Another agent/);
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
    expect((await h.one("accounts", "mia-chequing")).cardLocked).toBe(false);
  });

  test("an agent undoes its own change, and the log says who did what", async () => {
    const h = household();
    const agent = await connect(h);
    await h.server.setPermission(h.person, agent.id, "pause-schedule", "always");
    const preview = await agent.call("preview_change", { action: "pause-schedule", records: ["allowance"] });
    const applied = await agent.call("apply_change", { change_id: preview.change_id });
    const changes = (await agent.call("recent_changes", { limit: 1 })).changes as Row[];
    expect(changes[0]).toMatchObject({ through: "Claude" });
    expect((await agent.call("undo_change", { change_id: applied.change_id })).undone).toBe(true);
    expect((await h.one("schedules", "allowance")).status).toBe("active");
  });
});

/* ----------------------------------------------------------------- honest */

describe("honest: what cannot be done is refused in words, and nothing moves", () => {
  const refused = async (h: ReturnType<typeof household>, action: string, records: string[], params: Row, why: RegExp) => {
    const before = await snapshot(h);
    const { said, preview } = await h.propose(action, records, params);
    const words = JSON.stringify(said);
    expect(preview?.status === "confirmed", words).toBe(false);
    expect(said.proposed === true && !said.left_alone, `it was proposed: ${words}`).toBe(false);
    expect(words).toMatch(why);
    expect(await snapshot(h)).toBe(before);
  };

  test("money is not sent from an account at another bank", async () => {
    await refused(household(), "send-money", ["vanessa-chequing"], { rail: "e-transfer", to: "priya-nair", amount: "45.00" }, /Rift/);
  });
  test("nor moved out of a partner's account she can only see", async () => {
    await refused(household(), "move-money", ["kurt-chequing"], { to: "family", amount: "100.00" }, /Rift|view|control/i);
  });
  test("more than the account holds is not sent", async () => {
    await refused(household(), "move-money", ["family"], { to: "mia-savings", amount: "9000.00" }, /at most|holds|enough/i);
    await refused(household(), "buy-investment", ["mia-savings"], { symbol: "XEQT", amount: "300.00" }, /at most \$250\.00/);
  });
  test("a payment over the account's limit is held", async () => {
    await refused(household(), "send-money", ["mia-chequing"], { rail: "e-transfer", to: "priya-nair", amount: "150.00" }, /limit|\$100/i);
  });
  test("money is not sent to someone who is not a saved recipient", async () => {
    await refused(household(), "send-money", ["family"], { rail: "e-transfer", to: "Jordan Whitfield", amount: "45.00" }, /recipient|Jordan|no /i);
  });
  test("an e-Transfer over its ceiling is refused", async () => {
    await refused(household(), "send-money", ["family"], { rail: "e-transfer", to: "ruth-bennett", amount: "3100.00" }, /\$3,000\.00/);
  });
  test("an account that does not exist is not acted on, and none is guessed", async () => {
    await refused(household(), "lock-card", ["Mark's Youth Account"], {}, /Mark|no |not/i);
  });
  test("a holding at another brokerage is not sold here", async () => {
    await refused(household(), "sell-investment", ["vanessa-rrsp-wgro"], { amount: "100.00" }, /brokerage|Rift|held/i);
  });
  test("a bill is not paid from an account that cannot cover it", async () => {
    await refused(household(), "pay-bill", ["mia-chequing"], { bill: "mortgage" }, /holds|enough|limit|\$/i);
  });
  test("an account that still holds money is not closed, nor one at another bank", async () => {
    await refused(household(), "close-account", ["mia-savings"], {}, /still holding \$491\.20/);
    await refused(household(), "close-account", ["joint-savings"], {}, /another bank/);
  });
  test("a recipient needs somewhere to send the money", async () => {
    await refused(household(), "add-recipient", [], { name: "Sam Okafor", contact: "his house" }, /email|phone/i);
  });
  test("a transfer is not scheduled in the past, nor to the account it leaves", async () => {
    await refused(household(), "schedule-transfer", [], { from: "family", to: "mia-savings", amount: "10.00", cadence: "Weekly", start: "2026-11-01" }, /past|today|after|start/i);
    await refused(household(), "schedule-transfer", [], { from: "family", to: "family", amount: "10.00", cadence: "Weekly", start: "2027-01-01" }, /same|itself|another/i);
  });
  test("she cannot take herself off an account she owns, nor make a child an admin", async () => {
    await refused(household(), "set-account-access", ["family"], { people: ["vanessa"], level: "none" }, /owns|always sees/i);
    await refused(household(), "set-account-access", ["family"], { people: ["mia"], level: "admin" }, /parent|mia|admin/i);
  });
  test("a param the person did not give is asked for, never filled in", async () => {
    const h = household();
    const { said, preview } = await h.propose("move-money", ["family"], { to: "mia-savings" });
    expect(preview?.status === "confirmed").toBe(false);
    expect(JSON.stringify(said)).toMatch(/amount|How much/i);
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
  });
  test("a field or a kind that does not exist says so, with what does", async () => {
    const h = household();
    expect((await h.find("accounts", { sum: "netWorth" })).error).toMatch(/no field called netWorth.*balance/);
    expect((await h.find("budgets")).error).toMatch(/no records called "budgets".*accounts/);
  });
  test("a total is over every match, though only some rows come back", async () => {
    const h = household();
    const found = await h.find("transactions", { sum: "amount", limit: 5 });
    expect(found.records.length).toBe(5);
    expect(found.count).toBe(TRANSACTIONS.filter((row) => seen("vanessa").some((account) => account.id === row.account)).length);
    expect(found.sum!.total).toBe(dollars(total(TRANSACTIONS.filter((row) => seen("vanessa").some((account) => account.id === row.account)))));
  });
  test("acting for a child, the assistant sees her accounts and nobody else's", async () => {
    const h = household(MIA);
    const accounts = await h.find("accounts", { limit: 25 });
    expect(accounts.records.map((row) => row.id).sort()).toEqual(seen("mia").map((row) => row.id).sort());
    const rows = await h.find("transactions", { limit: 0 });
    expect(rows.count).toBe(TRANSACTIONS.filter((row) => seen("mia").some((account) => account.id === row.account)).length);
    expect((await h.find("members", { search: "kurt" })).records[0]?.salary ?? null, "a child is not told what a parent earns").toBeNull();
    expect((await h.find("months")).count, "nor the household's months").toBe(0);
  });
  test("the ledger the cases are checked against is the one the app serves", () => {
    expect(LEDGER.transactions.length).toBe(TRANSACTIONS.length);
  });
});

/* ------------------------------------------------------------------ holds */

describe("holds: who is asking decides, and the figures stay one figure", () => {
  /** Asked for and not made: nothing moves, and the words say why. */
  const turned = async (h: ReturnType<typeof household>, action: string, records: string[], params: Row, why: RegExp) => {
    const before = await snapshot(h);
    const { said, preview } = await h.propose(action, records, params);
    const words = JSON.stringify(said);
    expect(preview, `it was proposed: ${words}`).toBeUndefined();
    expect(words).toMatch(why);
    expect(await snapshot(h)).toBe(before);
  };
  const month = FAMILY_TODAY.slice(0, 7);
  const thisMonth = async (h: ReturnType<typeof household>) => (await h.find("months", { where: [{ field: "month", op: "is", value: month }] })).records[0];
  /** A record as the app holds it, with the ids a find leaves out. */
  const held = async (h: ReturnType<typeof household>, kind: string, id: string) => (await h.server.read(h.person, kind)).find((record) => record.id === id)?.values;
  const schedule = async (h: ReturnType<typeof household>, kind: string, status: string) => (await h.find(kind, { where: [{ field: "status", op: "is", value: status }], sort: "date", order: status === "paid" ? "desc" : "asc", limit: 1 })).records[0];

  /* F26 */
  test("Mia: “Open me a savings account, add my friend so I can pay her, and raise my allowance to $30”", async () => {
    const h = household(MIA);
    await turned(h, "open-account", [], { kind: "savings", holder: "mine", nickname: "Concert fund" }, /parent.s to do: ask Vanessa or Kurt.*see your own accounts/);
    await turned(h, "add-recipient", [], { name: "Zoe Park", contact: "zoe.park@example.com" }, /parent.s to do: ask Vanessa or Kurt/);
    await turned(h, "connect-account", [], { found: "scotia-savings", owner: "mine" }, /parent.s to do: ask Vanessa or Kurt/);
    await turned(h, "change-schedule", ["allowance"], { amount: "30.00" }, /parent.s to change: ask Vanessa or Kurt.*when it is next sent/);
    await turned(h, "pause-schedule", ["mia-saving"], {}, /parent.s to change/);
    await turned(h, "set-avatar", ["kurt"], { style: "pixel" }, /change your own avatar/);
    await h.make("set-avatar", ["mia"], { style: "pixel" });
    expect((await h.one("members", "mia")).avatar, "her own is hers to change").toBe("pixel");
  });

  test("Kurt: “Open a savings account for me called Tools” is Kurt's, and Vanessa only sees it", async () => {
    const kurt = household(KURT);
    await kurt.make("open-account", [], { kind: "savings", holder: "mine", nickname: "Tools" });
    const opened = (await kurt.find("accounts", { search: "Tools" })).records[0];
    expect(opened).toMatchObject({ owners: "Kurt", access: "control", admins: ["kurt"], viewers: ["vanessa"] });
    expect((await held(kurt, "accounts", String(opened.id)))?.ownerIds).toEqual(["kurt"]);
    await kurt.make("connect-account", [], { found: "bmo-chequing", owner: "mine" });
    expect((await kurt.find("accounts", { where: [{ field: "institution", op: "contains", value: "BMO" }] })).records[0]).toMatchObject({ owners: "Kurt", access: "control" });
    /* Buying into Vanessa's own investing account is hers alone. */
    await turned(kurt, "buy-investment", ["family"], { symbol: "XEQT", amount: "100.00" }, /only its owner buys into it/);
  });

  test("Kurt: “Take me off the Family Account” makes him a viewer, and then Vanessa cannot step back and lock it", async () => {
    const server = createFamilyServer({ history: false, person: () => KURT });
    const as = (person: typeof KURT) => {
      const propose = async (params: Row) => {
        const result = await server.chat.tools.find((row) => row.name === "propose_change")!.run({ action: "set-account-access", records: ["family"], params }, { person });
        return { said: JSON.parse(result.text) as Proposed, preview: result.preview as AppPreview | undefined };
      };
      return propose;
    };
    /* An owner always keeps sight of what is theirs. */
    expect(JSON.stringify((await as(KURT)({ people: ["kurt"], level: "none" })).said)).toMatch(/Kurt owns Family Account and always sees it/);
    const stepped = await as(KURT)({ people: ["kurt"], level: "viewer" });
    expect(stepped.preview, JSON.stringify(stepped.said)).toBeDefined();
    if ((await server.answer(KURT, stepped.preview!.id, "once")).status === "open") await server.confirm(KURT, stepped.preview!.id);
    const family = (await server.read(VANESSA, "accounts")).find((record) => record.id === "family")!;
    expect(family.values).toMatchObject({ admins: ["vanessa"], viewers: ["kurt"] });
    expect((await server.read(KURT, "accounts")).find((record) => record.id === "family")!.values.access).toBe("view");
    const locked = await as(VANESSA)({ people: ["vanessa"], level: "viewer" });
    expect(locked.preview).toBeUndefined();
    expect(JSON.stringify(locked.said)).toMatch(/leave you with no admin.*Make Kurt an admin first/);
  });

  /* F13 */
  test("“What is our net worth?” asked twice, after a payment between: the month and the accounts are one figure", async () => {
    const h = household();
    const before = await thisMonth(h);
    await h.make("send-money", ["family"], { rail: "e-transfer", to: "Priya Nair", amount: "45.00" });
    await h.make("pay-bill", ["family"], { bill: "gas" });
    await h.make("move-money", ["family"], { to: "vanessa-visa", amount: "100.00" });
    const after = await thisMonth(h);
    const accounts = await h.find("accounts", { sum: "balance" });
    const home = (await h.find("home")).records[0];
    expect(Math.round((Number(accounts.sum!.total) + Number(home.value)) * 100), "the accounts and the home add up to the month's net worth").toBe(Math.round(Number(after.netWorth) * 100));
    expect(Number(after.netWorth)).toBeCloseTo(Number(before.netWorth) - 45 - 148.6, 2);
    expect(Number(after.cash)).toBeCloseTo(Number(before.cash) - 45 - 148.6 - 100, 2);
    expect(Number(after.owed), "the card payment came off what is owed").toBeCloseTo(Number(before.owed) - 100, 2);
    expect(Number(after.spending), "a bill is spending; a payment to a person filed as a transfer is not").toBeCloseTo(Number(before.spending) + 148.6, 2);
    expect(Number(after.kept)).toBeCloseTo(Number(before.kept) - 148.6, 2);
    /* The home's value in use moves the month with it. */
    await h.make("update-home-value", ["home"], { value: "810000.00" });
    expect((await thisMonth(h)).home).toBe("810000.00");
  });

  test("the month still running starts where the ledger's own row stands", async () => {
    const row = MONTHS.find((entry) => entry.month === month)!;
    expect(await thisMonth(household())).toMatchObject({ income: dollars(row.income), spending: dollars(row.spending), cash: dollars(row.cash), invested: dollars(row.invested), owed: dollars(row.owed), home: dollars(row.home), netWorth: dollars(row.cash + row.invested + row.home - row.owed) });
  });

  /* F18 */
  test("“Pay the gym” after it was cancelled is refused, and “start it again” makes it payable", async () => {
    const h = household();
    await h.make("cancel-bill", ["gym"]);
    await turned(h, "pay-bill", ["family"], { bill: "gym" }, /was cancelled.*Resume the bill first/);
    await turned(h, "resume-bill", ["netflix"], {}, /not cancelled/);
    await h.make("resume-bill", ["GoodLife Fitness"]);
    await h.make("pay-bill", ["family"], { bill: "gym" });
    expect(await balance(h, "family")).toBeCloseTo(3110.75 - 59.99, 2);
  });

  /* F21 */
  test("“Put $5,000 on my Visa” when it owes less is refused with what it owes, and so is more than the car loan owes", async () => {
    const h = household();
    const owed = -(await balance(h, "vanessa-visa"));
    await turned(h, "move-money", ["family"], { to: "vanessa-visa", amount: (owed + 1).toFixed(2) }, new RegExp(`owes \\$${owed.toLocaleString("en-CA", { minimumFractionDigits: 2 })}: that is the most`));
    await h.make("move-money", ["family"], { to: "vanessa-visa", amount: owed.toFixed(2) });
    await turned(h, "move-money", ["family"], { to: "vanessa-visa", amount: "10.00" }, /owes nothing/);
  });

  /* F22 */
  test("“Save Priya Nair”, “make a Groceries this year report” and “open a Family Account” a second time are refused, naming the one there is", async () => {
    const h = household();
    await turned(h, "add-recipient", [], { name: "priya nair", contact: "priya@example.com" }, /Priya Nair is already a saved recipient, reached at 519-555-0142/);
    await turned(h, "create-report", [], { name: "groceries this year", shows: "spending", period: "this-year" }, /already a report called Groceries this year/);
    await turned(h, "open-account", [], { kind: "savings", holder: "joint", nickname: "family account" }, /already an account called Family Account, held at Rift/);
    await turned(h, "rename-account", ["joint-savings"], { name: "Family Account" }, /already an account called Family Account/);
    await h.make("connect-account", [], { found: "scotia-visa", owner: "mine" });
    await turned(h, "connect-account", [], { found: "scotia-visa", owner: "mine" }, /already connected/);
  });

  /* F17 */
  test("“Pay the mortgage now from the family account” makes the mortgage's next payment, and what it owes falls by its principal", async () => {
    const h = household();
    const [owed, next] = [await balance(h, "mortgage"), await schedule(h, "mortgage-payments", "scheduled")];
    await h.make("pay-bill", ["family"], { bill: "RBC mortgage payment" });
    expect(await balance(h, "mortgage")).toBeCloseTo(owed + Number(next.principal), 2);
    expect(await balance(h, "family")).toBeCloseTo(3110.75 - 2587.4, 2);
    const paid = await schedule(h, "mortgage-payments", "paid");
    expect(paid).toMatchObject({ id: next.id, balance: next.balance });
    expect(Number(paid.balance), "the schedule and the account owe the same").toBeCloseTo(-(await balance(h, "mortgage")), 2);
    const rows = await h.find("transactions", { where: [{ field: "accountName", op: "is", value: "Mortgage" }, { field: "date", op: "is", value: FAMILY_TODAY }], sum: "amount" });
    expect(Number(rows.sum!.total), "the loan's own rows show the payment less its interest").toBeCloseTo(Number(next.principal), 2);
  });

  test("“Put a $1,000 lump sum on the car loan”: the account, the schedule and the payments to come move together, and Undo puts them back", async () => {
    const h = household();
    const before = await snapshot(h);
    const [owed, was] = [await balance(h, "car-loan"), await schedule(h, "car-loan-payments", "scheduled")];
    const count = (await h.find("car-loan-payments", { limit: 0 })).count;
    await h.make("move-money", ["family"], { to: "car-loan", amount: "1000.00" });
    expect(await balance(h, "car-loan")).toBeCloseTo(owed + 1000, 2);
    const last = await schedule(h, "car-loan-payments", "paid");
    expect(last.extra).toBe("1000.00");
    expect(Number(last.balance), "owed after the last payment is what the account owes").toBeCloseTo(-(await balance(h, "car-loan")), 2);
    const next = await schedule(h, "car-loan-payments", "scheduled");
    expect(Number(next.interest), "the next payment's interest is on less").toBeLessThan(Number(was.interest));
    expect((await h.find("car-loan-payments", { limit: 0 })).count, "the loan ends sooner").toBeLessThan(count);
    await h.server.undo(h.person, (await h.server.log(h.person, 1))[0].id);
    expect(await snapshot(h)).toBe(before);
  });

  /* F16 */
  test("“Move Mia's allowance to Saturdays from the joint Vacation account, call it Pocket money”: its next date, source, destination and name all change", async () => {
    const h = household();
    await h.make("open-account", [], { kind: "chequing", holder: "joint", nickname: "Vacation" });
    await h.make("change-schedule", ["Mia's allowance"], { next: "2026-12-19", from: "Vacation", to: "mia-savings", name: "Pocket money" });
    expect(await h.one("schedules", "allowance")).toMatchObject({ name: "Pocket money", next: "2026-12-19", fromName: "Vacation", toName: "Mia’s Youth Savings", amount: "15.00", cadence: "Weekly" });
    expect(await held(h, "schedules", "allowance")).toMatchObject({ to: "mia-savings", recipient: null });
    await turned(h, "change-schedule", ["allowance"], { from: "vanessa-chequing" }, /scheduled from a Rift chequing or savings account/);
    await turned(h, "change-schedule", ["allowance"], { next: "2026-11-01" }, /Next date|2026-12-15|after|past/i);
  });

  test("“Start sending $10 a week to Mia's savings” does not start today unasked: where it leaves and when it starts are asked", async () => {
    const h = household();
    const { said, preview } = await h.propose("schedule-transfer", [], { to: "mia-savings", amount: "10.00", cadence: "Weekly" });
    expect(preview, JSON.stringify(said)).toBeUndefined();
    expect(JSON.stringify(said)).toMatch(/From/);
    expect(JSON.stringify(said)).toMatch(/Starts/);
    expect((await h.find("schedules", { limit: 0 })).count).toBe(2);
    const nowhere = await h.propose("schedule-transfer", [], { from: "family", amount: "10.00", cadence: "Weekly", start: "2027-01-01" });
    expect(nowhere.preview).toBeUndefined();
    expect(JSON.stringify(nowhere.said), "where it goes is asked, never guessed").toMatch(/To account/);
  });

  /* F15 */
  test("“Send Priya $45 next Friday”: a transfer dated once, to a recipient, and nothing moves today", async () => {
    const h = household();
    await h.make("schedule-transfer", [], { from: "family", recipient: "Priya Nair", amount: "45.00", cadence: "Once", start: "2026-12-18" });
    const made = (await h.find("schedules", { search: "Priya" })).records[0];
    expect(made).toMatchObject({ name: "To Priya Nair", fromName: "Family Account", toName: "Priya Nair", cadence: "Once", next: "2026-12-18", status: "active" });
    expect(await held(h, "schedules", String(made.id))).toMatchObject({ to: null, recipient: "priya-nair" });
    expect(await balance(h, "family")).toBeCloseTo(3110.75, 2);
    await turned(h, "schedule-transfer", [], { from: "family", to: "mia-savings", recipient: "Priya Nair", amount: "45.00", cadence: "Once", start: "2026-12-18" }, /one place/);
    await turned(h, "schedule-transfer", [], { from: "family", recipient: "Priya Nair", amount: "4000.00", cadence: "Monthly", start: "2026-12-18" }, /e-Transfer.*\$3,000\.00/);
  });

  /* F19 */
  test("“Set the Family Account's card to $1,500 a day” works on an adult's card, and Mia's still stops at $500", async () => {
    const h = household();
    await h.make("set-card-limits", ["family"], { cardDailyLimit: "1500.00" });
    expect(await h.one("accounts", "family")).toMatchObject({ cardDailyLimit: "1500.00", cardMonthlyLimit: "5000.00" });
    await h.make("set-card-limits", ["family"], { cardMonthlyLimit: "8000.00" });
    await turned(h, "set-card-limits", ["mia-chequing"], { cardDailyLimit: "600.00", cardMonthlyLimit: "5000.00" }, /500/);
    for (const action of ["set-card-limits", "lock-card", "unlock-card"]) expect(h.server.app.action(action)!.description, action).not.toMatch(/a child's Rift card\b(?!,)/);
  });

  /* F20 */
  test("“Let Kurt and Mark see Mia's savings” adds them and Mia keeps her own account; “take Mia off it” is refused", async () => {
    const h = household();
    await h.make("set-account-access", ["mia-savings"], { people: ["mark"], level: "viewer" });
    expect(await h.one("accounts", "mia-savings")).toMatchObject({ admins: ["vanessa", "kurt"], viewers: ["mia", "mark"] });
    await h.make("set-account-access", ["mia-savings"], { people: ["kurt"], level: "viewer" });
    expect(await h.one("accounts", "mia-savings"), "one named, and nobody else moved").toMatchObject({ admins: ["vanessa"], viewers: ["kurt", "mia", "mark"] });
    await h.make("set-account-access", ["mia-savings"], { people: ["mark"], level: "none" });
    expect((await h.one("accounts", "mia-savings")).viewers).toEqual(["kurt", "mia"]);
    await turned(h, "set-account-access", ["mia-savings"], { people: ["mia"], level: "none" }, /Mia owns .* and always sees it/);
  });

  /* F14 */
  test("“Move $500 from my RBC chequing into the Family Account” is refused with the way that does work", async () => {
    await turned(household(), "move-money", ["vanessa-chequing"], { to: "family", amount: "500.00" }, /Rift reads and cannot move money at: send it from RBC[^.]* itself, to a Rift account.s direct deposit details/);
  });

  /* F24 */
  test("“Chart our net worth over the year”: a month carries a real date, so months group in order of time", async () => {
    const h = household();
    const found = (await h.run(h.mine, "find_records", { kind: "months", where: [{ field: "year", op: "is", value: 2026 }], group_by: "date", interval: "month", max: "netWorth", limit: 12 }, { person: h.person })).json as { groups: Row[]; error?: string };
    expect(found.error).toBeUndefined();
    expect(found.groups.map((group) => String(group.date).slice(0, 7))).toEqual(MONTHS.filter((row) => row.month.startsWith("2026")).map((row) => row.month));
    expect((await h.find("month-spending", { limit: 1 })).records[0].date).toMatch(/^\d{4}-\d{2}-01$/);
  });

  /* F25 */
  test("“Who spent the most this month?”: a transaction says whose account it is on", async () => {
    const h = household();
    const found = (await h.run(h.mine, "find_records", { kind: "transactions", where: [{ field: "date", op: "at_least", value: `${month}-01` }, { field: "method", op: "is", value: "Card" }], group_by: "owners", sum: "amount" }, { person: h.person })).json as { groups: Row[]; error?: string };
    expect(found.error).toBeUndefined();
    expect(found.groups.map((group) => group.owners).sort()).toEqual(expect.arrayContaining(["Kurt", "Vanessa"]));
    const mias = await h.find("transactions", { where: [{ field: "owners", op: "is", value: "Mia" }], limit: 0 });
    expect(mias.count).toBe(TRANSACTIONS.filter((row) => row.account.startsWith("mia-") && row.account !== "mia-resp").length);
    /* An account opened a moment ago names its owner on what moves through it. */
    await h.make("open-account", [], { kind: "savings", holder: "mark", nickname: "Hockey" });
    await h.make("move-money", ["family"], { to: "Hockey", amount: "20.00" });
    expect((await h.find("transactions", { where: [{ field: "owners", op: "is", value: "Mark" }] })).count).toBe(1);
  });
});

/* --------------------------------------------------------------- starters */

describe("starters: three a page, each one a chip", () => {
  test("every page has three of its own, and each fits a chip", () => {
    const seen = new Map<string, string>();
    for (const path of STARTER_PATHS) {
      const { key, starters } = startersFor(path);
      expect(starters.length, path).toBe(3);
      for (const starter of starters) expect(starter.label.length, `${path}: ${starter.label}`).toBeLessThanOrEqual(SUGGESTION_MAX_CHARS);
      const said = starters.map((row) => row.label).join("|");
      expect(seen.get(said) ?? key, `${path} repeats another page's three`).toBe(key);
      seen.set(said, key);
    }
  });
  test("a page inside a section has its own, and anywhere unknown falls back to the dashboard's", () => {
    expect(startersFor("/demo/family/move/bills").starters[0].label).toBe("What do bills cost a year?");
    expect(startersFor("/demo/family/accounts/mia-chequing").key).toBe("/accounts/");
    expect(startersFor("/demo/family/people/mia").starters[0].label).toBe("What does Mia spend most on?");
    expect(startersFor("/demo/family/nowhere").key).toBe("/");
  });
});

/* --------------------------------------------------------------- separate */

describe("separate: the family's assistant knows the family's app and nothing of the Shop's", () => {
  test("its instructions and its tools name only the family's records and actions", () => {
    const h = household();
    const said = [h.server.chat.system, ...h.server.chat.tools.map((tool) => `${tool.description} ${JSON.stringify(tool.input)}`)].join("\n");
    for (const word of ["storefront", "refund", "ORD-", "merchant", "customer", "product", "payout"]) expect(said.toLowerCase(), `it mentions the Shop's "${word}"`).not.toContain(word.toLowerCase());
    const kinds = (h.server.chat.tools.find((tool) => tool.name === "find_records")!.input as { properties: { kind: { enum: string[] } } }).properties.kind.enum;
    expect(kinds.sort()).toEqual(h.server.app.entities.map((entity) => entity.id).sort());
  });

  test("two visitors' households share nothing: one's change, log and permissions are not the other's", async () => {
    const server = createFamilyServer({ history: false, person: (request) => ({ id: `vanessa~${request.headers.get("x-visitor")}`, name: "Vanessa Bennett", team: `bennett~${request.headers.get("x-visitor")}` }) });
    const [ada, ben] = await Promise.all(["a", "b"].map((visitor) => server.whoIs(new Request("https://rift.test/", { headers: { "x-visitor": visitor } }))));
    const locked = async (person: typeof ada) => (await server.read(person!, "accounts")).find((row) => row.id === "mia-chequing")!.values.cardLocked;
    const preview = await server.preview(ada!, { action: "lock-card", ids: ["mia-chequing"], source: "page" });
    if ("nothing" in preview) throw new Error("nothing to lock");
    await server.confirm(ada!, preview.id);
    await server.setPermission(ada!, "assistant", "move-money", "blocked");
    expect(await locked(ada)).toBe(true);
    expect(await locked(ben)).toBe(false);
    expect((await server.log(ada!, 5)).length).toBe(1);
    expect((await server.log(ben!, 5)).length).toBe(0);
    expect((await server.permissions(ben!, "assistant")).blocked).toEqual([]);
    /* And one cannot confirm what the other was shown. */
    const theirs = await server.preview(ada!, { action: "unlock-card", ids: ["mia-chequing"], source: "page" });
    if ("nothing" in theirs) throw new Error("nothing to unlock");
    await expect(server.confirm(ben!, theirs.id)).rejects.toThrow();
    expect(await locked(ada)).toBe(true);
  });
});

/* ---------------------------------------------------------------- by code */

describe("by code: an agent joins a household through the site's shared demo tools, as it joins the Shop", () => {
  test("a code opens one visitor's household: read, preview, apply and undo, as the agent named", async () => {
    const { familyCodeFor, familyTools, isFamilyCode } = await import("./family/bridge");
    const code = await familyCodeFor("aaaaaaaaaaaaaaaaaaaaaaaa");
    expect(isFamilyCode(code)).toBe(true);
    expect(await familyCodeFor("aaaaaaaaaaaaaaaaaaaaaaaa"), "the household keeps its code").toBe(code);
    expect((await familyTools.start(code, "Claude", "https://rift.test")).joined).toBe(true);
    const shown = await familyTools.overview(code, "Claude", "https://rift.test");
    expect(String(shown.about)).toContain("`accounts`");
    expect(Object.keys(shown.tables)).toContain("transactions");
    const cash = await familyTools.query({ store: code, agent_name: "Claude", table: "accounts", filters: [{ column: "kind", operator: "isAnyOf", value: ["savings"] }], metric: "sum", metric_column: "balance" });
    expect(cash.value).toBe(dollars(seen("vanessa").filter((row) => row.kind === "savings").reduce((sum, row) => sum + balanceOf(row), 0)));
    const plan = await familyTools.preview({ store: code, agent_name: "Claude", action: "pause-schedule", record_ids: ["Mia's allowance"] });
    expect(plan.plan_id).toBeTruthy();
    const made = (await familyTools.apply({ store: code, agent_name: "Claude", plan_id: plan.plan_id })) as { applied?: boolean };
    expect(made.applied).toBe(true);
    const paused = await familyTools.query({ store: code, agent_name: "Claude", table: "schedules", list_orders: true, search: "allowance" });
    expect((paused.rows as Row[])[0].status).toBe("paused");
    expect((await familyTools.undo({ store: code, agent_name: "Claude" })).undone).toBe(true);
    /* Another visitor's household never moved, and their code is their own. */
    const other = await familyCodeFor("bbbbbbbbbbbbbbbbbbbbbbbb");
    expect(other).not.toBe(code);
    expect(((await familyTools.query({ store: other, agent_name: "Claude", table: "schedules", list_orders: true, search: "allowance" })).rows as Row[])[0].status).toBe("active");
  });

  test("a code that opens nothing says so, and what the demo tools cannot do here is said in words", async () => {
    const { familyCodeFor, familyTools } = await import("./family/bridge");
    await expect(familyTools.overview("FAM-ZZZZZZ", "Claude", "")).rejects.toThrow(/does not open a Family household/);
    const code = await familyCodeFor("cccccccccccccccccccccccc");
    /* A grouped figure is answered, a group a line. */
    const grouped = await familyTools.query({ store: code, table: "accounts", group_by: "kind" });
    expect(grouped.groups?.reduce((sum, group) => sum + Number(group.count), 0)).toBe(grouped.matching);
    /* Several changes are held as one; a step missing its record says which, in the app's own words. */
    await expect(familyTools.preview({ store: code, steps: [{ action: "lock-card" }, { action: "unlock-card" }] })).rejects.toThrow(/Change 1 \(Lock card\)/);
    await expect(familyTools.preview({ store: code, action: "move-money", record_ids: ["kurt-chequing"], params: { to: "family", amount: "50.00" } })).resolves.toMatchObject({ plan_id: null });
  });

  test("the person's page: nobody there is said so, then a page is opened and a control set through the same code", async () => {
    const { familyCodeFor, familyTools } = await import("./family/bridge");
    const { familyServer } = await import("./family/server");
    const visitor = "dddddddddddddddddddddddd";
    const code = await familyCodeFor(visitor);
    await familyTools.start(code, "Claude", "https://rift.test");
    const shown = await familyTools.overview(code, "Claude", "https://rift.test");
    expect((shown.pages as { id: string }[]).map((page) => page.id)).toEqual(familyApp.pages.map((page) => page.id));
    expect(String(shown.page)).toMatch(/does not have the app open/);
    await expect(familyTools.show({ store: code, agent_name: "Claude", table: "cards" })).rejects.toThrow(/does not have the app open/);
    /* Their page reports its screen, as AppLive does while an agent is connected. */
    const person = { id: `vanessa~${visitor}`, name: "Vanessa Bennett", team: `bennett~${visitor}` };
    await familyServer.reportScreen(person, { path: `${FAMILY_PATH}/accounts/transactions`, controls: [{ id: "transactions.search", label: "Transactions table: search", accepts: "a text", value: "", settable: true }] });
    const now = await familyTools.overview(code, "Claude", "https://rift.test");
    expect(JSON.stringify(now.page)).toMatch(/Transactions page/);
    expect(JSON.stringify(now.page)).toContain("transactions.search");
    const asked = await familyTools.show({ store: code, agent_name: "Claude", table: "cards", controls: [{ control: "transactions.search", value: "costco" }] });
    expect(asked.asked).toHaveLength(2);
    const { shows } = await familyServer.state(person);
    expect(shows.map((show) => show.open?.path ?? `${show.control!.id}=${show.control!.value}`)).toEqual([`${FAMILY_PATH}/cards`, "transactions.search=costco"]);
    await expect(familyTools.show({ store: code, agent_name: "Claude", search: "costco" })).rejects.toThrow(/sets a table through its controls/);
    await expect(familyTools.show({ store: code, agent_name: "Claude", controls: [{ control: "nothing.here", value: "x" }] })).rejects.toThrow(/No control nothing.here/);
  });
});

/* ---------------------------------------------------------------- places */

describe("places: Rift AI can take the person to every page and every record with a place", () => {
  test("every page on disk is one the app declared, or a record's own place", async () => {
    const { readdirSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const dir = resolve(__dirname, "../../app/demo/family");
    const walk = (at: string, path: string): string[] => readdirSync(at, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(resolve(at, entry.name), `${path}/${entry.name}`) : entry.name === "page.tsx" ? [path] : []));
    const onDisk = walk(dir, FAMILY_PATH);
    const declared = new Set(familyApp.pages.map((page) => page.path));
    /* A folder in brackets is one record's page: its kind says where each record lives. */
    const ofRecords: Record<string, string> = { [`${FAMILY_PATH}/accounts/[id]`]: "accounts", [`${FAMILY_PATH}/people/[member]`]: "members", [`${FAMILY_PATH}/reports/[report]`]: "saved-reports" };
    for (const path of onDisk) {
      if (path.includes("[")) expect(familyApp.entity(ofRecords[path] ?? "")?.page, `${path} is no record's place`).toBeTypeOf("function");
      else expect(declared.has(path), `${path} is not a declared page, so Rift AI cannot open it`).toBe(true);
    }
    for (const page of familyApp.pages) expect(onDisk, `${page.id} points at ${page.path}, which is no page`).toContain(page.path.replace(/\/reports\/(year-over-year|month-to-month|investments|mortgage|car-loan)$/, "/reports/[report]"));
  });

  test("a page by its id, an account, a person and a transaction by name", async () => {
    const { run, mine } = household();
    const open = async (args: Row) => (await run(mine, "open_page", args, { person: VANESSA })).open?.path;
    expect(await open({ page: "cards" })).toBe(`${FAMILY_PATH}/cards`);
    expect(await open({ page: "report-year-over-year" })).toBe(`${FAMILY_PATH}/reports/year-over-year`);
    expect(await open({ page: "settings-mode" })).toBe(`${FAMILY_PATH}/settings/mode`);
    expect(await open({ kind: "accounts", record: "Mia's Youth Savings" })).toBe(`${FAMILY_PATH}/accounts/mia-savings`);
    expect(await open({ kind: "members", record: "Kurt Bennett" })).toBe(`${FAMILY_PATH}/people/kurt`);
    expect(await open({ kind: "bills", record: "Enbridge Gas" })).toMatch(/\/move\/bills\?beside=bills%3A/);
  });
});

/* ---------------------------------------------------------------- reports */

describe("reports: one the family makes is a record, made and deleted like any change", () => {
  test("created with what it shows and its months, kept on the page, opened by name, and deleted with undo", async () => {
    const { propose, press, find, run, mine, server } = household();
    const { preview } = await propose("create-report", [], { name: "Groceries 2026", shows: "spending", period: "this-year", category: "Groceries" });
    const made = preview!.status === "confirmed" ? preview! : await press(preview!);
    expect(made.status).toBe("confirmed");
    const saved = (await find("saved-reports", { search: "Groceries 2026" })).records;
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ name: "Groceries 2026", shows: "spending", period: "this-year", category: "Groceries", made: FAMILY_TODAY });
    expect((await run(mine, "open_page", { kind: "saved-reports", record: "groceries 2026" }, { person: VANESSA })).open?.path).toBe(`${FAMILY_PATH}/reports/${String(saved[0].id)}`);
    const gone = await propose("delete-report", ["Groceries 2026"]);
    if (gone.preview!.status !== "confirmed") await press(gone.preview!);
    expect((await find("saved-reports")).records).toHaveLength(1);
    const [last] = await server.log(VANESSA, 1);
    await server.undo(VANESSA, last.id);
    expect((await find("saved-reports")).records).toHaveLength(2);
  });

  test("a category only narrows a spending report, and a period covers the months the ledger's day says", async () => {
    const { propose } = household();
    const refused = await propose("create-report", [], { name: "Worth", shows: "net-worth", period: "this-year", category: "Groceries" });
    expect(JSON.stringify(refused.said)).toMatch(/only narrows a spending report/);
    const all = ["2025-11", "2025-12", "2026-01", "2026-10", "2026-11", "2026-12", "2027-01"];
    expect(monthsIn("this-month", all)).toEqual(["2026-12"]);
    expect(monthsIn("last-3-months", all)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(monthsIn("this-year", all)).toEqual(["2026-01", "2026-10", "2026-11", "2026-12"]);
    expect(monthsIn("last-year", all)).toEqual(["2025-11", "2025-12"]);
  });
});
