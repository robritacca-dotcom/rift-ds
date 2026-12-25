import { describe, expect, it, vi } from "vitest";
import { LEDGER_TODAY, ledgerRows } from "@/data/order-ledger";
import { ORDER_ACTIONS } from "@/lib/order-actions";
import { ACCOUNT_SEEDS } from "./rift-accounts";
import { layEdits, type FlatEdits } from "./rift-catalogue";
import { moneyBehind, onTheWay, type Movement } from "./rift-money";

/* Each case works the whole ledger out again, which a busy CI runner has taken past the usual 5 seconds. */
vi.setConfig({ testTimeout: 30_000 });

const seeded = ledgerRows();
const before = moneyBehind(seeded);
const withEdits = (edits: FlatEdits) => moneyBehind(layEdits(seeded, edits));
const find = (keep: (values: Record<string, unknown>) => boolean) => seeded.find(({ values }) => keep(values))!;
const sum = (list: readonly Movement[]) => list.reduce((all, { amount }) => all + amount, 0);
const settled = (list: readonly Movement[]) => list.filter(({ status }) => status === "Done");

describe("the money behind the orders", () => {
  it("gives every account the balance its movements add up to, and never overdraws one", () => {
    for (const name of ["Chase Business Checking", "Bank of America Savings", "Wells Fargo Payroll", "Stripe Balance"]) {
      const opening = ACCOUNT_SEEDS.find((seed) => seed.name === name)!.balance;
      const moved = settled(before.of(name));
      expect(before.balance(name)).toBeCloseTo(opening + sum(moved), 1);
      let held = opening;
      for (const day of [...new Set(moved.map(({ date }) => date))].sort()) {
        held += sum(moved.filter(({ date }) => date === day));
        if (held < 0) throw new Error(`${name} is overdrawn on ${day}: ${held}`);
      }
    }
    for (const card of ["American Express Gold", "Brex Card"]) expect(before.balance(card)).toBeCloseTo(-sum(before.of(card)), 1);
    expect(sum(before.movements.filter(({ category }) => category === "Transfer" || category === "Card payment"))).toBeCloseTo(0, 1);
  });

  it("names each movement once, and none after today but a payout on its way", () => {
    expect(new Set(before.movements.map(({ id }) => id)).size).toBe(before.movements.length);
    for (const { id, date, status } of before.movements) if (date > LEDGER_TODAY !== (status === "On the way")) throw new Error(`${id} is ${status} on ${date}`);
  });

  it("follows every paid order that shipped to an account, and no unpaid one", () => {
    for (const { id, values } of seeded) {
      const trail = before.order(id);
      const collected = values.payment === "Paid" && (!values.storefront || (values.shippedOn && String(values.shippedOn) <= LEDGER_TODAY));
      if (collected && !trail?.received?.orders?.includes(id)) throw new Error(`${id} was paid and reached no account`);
      if (["Pending", "Overdue", "Failed"].includes(String(values.payment)) && trail) throw new Error(`${id} was never paid`);
      if (trail?.refunded && trail.refunded.date < trail.received!.date) throw new Error(`${id} was refunded before it was paid`);
    }
  });

  it("puts an order marked fulfilled in its storefront's next payout, less the fee, and leaves today's balances alone", () => {
    const order = find((values) => values.storefront === "Website" && values.payment === "Paid" && values.status === "Placed");
    const after = withEdits({ [order.id]: ORDER_ACTIONS.fulfil.apply(order.values) as Record<string, unknown> });
    const net = Number(order.values.netRevenue);
    const { received, fee } = after.order(order.id)!;
    expect(before.order(order.id)).toBeUndefined();
    expect(received).toMatchObject({ status: "On the way", account: "Stripe Balance", date: "2026-10-31" });
    expect(fee).toBeCloseTo(net * 0.029, 1);
    const was = before.movements.find(({ id }) => id === received!.id)?.amount ?? 0;
    expect(received!.amount - was).toBeCloseTo(net - fee, 1);
    for (const { name } of ACCOUNT_SEEDS) expect(after.balance(name)).toBe(before.balance(name));
    expect(onTheWay(layEdits(seeded, { [order.id]: ORDER_ACTIONS.fulfil.apply(order.values) as Record<string, unknown> }), "Stripe Balance")).toBeCloseTo(received!.amount, 1);
  });

  it("takes a refund out of the next payout, or out of the account a direct customer paid", () => {
    const online = find((values) => values.storefront === "eBay" && values.payment === "Paid" && values.status === "Delivered");
    const direct = find((values) => !values.storefront && values.payment === "Paid" && values.status === "Delivered");
    const refund = (order: typeof online) => withEdits({ [order.id]: ORDER_ACTIONS.refund.apply(order.values) as Record<string, unknown> });
    const later = refund(online);
    expect(later.order(online.id)!.received!.id).toBe(before.order(online.id)!.received!.id);
    expect(later.order(online.id)!.refunded).toMatchObject({ status: "On the way", storefront: "eBay" });
    expect(later.balance("Chase Business Checking")).toBe(before.balance("Chase Business Checking"));
    const now = refund(direct);
    expect(now.order(direct.id)!.refunded).toMatchObject({ date: LEDGER_TODAY, amount: -Number(direct.values.netRevenue) });
    expect(now.balance("Chase Business Checking")).toBeCloseTo(before.balance("Chase Business Checking") - Number(direct.values.netRevenue), 1);
  });

  it("starts a new fee, day and account with the next payout, never one already paid", () => {
    const order = find((values) => values.storefront === "Website" && values.payment === "Paid" && values.status === "Placed");
    const after = withEdits({ [order.id]: ORDER_ACTIONS.fulfil.apply(order.values) as Record<string, unknown>, website: { fee: 10, payout: "Weekly", into: "Bank of America Savings" } });
    const paid = (list: readonly Movement[]) => settled(list).filter(({ storefront }) => storefront === "Website");
    expect(paid(after.movements)).toEqual(paid(before.movements));
    expect(after.order(order.id)!.received).toMatchObject({ date: "2026-11-06", account: "Bank of America Savings" });
    expect(after.order(order.id)!.fee).toBeCloseTo(Number(order.values.netRevenue) * 0.1, 1);
    /* With its account disconnected, a payout goes to the main one. */
    expect(withEdits({ [order.id]: ORDER_ACTIONS.fulfil.apply(order.values) as Record<string, unknown>, "stripe-balance": { listed: false } }).order(order.id)!.received!.account).toBe("Chase Business Checking");
  });
});
