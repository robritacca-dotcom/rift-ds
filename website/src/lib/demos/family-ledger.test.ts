/**
 * The family ledger adds up: every balance is its rows, a move between two of
 * the household's accounts sums to zero, the cards are never over their
 * limits, and connecting, removing or merging an account moves the totals by
 * exactly that account.
 */
import { describe, expect, it } from "vitest";
import { ACCOUNTS, CAR_LOAN_BORROWED, CAR_LOAN_SCHEDULE, HOME_SALES, LEDGER, MEMBERS, MONTHS, MORTGAGE, MORTGAGE_SCHEDULE, TRANSACTIONS, estimateFromSales, accessOf, accountById, balanceOf, cardSpend, connectAccount, mergeAccounts, money, netWorth, removeAccount, spendingIn, HOME } from "@/data/family-ledger";

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);
const dollars = (cents: number) => Math.round(cents / 100);

describe("the family ledger", () => {
  it("is the same ledger on every run", () => {
    expect(TRANSACTIONS.length).toBeGreaterThan(300);
    expect(TRANSACTIONS[0].id).toBe("txn-0001");
  });

  it("moves money between its own accounts without making or losing any", () => {
    const halves = new Map<string, number[]>();
    for (const row of TRANSACTIONS) if (row.transfer) halves.set(row.transfer, [...(halves.get(row.transfer) ?? []), row.amount]);
    for (const [id, amounts] of halves) expect([id, amounts.length, sum(amounts)]).toEqual([id, 2, 0]);
  });

  it("names an account that exists on every row", () => {
    for (const row of TRANSACTIONS) expect(accountById(row.account)).toBeDefined();
  });

  it("holds the values an average Ontario family would", () => {
    const of = (id: string) => dollars(balanceOf(accountById(id)!));
    const registered = sum(["vanessa-rrsp", "vanessa-tfsa", "kurt-rrsp", "kurt-tfsa"].map(of));
    expect(registered).toBeGreaterThan(480_000);
    expect(registered).toBeLessThan(520_000);
    expect(of("mia-resp")).toBeGreaterThan(48_000);
    expect(of("mia-resp")).toBeLessThan(53_000);
    expect(of("mia-savings")).toBeGreaterThan(450);
    expect(of("mia-savings")).toBeLessThan(560);
    expect(of("mortgage")).toBeLessThan(-400_000);
    for (const id of ["family", "vanessa-chequing", "kurt-chequing", "joint-chequing", "mia-chequing"]) expect([id, of(id) > 0, of(id) < 12_000]).toEqual([id, true, true]);
  });

  it("keeps each card under its limit and each debt owed", () => {
    for (const account of ACCOUNTS.filter(({ kind }) => kind === "credit card")) {
      expect(balanceOf(account)).toBeLessThanOrEqual(0);
      expect(-balanceOf(account)).toBeLessThan(account.limit!);
    }
  });

  it("keeps a child's card inside what a parent set", () => {
    const card = accountById("mia-chequing")!;
    for (const date of [...new Set(TRANSACTIONS.filter((row) => row.account === card.id).map((row) => row.date))]) {
      const spent = cardSpend(card, date);
      expect([date, spent.today <= card.guardrails!.dailyLimit, spent.month <= card.guardrails!.monthlyLimit]).toEqual([date, true, true]);
    }
  });

  it("adds net worth up from the accounts and the home", () => {
    const { owned, owes, net } = netWorth();
    expect(net).toBe(sum(ACCOUNTS.map((account) => balanceOf(account))) + HOME.value);
    expect(owned - owes).toBe(net);
  });

  it("counts a month's spending from purchases alone", () => {
    const november = spendingIn("2026-11");
    const rows = TRANSACTIONS.filter((row) => row.date.startsWith("2026-11") && row.amount < 0 && !row.transfer && !["Transfer", "Savings and investing", "Debt payment", "Interest", "Income"].includes(row.category));
    expect(sum(Object.values(november))).toBe(-sum(rows.map((row) => row.amount)));
    expect(dollars(sum(Object.values(november)))).toBeGreaterThan(5_000);
    expect(dollars(sum(Object.values(november)))).toBeLessThan(9_000);
  });

  it("lets a parent control their children's accounts and only see their partner's", () => {
    const access = (account: string, viewer: (typeof MEMBERS)[number]["id"]) => accessOf(accountById(account)!, viewer);
    expect(access("mia-chequing", "vanessa")).toBe("control");
    expect(access("mia-resp", "kurt")).toBe("control");
    expect(access("kurt-chequing", "vanessa")).toBe("view");
    expect(access("vanessa-rrsp", "kurt")).toBe("view");
    expect(access("joint-chequing", "kurt")).toBe("control");
    expect(access("mia-savings", "mia")).toBe("view");
    expect(access("mia-resp", "mia")).toBe("view");
    expect(access("joint-chequing", "mia")).toBe("none");
  });

  it("takes a connected account into every total, and out again", () => {
    const before = netWorth().net;
    const added = connectAccount(LEDGER, { id: "kurt-savings", name: "Savings", institution: "td", kind: "savings", owners: ["kurt"], opening: 250_000 });
    expect(netWorth(added).net).toBe(before + 250_000);
    expect(netWorth(removeAccount(added, "kurt-savings")).net).toBe(before);
    expect(() => connectAccount(LEDGER, accountById("family")!)).toThrow();
  });

  it("removes an account with its rows, and leaves the other half of a move as a payment", () => {
    const without = removeAccount(LEDGER, "mia-savings");
    expect(netWorth(without).net).toBe(netWorth().net - balanceOf(accountById("mia-savings")!));
    expect(without.transactions.some((row) => row.account === "mia-savings")).toBe(false);
    const left = without.transactions.filter((row) => row.account === "mia-chequing" && row.payee.includes("Youth Savings"));
    expect(left.length).toBeGreaterThan(0);
    expect(left.every((row) => !row.transfer)).toBe(true);
  });

  it("merges an account connected twice without counting it twice", () => {
    const joint = accountById("joint-chequing")!;
    const twin = { ...joint, id: "joint-chequing-kurt", owners: ["kurt"] as const };
    const twice = connectAccount(LEDGER, twin, TRANSACTIONS.filter((row) => row.account === joint.id).map((row) => ({ ...row, id: `${row.id}-b`, account: twin.id, transfer: undefined })));
    expect(netWorth(twice).net).toBe(netWorth().net + balanceOf(joint));
    const merged = mergeAccounts(twice, twin.id, joint.id);
    expect(netWorth(merged).net).toBe(netWorth().net);
    expect(merged.transactions.length).toBe(TRANSACTIONS.length);
    expect(accountById(joint.id, merged)!.owners).toEqual(["vanessa", "kurt"]);
  });

  it("keeps the mortgage's schedule and its account to the same cent", () => {
    const paid = MORTGAGE_SCHEDULE.filter((row) => row.status === "paid");
    expect(paid.at(-1)!.balance).toBe(-balanceOf(accountById("mortgage")!));
    expect(sum(paid.map((row) => row.principal + row.extra))).toBe(MORTGAGE.borrowed - paid.at(-1)!.balance);
    for (const row of MORTGAGE_SCHEDULE) expect([row.date, row.payment]).toEqual([row.date, row.interest + row.principal]);
    const lump = MORTGAGE_SCHEDULE.filter((row) => row.extra !== 0);
    expect(lump.map((row) => row.date)).toEqual(["2023-06-01"]);
    expect(lump[0].extra).toBeGreaterThan(0);
    expect(MORTGAGE_SCHEDULE.at(-1)!.balance).toBe(0);
    /* What the ledger charged since September is what the schedule says it charged. */
    const charged = TRANSACTIONS.filter((row) => row.account === "mortgage" && row.payee === "Interest charged").map((row) => -row.amount);
    expect(MORTGAGE_SCHEDULE.filter((row) => row.date >= "2026-09-01" && row.status === "paid").map((row) => row.interest)).toEqual(charged);
  });

  it("keeps the car loan's schedule and its account to the same cent", () => {
    const paid = CAR_LOAN_SCHEDULE.filter((row) => row.status === "paid");
    expect(paid.at(-1)!.balance).toBe(-balanceOf(accountById("car-loan")!));
    expect(sum(paid.map((row) => row.principal))).toBe(CAR_LOAN_BORROWED - paid.at(-1)!.balance);
    expect(CAR_LOAN_SCHEDULE.at(-1)!.balance).toBe(0);
  });

  it("values the home from what sold nearby", () => {
    const { value, low, high } = estimateFromSales(HOME_SALES, HOME.area);
    expect(HOME.value).toBe(value);
    expect([low <= value, value <= high]).toEqual([true, true]);
    expect(value / 100).toBeGreaterThan(740_000);
    expect(value / 100).toBeLessThan(830_000);
  });

  it("holds two years of months that end where the ledger stands", () => {
    expect(MONTHS.length).toBe(24);
    const last = MONTHS.at(-1)!;
    expect(last.cash + last.invested + last.home - last.owed).toBe(netWorth().net);
    expect(Math.min(...MONTHS.map((row) => row.cash))).toBeGreaterThan(0);
  });

  it("writes money as a decimal string", () => {
    expect([money(123450), money(-5), money(0)]).toEqual(["1234.50", "-0.05", "0.00"]);
  });
});
