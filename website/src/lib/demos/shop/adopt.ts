/**
 * A visitor the Shop's server has only just met, and what their page already
 * holds. A page that could not reach the server keeps its changes itself, and
 * a person can set what Rift AI may do before they change anything; the first
 * message to Rift AI is what opens their Shop on the server (plans/master-plan.md).
 * So that message's request carries the page's edits and its settings, and
 * they are taken up here once, before the chat reads anything: the edits
 * written into the visitor's records as the changes they are, and the
 * settings set as the person's own. From then on the server is the one truth,
 * and nothing a page sends is believed over it.
 *
 * What is taken up was checked before it gets here: the edits field by field
 * against the Shop's own records (`sanitiseEdits`), the settings against its
 * actions (`sanitiseActor`).
 */
import type { RecordChange } from "rift-ds/app";
import type { AppData, AppPerson, AppServer } from "rift-ds/app/server";
import { approvalKey, type ActorSettings } from "@/lib/demos/engine/permissions";
import type { OrderEdits } from "@/lib/order-actions";
import { shopKindOf } from "./features";

const ACT = approvalKey.act("");
const actionsIn = (keys: readonly string[] = []) => keys.filter((key) => key.startsWith(ACT)).map((key) => key.slice(ACT.length));

/** Takes up a page's edits and what its person lets Rift AI do, for a visitor with nothing on the server yet. Says how much of each it took. */
export async function adoptPage(server: AppServer, data: AppData, person: AppPerson, sent: { edits: OrderEdits; assistant: ActorSettings }): Promise<{ records: number; settings: number }> {
  const changes: RecordChange[] = Object.entries(sent.edits).flatMap(([id, edit]) => {
    const entity = shopKindOf(id);
    /* Nothing is expected of the record first: the page's word for a field stands over the seed's, whatever that was. */
    return entity && Object.keys(edit).length ? [{ kind: "edit" as const, entity, id, before: {}, after: { ...edit } }] : [];
  });
  if (changes.length) await data.write(changes, { person, action: "adopt", params: {}, key: globalThis.crypto.randomUUID(), undo: false });
  /* Only what differs from where the Shop starts each action: a page sends every action's setting, and most are the server's own already. */
  const standing = new Map((await server.state(person)).permissions.assistant.map((row) => [row.id, row.permission]));
  const settings = ([["blocked", sent.assistant.block], ["ask", sent.assistant.ask], ["always", sent.assistant.always]] as const).flatMap(([permission, keys]) => actionsIn(keys).filter((id) => standing.has(id) && standing.get(id) !== permission).map((id) => ({ id, permission })));
  for (const { id, permission } of settings) await server.setPermission(person, "assistant", id, permission);
  return { records: changes.length, settings: settings.length };
}
