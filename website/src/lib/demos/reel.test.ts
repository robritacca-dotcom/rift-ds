/**
 * The home page's recording of the demo answers from saved replies
 * (components/HomeDemoFrame/replies.json), so what they say is held to the demo
 * here. There is one reply for each message the script sends, in order, under
 * the words the demo really sends for a card's press, so no reply can answer
 * the wrong one. The chart is the one the engine draws, and every choice Rift AI
 * makes is worked out again from the orders themselves: which are fine to ship,
 * which look like fraud, which payment failed, and what each becomes.
 */
import { describe, expect, it } from "vitest";
import saved from "@/components/HomeDemoFrame/replies.json";
import { replyTo } from "@/components/HomeDemoFrame/replay";
import { ALLOW_SAYS, CANCELS, HOME_QUESTION, PICKED, PICKED_ASK, SHIPS, SHOW_SAYS } from "@/components/HomeDemoFrame/script";
import { LEDGER_TODAY, ledgerRows } from "@/data/order-ledger";
import { modelTable } from "@/lib/model-tables";
import { RIFT_ACTIONS, planOrderSequence, whichRecords, type OrderSequenceStep } from "@/lib/order-actions";
import { DEFAULT_APP_CHANGE_COPY } from "rift-ds/chat";
import type { ChartAsk, ChartSpec } from "./engine/chart";

const MONDAY = "2026-11-02";
const FRAUD = 70;

const reply = (message: string) => {
  const found = replyTo(message);
  if (!found) throw new Error(`no saved reply to "${message}"`);
  return found;
};
const dollars = (value: number) => `$${Math.floor(value).toLocaleString("en-US")}`;
const ids = (rows: { id: string }[]) => rows.map((row) => row.id).sort();

/* What is due by Monday and has not left, and what Rift AI should make of each. */
const due = ledgerRows().filter((row) => ["Placed", "Picking"].includes(String(row.values.status)) && String(row.values.promisedOn) <= MONDAY);
const high = due.filter((row) => row.values.risk === "High");
const unpaid = due.filter((row) => row.values.payment !== "Paid");
const fraud = due.filter((row) => Number(row.values.fraudScore) > FRAUD);
const safe = due.filter((row) => row.values.risk === "Low" && row.values.payment === "Paid");
const unsure = due.filter((row) => row.values.risk === "Medium");

const steps = (reply(PICKED_ASK).card!.data as { steps: OrderSequenceStep[] }).steps;
const plans = planOrderSequence(steps, due);

describe("the home page's saved replies", () => {
  it("has one for each message the script sends, in order, and no other", () => {
    expect(saved.replies.map((one) => one.to)).toEqual([HOME_QUESTION, SHOW_SAYS, PICKED_ASK, ALLOW_SAYS]);
  });

  it("knows a card's press by the words the demo sends for it", () => {
    expect(SHOW_SAYS).toBe(DEFAULT_APP_CHANGE_COPY.sayShowRows("orders"));
    const words = plans.map((plan) => RIFT_ACTIONS[plan.action].confirm(whichRecords(plan, [])));
    expect(ALLOW_SAYS).toBe(words.map((word, at) => (at ? word.replace(/^Yes, /, "") : word)).join(", then "));
  });

  it("is set on a Friday, and draws the chart the engine draws of what is due by Monday", () => {
    expect(new Date(`${LEDGER_TODAY}T12:00:00Z`).getUTCDay()).toBe(5);
    const plan = modelTable("orders").tools.chart("orders", saved.chartAsk as unknown as ChartAsk);
    if ("error" in plan) throw new Error(plan.error);
    const { spec } = reply(HOME_QUESTION).card!.data as { spec: ChartSpec };
    expect(spec).toEqual(JSON.parse(JSON.stringify(plan.spec)));
    expect(spec.rows.count).toBe(due.length);
    expect(spec.data.find((row) => row.label === "High")?.s0).toBe(high.length);
  });

  it("finds what is wrong with the high risk ones", () => {
    expect([due.length, high.length, unpaid.length, fraud.length]).toEqual([PICKED, 3, 1, CANCELS]);
    expect(unpaid[0].values.payment).toBe("Failed");
    expect(ids(high)).toEqual(ids([...unpaid, ...fraud]));
    expect(reply(HOME_QUESTION).text).toContain(`${due.length} orders are promised by Monday`);
    expect(reply(HOME_QUESTION).text).toContain(`${high.length} are high risk: one payment failed, and two look like fraud`);
    expect(reply(SHOW_SAYS).text).toContain(`the ${due.length} orders`);
  });

  it("ships the safe ones, cancels the fraud and holds the rest, for the reasons it gives", () => {
    expect(steps.map((step) => step.action)).toEqual(["fulfil", "cancel"]);
    expect([...steps[0].ids].sort()).toEqual(ids(safe));
    expect([...steps[1].ids].sort()).toEqual(ids(fraud));
    expect([safe.length, unsure.length]).toEqual([SHIPS, 3]);
    expect(ids([...safe, ...fraud, ...unpaid, ...unsure])).toEqual(ids(due));
    const { text } = reply(PICKED_ASK);
    expect(text).toContain(`${SHIPS} are paid and low risk, so they can ship.`);
    expect(text).toContain(`${CANCELS} look like fraud, with scores over ${FRAUD}, so I’d cancel and refund them.`);
    expect(text).toContain(`I’d hold the other ${PICKED - SHIPS - CANCELS}: ${unpaid[0].id} has an ${dollars(Number(unpaid[0].values.netRevenue))} payment that failed, and ${unsure.length} are medium risk`);
  });

  it("says it is done only of orders that are", () => {
    expect(plans.map((plan) => plan.ids.length)).toEqual([SHIPS, CANCELS]);
    expect(RIFT_ACTIONS.fulfil.apply(safe[0].values).status).toBe("Shipped");
    const cancelled = fraud.map((row) => RIFT_ACTIONS.cancel.apply(row.values));
    expect(cancelled.every((edit) => edit.status === "Cancelled" && edit.payment === "Refunded")).toBe(true);
    const back = cancelled.reduce((sum, edit) => sum + Number(edit.refund), 0);
    expect(reply(ALLOW_SAYS).text).toBe(`Done. ${SHIPS} orders are Shipped, and the ${CANCELS} suspect ones are Cancelled with ${dollars(back)} refunded. The other ${PICKED - SHIPS - CANCELS} are still waiting, and ${unpaid[0].id} needs a new payment first.`);
  });
});
