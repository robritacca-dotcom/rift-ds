/**
 * What the Shop's chat reads of a visitor before it answers: their records and
 * what they let Rift AI do, from the Shop's own server (rift-ds/app) and never
 * from what their page sent. The chat's tools still read the ledger through
 * the Shop's own engine, so the records are handed to it as the edits that
 * engine lays over the ledger (what the visitor changed, by record), and the
 * permissions as the settings its checks read.
 *
 * A request with no visitor's cookie is one who has changed nothing on the
 * server (a page that could not reach it keeps its changes itself): there is
 * nothing to read, and the route goes by what the page sent, as it always did.
 */
import type { AppServer, RecordsChanged } from "rift-ds/app/server";
import { settingsFromRows } from "@/lib/demos/app";
import type { ActorSettings } from "@/lib/demos/engine/permissions";
import type { OrderEdits } from "@/lib/order-actions";
import { shopPerson } from "./server";

/** What a visitor changed, as the Shop's engine holds edits: one map, by record, across every kind. */
export const editsFrom = (changed: Record<string, RecordsChanged>): OrderEdits => Object.assign({}, ...Object.values(changed).map((kind) => kind.set)) as OrderEdits;

/** A visitor's records and Rift AI's permissions, from the Shop's server; null where there is no visitor or the server cannot say. */
export async function shopChatView(server: AppServer, visitor: string | null, pressed?: ActorSettings): Promise<{ edits: OrderEdits; assistant: ActorSettings } | null> {
  if (!visitor || !server.changed) return null;
  const person = shopPerson(visitor);
  try {
    const [changed, state] = await Promise.all([server.changed(person), server.state(person)]);
    const kept = settingsFromRows(state.permissions.assistant);
    /* Always allow, pressed on a card, is sent with the message that says so and may reach here before the server has it: what the page says it always allows is believed where the server still asks, and never where the person has blocked it. */
    const inFlight = (pressed?.always ?? []).filter((key) => kept.ask?.includes(key));
    const assistant = inFlight.length ? { ...kept, always: [...(kept.always ?? []), ...inFlight], ask: (kept.ask ?? []).filter((key) => !inFlight.includes(key)) } : kept;
    return { edits: editsFrom(changed), assistant };
  } catch {
    return null;
  }
}
