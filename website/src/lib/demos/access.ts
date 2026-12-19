/**
 * A demo's permission settings as its checks read them
 * (lib/demos/engine/permissions.ts): who the visit is viewing as, and what that
 * person lets the demo's assistant and the agent now calling do. They are kept by
 * the app framework (rift-ds/app, through lib/demos/app.ts), one set for the
 * assistant and one for each agent; this is one reading of them.
 *
 * A demo has no sign-in: its store's code is the only key, and its fictional
 * records are in the page's own script. So the person's role here shows how
 * permissions work rather than guarding anything, while an agent's limits are
 * held by the server. A real app takes the person from its own sign-in and
 * filters on the server for both. Client-safe.
 */

import { demoById, type Demo, type DemoRole } from "@/data/demos";
import { DEFAULT_ACTOR, isNarrower, narrow, sanitiseActor, type Actor, type ActorSettings, type AppAccess } from "./engine/permissions";

export interface AccessSettings {
  role: string;
  assistant: ActorSettings;
  /** The agent making the call, when one is: each has its own (lib/demos/agents.ts). */
  agent: ActorSettings;
}

/** The settings an actor goes by. */
export const actorSettings = (settings: AccessSettings | undefined, who: Actor): ActorSettings => settings?.[who] ?? DEFAULT_ACTOR;

export const defaultSettings = (demo: Demo): AccessSettings => ({ role: demo.roles[0].id, assistant: DEFAULT_ACTOR, agent: DEFAULT_ACTOR });

export const roleOf = (demo: Demo, settings: AccessSettings | undefined): DemoRole => demo.roles.find((role) => role.id === settings?.role) ?? demo.roles[0];

/** What the person, or whoever acts for them, may do. */
export function accessOf(demoId: string, settings: AccessSettings | undefined, who: "person" | Actor): AppAccess {
  const demo = demoById(demoId)!;
  const person = roleOf(demo, settings).access;
  return who === "person" ? person : narrow(person, actorSettings(settings, who).limit);
}

/** Whether the agent has less than the page's assistant, which would then answer it with more than it may see, or do for it what it may not. */
export const agentSeesLess = (demoId: string, settings: AccessSettings | undefined) =>
  isNarrower(accessOf(demoId, settings, "agent"), accessOf(demoId, settings, "assistant")) || (actorSettings(settings, "agent").block ?? []).some((key) => !actorSettings(settings, "assistant").block?.includes(key));

/** Settings as a page sent them, rebuilt from the demo's own roles, features and actions. */
export function sanitiseSettings(demo: Demo, actions: readonly string[], value: unknown): AccessSettings {
  const sent = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  return {
    role: demo.roles.some((role) => role.id === sent.role) ? (sent.role as string) : demo.roles[0].id,
    assistant: sanitiseActor(sent.assistant, demo.features, actions),
    agent: sanitiseActor(sent.agent, demo.features, actions),
  };
}
