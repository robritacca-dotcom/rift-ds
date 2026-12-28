/**
 * A small app for the chat map's review rows: the card features that came
 * over from the Shop in stage 5 of its move onto the framework, drawn by the
 * framework's own card over a real server in the reader's browser, so what
 * is reviewed is what would ship. Its records are fictional.
 */

import { defineApp, defineEntity, defineFeature } from "rift-ds/app";
import { connectApp, type AppConnection } from "rift-ds/app/client";
import { createAppServer, createMemoryData, createMemoryStore, type AppPreview } from "rift-ds/app/server";

type Order = { status: string; payment: string; total: string };
const orders = defineEntity<Order>("orders", {
  one: "order",
  many: "orders",
  name: (_order, id) => id,
  /* Where orders are listed: a change to several of them leads here. */
  list: { path: "/demo/orders", title: "Orders" },
  fields: { status: "Status", payment: "Payment", total: { label: "Total", format: "money", currency: "USD" } },
  sample: [
    { id: "ORD-1019956", values: { status: "Placed", payment: "Paid", total: "92.00" } },
    { id: "ORD-1019957", values: { status: "Placed", payment: "Paid", total: "240.00" } },
    { id: "ORD-1019958", values: { status: "Picking", payment: "Paid", total: "61.50" } },
    { id: "ORD-1019959", values: { status: "Placed", payment: "Paid", total: "18.00" } },
    { id: "ORD-1019960", values: { status: "Placed", payment: "Paid", total: "310.00" } },
    { id: "ORD-1019961", values: { status: "Placed", payment: "Paid", total: "44.00" } },
  ],
});

const refund = orders.action({
  id: "refund",
  label: "Refund",
  description: "Refunds paid orders.",
  done: "refunded",
  icon: "currency_exchange",
  destructive: true,
  impact: "high",
  effect: (count) => (count === 1 ? "Its payment is marked refunded, for the order's full amount." : "Each payment is marked refunded, for the order's full amount."),
  /* What the card asks to be allowed, in the action's own words. */
  wording: { ask: (name) => `refund ${name}` },
  skip: (order) => (order.payment === "Paid" ? null : "not paid"),
  apply: () => ({ payment: "Refunded" }),
});

const fulfil = orders.action({
  id: "fulfil",
  label: "Mark fulfilled",
  description: "Marks orders shipped.",
  done: "marked fulfilled",
  icon: "local_shipping",
  impact: "medium",
  wording: { ask: (name) => `mark ${name} fulfilled` },
  skip: (order) => (order.status === "Shipped" ? "already shipped" : null),
  apply: () => ({ status: "Shipped" }),
});

const reviewApp = defineApp({
  name: "Rift",
  assistant: "Rift AI",
  permissionsPath: "/demo/settings/permissions",
  activityPath: "/demo/activity",
  features: [defineFeature({ id: "orders", label: "Orders", records: [orders], actions: [refund, fulfil] })],
});

const PERSON = { id: "reviewer", name: "Dana" };

/** The changes the review rows draw, each in the state a reply shows it in. */
export interface Review {
  /** One order's refund, waiting to be allowed. */
  asksOne?: AppPreview;
  /** Three orders' refund, waiting. */
  asksSeveral?: AppPreview;
  /** Several orders marked fulfilled, made at once. */
  madeSeveral?: AppPreview;
  /** Two changes under one answer. */
  steps?: AppPreview;
}

export function startReviewApp(): { connection: AppConnection; review: () => Promise<Review>; /** Makes a change as the assistant would, at once, so the page's notice of it shows. */ land: () => Promise<void> } {
  const server = createAppServer({ app: reviewApp, data: createMemoryData(reviewApp), store: createMemoryStore(), person: () => PERSON });
  let made: Promise<Review> | undefined;
  const connection = connectApp({ server, person: PERSON });
  const change = (made: AppPreview | { nothing: true }) => ("nothing" in made ? undefined : made);
  return {
    connection,
    land: async () => {
      /* Whichever of the two it has not shipped; with both shipped, nothing is left to land. */
      const next = change(await server.preview(PERSON, { action: "fulfil", ids: ["ORD-1019960", "ORD-1019961"], source: "assistant" }));
      if (next) await server.settle(PERSON, next);
      await connection.refresh();
    },
    /* Made once: React runs an effect twice in development, and two runs would write the same records at once. */
    review: () => (made ??= (async () => {
      const asksOne = change(await server.preview(PERSON, { action: "refund", ids: ["ORD-1019956"], source: "assistant" }));
      const asksSeveral = change(await server.preview(PERSON, { action: "refund", ids: ["ORD-1019957", "ORD-1019958", "ORD-1019959"], source: "assistant" }));
      const fulfilled = change(await server.preview(PERSON, { action: "fulfil", ids: ["ORD-1019957", "ORD-1019958", "ORD-1019959"], source: "assistant" }));
      const madeSeveral = fulfilled ? await server.settle(PERSON, fulfilled) : undefined;
      const steps = change(await server.previewSequence(PERSON, { steps: [{ action: "fulfil", ids: ["ORD-1019956"] }, { action: "refund", ids: ["ORD-1019956"] }], source: "assistant" }));
      return { asksOne, asksSeveral, madeSeveral, steps };
    })()),
  };
}
