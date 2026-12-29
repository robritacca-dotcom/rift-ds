/**
 * What the Shop's chat reads of a visitor before it answers: their records and
 * what they let Rift AI do, from the Shop's own server (rift-ds/app) and never
 * from what their page sent. The engine reads the records itself for every
 * tool it brings; the Shop's own tools (a report, the calendar, the payments)
 * are worked out from the ledger, so the records are handed to them as the
 * edits laid over it (what the visitor changed, by record), and the
 * permissions as the settings the Shop's words read.
 */
import type { AppServer, RecordsChanged } from "rift-ds/app/server";
import { settingsFromRows } from "@/lib/demos/app";
import type { ActorSettings } from "@/lib/demos/engine/permissions";
import type { OrderEdits } from "@/lib/order-actions";
import { shopPerson } from "./server";

/** What a visitor changed, as the Shop's engine holds edits: one map, by record, across every kind. */
export const editsFrom = (changed: Record<string, RecordsChanged>): OrderEdits => Object.assign({}, ...Object.values(changed).map((kind) => kind.set)) as OrderEdits;

/** A visitor's records and Rift AI's permissions, from the Shop's server; null where there is no visitor or the server cannot say. */
export async function shopChatView(server: AppServer, visitor: string | null): Promise<{ edits: OrderEdits; assistant: ActorSettings } | null> {
  if (!visitor || !server.changed) return null;
  const person = shopPerson(visitor);
  try {
    const [changed, state] = await Promise.all([server.changed(person), server.state(person)]);
    return { edits: editsFrom(changed), assistant: settingsFromRows(state.permissions.assistant) };
  } catch {
    return null;
  }
}
