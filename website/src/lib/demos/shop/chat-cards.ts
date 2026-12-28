/**
 * The Shop's chat and the engine's change card. The Shop's tools still plan a
 * change their own way (which orders, what is skipped, what to say of it); once
 * a visitor is known to the Shop's server, that change is held there, and the
 * card the reply carries is the engine's (rift-ds/chat's AppChangeCard): the
 * person allows it, always allows it or turns it down on the card, the server
 * makes it, and Undo is the server's. A press on that card reaches the route
 * as the change's id, which is looked up here and told to the model in the
 * words the Shop's context already has for a press.
 *
 * With no visitor (a page that could not reach the server), nothing here
 * runs, and the Shop's own cards go on as they did.
 */
import { APP_CHANGE_CARD_KIND, APP_RECEIPT_CARD_KIND } from "rift-ds/chat";
import type { AppPerson, AppPreview, AppServer } from "rift-ds/app/server";

type Step = { action: string; ids: readonly string[]; params?: unknown };
type Card = { kind: string; data: unknown };

/** The steps one of the Shop's own change cards would make, or null for any other card. */
export function stepsOf(card: Card): Step[] | null {
  const data = (card.data ?? {}) as { action?: unknown; ids?: unknown; params?: unknown; steps?: unknown };
  const one = (step: { action?: unknown; ids?: unknown; params?: unknown }): Step | null =>
    typeof step.action === "string" && Array.isArray(step.ids) && step.ids.length ? { action: step.action, ids: step.ids.map(String), ...(step.params ? { params: step.params } : {}) } : null;
  if (card.kind === "order-action") return one(data) ? [one(data)!] : null;
  if (card.kind === "order-sequence" && Array.isArray(data.steps)) {
    const steps = data.steps.map((step) => one(step as never));
    return steps.length > 1 && steps.every(Boolean) ? (steps as Step[]) : null;
  }
  return null;
}

/** One of the Shop's own change cards as the engine's, held on the Shop's server for this visitor and made there and then where they always allow it. Null where it is no change card, or the server would not hold it: the Shop's own card stands. */
export async function engineCard(server: AppServer, person: AppPerson, card: Card): Promise<Card | null> {
  const steps = stepsOf(card);
  if (!steps) return null;
  try {
    const held = steps.length === 1 ? await server.preview(person, { ...steps[0], source: "assistant" }) : await server.previewSequence(person, { steps, source: "assistant" });
    if ("nothing" in held) return null;
    return { kind: APP_CHANGE_CARD_KIND, data: await server.settle(person, held) };
  } catch {
    return null;
  }
}

/** The Shop's own card for a change undone in words, as the engine's: the server takes the change back, and the card says what went back. Null where the change is not one the server holds, or can no longer be undone there: the Shop's own card stands, and undoes it the page's way. */
export async function undoneCard(server: AppServer, person: AppPerson, card: Card): Promise<Card | null> {
  const change = card.kind === "undo-change" ? (card.data as { change?: unknown } | null)?.change : null;
  if (typeof change !== "string") return null;
  try {
    const entry = (await server.log(person, 50)).find((row) => row.id === change);
    if (!entry || entry.undone || !entry.undoable) return null;
    await server.undo(person, entry.id, { source: "assistant" });
    /* Each fact, going back: what it moved to, then what it was. */
    const facts = (entry.facts ?? []).map((fact) => ({ label: fact.label, value: fact.value.includes(" → ") ? fact.value.split(" → ").reverse().join(" → ") : fact.value }));
    return { kind: APP_RECEIPT_CARD_KIND, data: { id: globalThis.crypto.randomUUID(), kind: "undone", title: entry.title, facts } };
  } catch {
    return null;
  }
}

/** What a press on the engine's card did, in the marks the Shop's context reads of a press: a change made, one undone or turned down, or the way to the Permissions page from a card that is blocked. */
export function pressMarks(pressed: AppPreview): { confirmation?: { action: string; count: number; ids: string[]; steps?: { action: string; count: number; ids: string[] }[] }; undo?: { action: string; count: number; dismissed: boolean }; pressed?: string } {
  const ids = [...pressed.ids];
  if (pressed.status === "confirmed") {
    const steps = pressed.steps?.map((step) => ({ action: step.action, count: step.ids?.length ?? 0, ids: [...(step.ids ?? [])] }));
    return { confirmation: { action: pressed.action, count: ids.length, ids, ...(steps && steps.length > 1 ? { steps } : {}) } };
  }
  if (pressed.status === "undone") return { undo: { action: pressed.action, count: ids.length, dismissed: false } };
  if (pressed.status === "dismissed" || pressed.status === "refused") return { undo: { action: pressed.action, count: ids.length, dismissed: true } };
  if (pressed.step.step === "refuse") return { pressed: "It took them to the Permissions page, the only place a blocked action is allowed. Nothing has changed." };
  return {};
}
