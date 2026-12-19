/**
 * Permissions: what a person, and an agent acting for them, may do with each
 * major feature of an app. Three levels, and no others:
 *
 * - `blocked`: the feature's data does not exist for them. No page, table,
 *   total, joined column or answer carries it.
 * - `read`: its pages and tables are there; its actions are not.
 * - `write`: its actions too, each still confirmed.
 *
 * An app names its features once, in its manifest, where every page and every
 * part must say which one it belongs to; every action row says what it needs of
 * each (`needs`, engine/actions.ts). So nothing is added without a permission.
 * An agent never has more than the person it acts for (`narrow`). A level nobody
 * set reads as blocked: a feature added without a rule stays shut.
 *
 * Access is the first of three parts. The second is **consequence**: how much an
 * act matters. Going to a page or changing a view has none, so it never asks.
 * An action row says `minor` (a record edit that undoes cleanly) or `major`
 * (money, a cancellation, anything that reaches someone else), and a feature can
 * be `sensitive`, so reading it asks too. It is there for the person to decide by,
 * and decides nothing itself. The third is **approval**: every action starts on ask
 * first, so before an assistant or an agent uses a function (voiding invoices), the
 * person is asked whether it may, once or always, and always is kept
 * (`ActorSettings.always`) where they can see it and take it back. A person's own
 * press never asks: they are the one who would be asked.
 *
 * The person can also block one action outright (`ActorSettings.block`). An action
 * that does another's work (`uses`, engine/actions.ts) is blocked with it, so a
 * workflow is never a way round.
 *
 * Think of an employee: allowed to send invoices, not to approve expenses, and
 * still checking their work each time.
 *
 * Approval is for the function, never for one use of it. Each change still gets
 * its own confirmation, always allowed or not: the first time, the function is asked for alone, and then
 * the change is shown.
 *
 * The decision itself is the package's (`nextActionStep`, rift-ds/chat/actions):
 * what this file adds is access by feature, reads, and settings for two actors.
 *
 * Incubated in the package's shape: pure, and it imports only the package.
 */

import { actionBlockedBy, nextActionStep, permissionOf, type ActionPermissions, type ActionRequest, type ActionStep, type PermittedAction } from "rift-ds/chat/actions";

export type AccessLevel = "blocked" | "read" | "write";
export const ACCESS_LEVELS: readonly AccessLevel[] = ["blocked", "read", "write"];

/** A major feature of the app, the unit a permission is given over. */
export interface AppFeature {
  id: string;
  label: string;
  /** What it covers, in a line. */
  about: string;
  /** Whether an assistant or an agent asks before it reads this, the first time. */
  sensitive?: boolean;
}

/** A level for each feature, by its id. */
export type AppAccess = Readonly<Record<string, AccessLevel>>;

/** What an action needs: at least this level of each feature it touches. */
export type AccessNeeds = Readonly<Record<string, Exclude<AccessLevel, "blocked">>>;

const rank = (level: AccessLevel | undefined) => Math.max(0, ACCESS_LEVELS.indexOf(level ?? "blocked"));

export const levelOf = (access: AppAccess, feature: string): AccessLevel => ACCESS_LEVELS[rank(access[feature])];

/** Whether a feature can be read. A page or part that belongs to none (`null`) is open to everyone. */
export const canRead = (access: AppAccess, feature: string | null) => feature === null || levelOf(access, feature) !== "blocked";

/** Whether every need is met. */
export const allows = (access: AppAccess, needs: AccessNeeds) => Object.entries(needs).every(([feature, level]) => rank(access[feature]) >= rank(level));

/** Whether every feature a change touches can at least be read, so its line in a log may be shown. */
export const canSee = (access: AppAccess, needs: AccessNeeds) => Object.keys(needs).every((feature) => canRead(access, feature));

/** The lesser of two accesses, feature by feature: what an agent has when it acts for a person. */
export const narrow = (person: AppAccess, limit: AppAccess | undefined): AppAccess =>
  limit ? Object.fromEntries(Object.keys(person).map((feature) => [feature, rank(limit[feature]) < rank(person[feature]) ? levelOf(limit, feature) : levelOf(person, feature)])) : person;

/** Whether one access has less than another anywhere. */
export const isNarrower = (access: AppAccess, than: AppAccess) => Object.keys(than).some((feature) => rank(access[feature]) < rank(than[feature]));

/** An access as it was sent, rebuilt: known features and levels only, each one left out reading as blocked; null when it is no such thing. */
export function sanitiseAccess(value: unknown, features: readonly AppFeature[]): AppAccess | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const sent = value as Record<string, unknown>;
  return Object.fromEntries(features.map(({ id }) => [id, ACCESS_LEVELS.includes(sent[id] as AccessLevel) ? (sent[id] as AccessLevel) : "blocked"]));
}

