/**
 * A demo's permission settings (lib/demos/engine/permissions.ts): who the visit
 * is viewing as, and what that person lets the demo's assistant and a connected
 * agent do. The page holds them until an agent connects; then the store does
 * (lib/demos/store.ts), and the server reads them from there for every change,
 * read and answer. Every value is picked from a closed list.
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
  agent: ActorSettings;
  /** Whether an agent follows Rift AI's settings, as it does until the person turns this off. Its own are kept for then. */
  synced: boolean;
}

/** Whose settings an actor goes by: its own, or Rift AI's for an agent kept in step with it. */
export const settingsKey = (settings: AccessSettings | undefined, who: Actor): Actor => (settings?.synced === false ? who : "assistant");

/** The settings an actor goes by. Every check reads them here, so none can miss the sync. */
export const actorSettings = (settings: AccessSettings | undefined, who: Actor): ActorSettings => settings?.[settingsKey(settings, who)] ?? DEFAULT_ACTOR;

/** Whether a demo lets its permissions be set: one with a single role has nothing to show, and its agent's changes are confirmed in the agent's own app. */
export const hasPermissions = (demo: Demo | undefined) => (demo?.roles.length ?? 0) > 1;

export const defaultSettings = (demo: Demo): AccessSettings => ({ role: demo.roles[0].id, assistant: DEFAULT_ACTOR, agent: DEFAULT_ACTOR, synced: true });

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
    synced: sent.synced !== false,
  };
}
