/** What the demos' store tests share: an agent's permissions, set as the person would on its page. */

import type { ActionPermission } from "rift-ds/chat/actions";
import { agentOn, demoServerFor, personOf } from "./agents";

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
