/** What the demos' store tests share: an agent's permissions, set as the person would on its page. */

import type { ActionPermission } from "rift-ds/chat/actions";
import { UNNAMED_AGENT, agentOn, demoServerFor, personOf } from "../agents";
import type { AppAccess } from "../engine/permissions";
import { updateStore } from "../store";

/** Sets what Rift AI, or an agent by the name it gives, may do with an action. */
export async function setPermission(code: string, who: string, action: string, permission: ActionPermission) {
  const actor = who === "assistant" ? who : (await agentOn(code, who)).id;
  await demoServerFor(code).setPermission(personOf(code), actor, action, permission);
}

/** Lets an agent use every action without asking. */
export async function allowEverything(code: string, client?: string) {
  const { id } = await agentOn(code, client);
  const server = demoServerFor(code);
  for (const action of server.app.actions) await server.setPermission(personOf(code), id, action.id, "always");
}

/** The most an agent, by the name it gives, or Rift AI may have of each feature. */
export async function limitTo(code: string, limit: AppAccess, who: string = UNNAMED_AGENT) {
  const actor = who === "assistant" ? who : (await agentOn(code, who)).id;
  await updateStore(code, (record) => ({ record: { ...record, access: { ...record.access, limits: { ...record.access?.limits, [actor]: limit } } }, result: null }));
}

/** Who the page is viewing as. */
export const viewAs = (code: string, role: string) => updateStore(code, (record) => ({ record: { ...record, access: { ...record.access, role } }, result: null }));
