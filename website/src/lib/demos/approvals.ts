/**
 * Asking the person, for an agent over MCP: a change or a read that needs their
 * say is held in the demo's store as an `ask`, the page shows it, and only the
 * page's answer lets it through. An agent saying the person agreed is never
 * taken as their answer. Allowed once lets one call through and is spent;
 * always is kept in the settings, where the Permissions page lists it.
 * Server only.
 */

import { randomUUID } from "node:crypto";
import { demoServerFor, personOf } from "./agents";
import { DemoStoreError, readStore, updateStore, type AccessAsk, type DemoStoreRecord } from "./store";

type Wanted = { kind: "act"; action: string; /** Every action of a sequence that waits on the person: one question for them all. */ actions?: string[]; plan: string; client?: string; agent?: string } | { kind: "read"; feature: string; client?: string; agent?: string };

const sameAsk = (ask: AccessAsk, wanted: Wanted) => !ask.ended && ask.kind === wanted.kind && (wanted.kind === "act" ? ask.plan === wanted.plan : ask.feature === wanted.feature && ask.agent === wanted.agent);

/** What the person has said to this: their answer, spent as it is read, or the ask now waiting for them. Changes the record it is given. */
export function settleAsk(record: DemoStoreRecord, wanted: Wanted): { answer: "once" | "no" } | { waiting: string } {
  record.asks ??= {};
  const found = Object.values(record.asks).find((ask) => sameAsk(ask, wanted));
  if (found?.answer) {
    /* A no stays, for the Activity page; a yes becomes the change it lets through. */
    if (found.answer === "no") record.asks[found.id] = { ...found, ended: { how: "declined", at: Date.now() } };
    else delete record.asks[found.id];
    return { answer: found.answer };
  }
  if (found) return { waiting: found.id };
  const id = randomUUID();
  record.asks[id] = { id, at: Date.now(), ...wanted };
  return { waiting: id };
}

/** An answer the agent's own client took, for the request the page shows too. True when the page already said no, which stands. */
export function answeredByClient(record: DemoStoreRecord, plan: string, answer: "yes" | "no"): boolean {
  const found = Object.values(record.asks ?? {}).find((ask) => ask.plan === plan && !ask.ended);
  if (!found) return false;
  if (found.answer === "no" || answer === "no") record.asks![found.id] = { ...found, ended: { how: "declined", at: Date.now() } };
  else delete record.asks![found.id];
  return found.answer === "no";
}

/** The person's answer, from the page. Always is kept for the agent, and lets this one through too. */
export async function answerAsk(code: string, id: unknown, answer: unknown) {
  if (answer !== "once" && answer !== "always" && answer !== "no") throw new DemoStoreError("That is not an answer.");
  /* Always is the framework's to keep, for the agent that asked and no other, and is kept before its waiting call is let go on. */
  const waiting = typeof id === "string" ? (await readStore(code)).asks?.[id] : undefined;
  if (answer === "always" && waiting?.kind === "act" && waiting.agent) for (const action of waiting.actions ?? [waiting.action!]) await demoServerFor(code).setPermission(personOf(code), waiting.agent, action, "always");
  return updateStore(code, (record) => {
    const ask = typeof id === "string" ? record.asks?.[id] : undefined;
    if (!ask || ask.ended) return { record, result: null };
    if (answer === "always" && ask.kind === "read" && ask.agent) record.reads = { ...record.reads, [ask.agent]: [...new Set([...(record.reads?.[ask.agent] ?? []), ask.feature!])] };
    record.asks![ask.id] = { ...ask, answer: answer === "no" ? "no" : "once" };
    return { record, result: null };
  });
}

const WAIT_MS = 20_000;
const POLL_MS = 700;

/** Waits for the person to answer, while their page is open to ask on. Returns false when they have not yet. */
export async function waitForAnswer(code: string, id: string): Promise<boolean> {
  const started = Date.now();
  if (!(await readStore(code)).page) return false;
  while (Date.now() - started < WAIT_MS) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    const ask = (await readStore(code)).asks?.[id];
    if (!ask || ask.answer) return true;
  }
  return false;
}