/** Why an action is refused, in words a person or an agent can pass on; null when it is allowed. */
export function accessRefusal(access: AppAccess, needs: AccessNeeds, features: readonly AppFeature[]): string | null {
  const label = (id: string) => features.find((feature) => feature.id === id)?.label.toLowerCase() ?? id;
  const short = Object.entries(needs).filter(([feature, level]) => rank(access[feature]) < rank(level));
  if (!short.length) return null;
  const shut = short.filter(([feature]) => !canRead(access, feature)).map(([feature]) => label(feature));
  const readOnly = short.filter(([feature]) => canRead(access, feature)).map(([feature]) => label(feature));
  return [shut.length ? `No access to ${shut.join(" or ")}.` : "", readOnly.length ? `Read only access to ${readOnly.join(" and ")}, so this change is not allowed.` : ""].filter(Boolean).join(" ");
}

/* ------------------------------------------------------------ consequence and approval */

/** How much an action matters: `minor`, an edit that undoes cleanly; `major`, money, a cancellation, or anything that reaches someone else. What has no consequence (a page opened, a view changed) is no action and never asks. */
export type Consequence = "minor" | "major";

/** Who acts for the person: the app's own assistant, or an outside agent over MCP. */
export type Actor = "assistant" | "agent";

/** What a person lets one actor do. */
export interface ActorSettings {
  /** The most it may have of each feature; the person's own level when absent. */
  limit?: AppAccess;
  /** What it never has to ask for, as the person chose, by key (`approvalKey`). */
  always: string[];
  /** The actions it may not use at all, by the same keys. */
  block?: string[];
}

export const DEFAULT_ACTOR: ActorSettings = { always: [] };

/** What an approval is kept under: one action, or reading one feature. */
export const approvalKey = { act: (action: string) => `act:${action}`, read: (feature: string) => `read:${feature}` };

/** How a change's function was let through, kept on its line in the log: allowed once, or always allowed. */
export type Approved = "once" | "always";

/** The person's choice for one key, kept in one list and out of the other. Ask first is where every action starts, so it is neither. */
export const choose = (settings: ActorSettings, key: string, asking: "ask" | "always" | "block"): ActorSettings => ({
  ...settings,
  block: asking === "block" ? [...new Set([...(settings.block ?? []), key])] : (settings.block ?? []).filter((entry) => entry !== key),
  always: asking === "always" ? [...new Set([...settings.always, key])] : settings.always.filter((entry) => entry !== key),
});

/** The settings as the package's decision reads them: by action id, the features' keys left out. */
export function actionPermissions(settings: ActorSettings): ActionPermissions {
  const prefix = approvalKey.act("");
  const ids = (keys: readonly string[] = []) => keys.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
  return { always: ids(settings.always), blocked: ids(settings.block) };
}

/** The action whose block stops this one: itself, or one whose work it does. Null when none does. */
export const blockedBy = (settings: ActorSettings, action: PermittedAction): string | null => actionBlockedBy(actionPermissions(settings), action);

/** What happens next when an action is asked for: refuse, ask for the function, or show the change to confirm. The one decision the chat route, the page's card and an agent's apply all read (rift-ds/chat/actions). */
export const stepFor = (settings: ActorSettings, action: PermittedAction, request: ActionRequest): ActionStep => nextActionStep(actionPermissions(settings), action, request);

/** Whether an actor may use an action without asking for it first: only where the person said always. Null when they must be asked, as every action starts. */
export const standingApproval = (settings: ActorSettings, action: PermittedAction): "always" | null => (permissionOf(actionPermissions(settings), action) === "always" ? "always" : null);

/** Whether reading a feature must be asked about first. */
export const asksToRead = (settings: ActorSettings, feature: AppFeature | undefined) => Boolean(feature?.sensitive) && !settings.always.includes(approvalKey.read(feature!.id));

/** One actor's settings as they were sent, rebuilt: known features, levels and keys only. */
export function sanitiseActor(value: unknown, features: readonly AppFeature[], actions: readonly string[]): ActorSettings {
  const sent = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const known = new Set([...actions.map(approvalKey.act), ...features.filter((feature) => feature.sensitive).map((feature) => approvalKey.read(feature.id))]);
  const limit = sanitiseAccess(sent.limit, features);
  const keys = (list: unknown) => (Array.isArray(list) ? [...new Set(list.filter((key): key is string => typeof key === "string" && known.has(key)))] : []);
  const block = keys(sent.block).filter((key) => key.startsWith(approvalKey.act("")));
  /* Named both ways, blocked wins. */
  return { ...(limit ? { limit } : {}), always: keys(sent.always).filter((key) => !block.includes(key)), ...(block.length ? { block } : {}) };
}
