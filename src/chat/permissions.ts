/**
 * Permissions for the actions an assistant or an agent proposes, and the one
 * decision every caller reads: what happens next when an action is asked for.
 *
 * Think of an employee. Some work they never touch, some they show you before it
 * goes out, and some they just do and tell you about. That is the whole model, one
 * setting for each action:
 *
 *   blocked   never uses it
 *   ask       shows each change on a card, and Confirm there makes it
 *   always    makes the change at once
 *
 * Either way a card says what changed, with Undo. Where each action starts follows
 * from its `impact`: the few that can do real harm start on `ask`, the rest on
 * `always`, and the person can set any of them otherwise.
 *
 * The path of an action, whoever asks for it:
 *
 *   asked for -> `nextActionStep`
 *     refuse   it is blocked, whoever asked. The person's own assistant says so on a
 *              card that leads to the Permissions page, the one place a block is
 *              lifted; an agent is simply told no
 *     ask      an outside agent, with no card of its own: the person is asked on their page
 *     confirm  the change's own card, from what it was to what it will be (an ActionCard)
 *     apply    it is made at once, and the card says what changed, with Undo
 *   confirmed or applied -> the change is made, and logged (`ActionLogEntry`)
 *
 * A permissions page reads `permissionOf` and writes `setPermission`; an activity
 * log lists `ActionLogEntry`s. Both are blocks (`npx rift-ds init block
 * permissions`, `activity`). Run the same decision on the server before a change
 * is made: a card that was never shown protects nothing.
 *
 * No dependencies: a page and its route share it.
 */

/** What an assistant or an agent may do with one action. Where each starts follows from its `impact` (`startingPermission`). */
export type ActionPermission = 'blocked' | 'ask' | 'always';

/** What the person has set, by action id. An id in no list is where its action's `impact` starts it. Plain data, so it stores and sends as JSON. */
export interface ActionPermissions {
  /** Makes these at once, each with a card that says what changed. */
  always?: readonly string[];
  /** Shows each of these to confirm, where the action would otherwise start on Always allow. */
  ask?: readonly string[];
  /** May not use these at all. */
  blocked?: readonly string[];
}

/**
 * The most harm one use of an action can do, judged by its worst use:
 * `none`, it only adds something the person alone sees (a saved report); `low`,
 * an edit to such a thing, or a record nobody else acts on; `medium`, a change
 * others may see or work from that Undo puts right; `high`, money that moves,
 * prices changed across many, a core record deleted, or anything that cannot be
 * undone. Only `high` starts on Ask first; the rest start on Always allow.
 */
export type ActionImpact = 'none' | 'low' | 'medium' | 'high';

/** An action, as a permission sees it: a `defineAction` row fits. */
export interface PermittedAction {
  id: string;
  /** How much harm it can do, which sets where its permission starts: Ask first for `high`, and for an action that does not say; Always allow for the rest. */
  impact?: ActionImpact;
  /** Other actions whose work this one also does (billing time sends an invoice), so blocking one of them blocks this too. */
  uses?: readonly string[];
}

/** The action whose block stops this one: itself, or one whose work it does. Null when none does. */
export function actionBlockedBy(permissions: ActionPermissions, action: PermittedAction): string | null {
  return [action.id, ...(action.uses ?? [])].find((id) => permissions.blocked?.includes(id)) ?? null;
}

/** Whether an action is one of the few to check: rated `high`, or not rated. */
const isHeavy = (action: PermittedAction) => (action.impact ?? 'high') === 'high';

/** Where an action's permission starts, before anyone sets it: `ask` for one rated `high` or not rated, `always` for the rest. */
export const startingPermission = (action: PermittedAction): ActionPermission => (isHeavy(action) ? 'ask' : 'always');

/** An action's permission as it stands, a block on an action it uses included. */
export function permissionOf(permissions: ActionPermissions, action: PermittedAction): ActionPermission {
  if (actionBlockedBy(permissions, action)) return 'blocked';
  if (permissions.always?.includes(action.id)) return 'always';
  return permissions.ask?.includes(action.id) ? 'ask' : startingPermission(action);
}

/** The settings with one action's permission changed. */
export function setPermission(permissions: ActionPermissions, id: string, permission: ActionPermission): ActionPermissions {
  const without = (list: readonly string[] | undefined) => (list ?? []).filter((entry) => entry !== id);
  return {
    ...permissions,
    always: permission === 'always' ? [...without(permissions.always), id] : without(permissions.always),
    ask: permission === 'ask' ? [...without(permissions.ask), id] : without(permissions.ask),
    blocked: permission === 'blocked' ? [...without(permissions.blocked), id] : without(permissions.blocked),
  };
}

/** What happens next when an action is asked for. `by` names the action whose block is in the way. */
export type ActionStep =
  | { step: 'refuse'; by: string }
  | { step: 'ask'; because: 'first' }
  /** @deprecated Never returned: a block is lifted on the Permissions page alone, so something blocked is always `refuse`. */
  | { step: 'ask'; because: 'blocked'; by: string }
  | { step: 'confirm' }
  /** Nothing to ask: make it, then show what changed, with Undo. */
  | { step: 'apply' };

/** Who asked, and whether the person has just allowed it. */
export interface ActionRequest {
  /**
   * `person`: they asked their own assistant, which has a card to show them each
   * change on. `agent`: an outside agent asked, which has none, so their page asks.
   */
  from: 'person' | 'agent';
  /** The person has just allowed this action, for this one change. It never lifts a block. */
  allowedOnce?: boolean;
}

/** The one decision on the path: refuse, ask the person first, show the change to confirm, or make it. */
export function nextActionStep(permissions: ActionPermissions, action: PermittedAction, { from, allowedOnce = false }: ActionRequest): ActionStep {
  const by = actionBlockedBy(permissions, action);
  if (by) return { step: 'refuse', by };
  if (permissionOf(permissions, action) === 'always') return { step: 'apply' };
  /* The person's own assistant has a card in front of them to confirm on. An agent has none, so their page asks, and that answer is the confirmation. */
  if (from === 'person') return { step: 'confirm' };
  return allowedOnce ? { step: 'apply' } : { step: 'ask', because: 'first' };
}

/** One line of an activity log: a change that was made, by whom and through what. Added to, never edited: an undo is a line of its own. */
export interface ActionLogEntry {
  id: string;
  /** The action's id. */
  action: string;
  /** What it did, in words: "INV-0137 voided". */
  title: string;
  /** When, as an ISO time. */
  at: string;
  /** Who it was made by or for. */
  person: string;
  /** Through the app's own page, its assistant, or an outside agent. */
  source: 'page' | 'assistant' | 'agent';
  /** The assistant's or the agent's name. */
  client?: string;
  /** How an assistant's or an agent's change was let through. */
  permission?: 'once' | 'always';
  /** What changed, a label and a value each ("Status", "Sent → Void"), as its card showed. */
  facts?: readonly { label: string; value: string }[];
  /** Whether it has since been undone. */
  undone?: boolean;
}
