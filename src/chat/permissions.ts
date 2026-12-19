/**
 * Permissions for the actions an assistant or an agent proposes, and the one
 * decision every caller reads: what happens next when an action is asked for.
 *
 * Think of an employee. They may be allowed to send invoices and not to approve
 * expenses: that is permission, and it is about the function. Allowed or not,
 * they still check their work each time: that is the card that shows the change,
 * and it is about the one change. Neither stands in for the other.
 *
 * The path of an action, whoever asks for it:
 *
 *   asked for -> `nextActionStep`
 *     refuse   nothing is shown to the person: an agent asked for something blocked
 *     ask      the person is asked for the function alone (an InterruptCard)
 *     confirm  the change's own card, from what it was to what it will be (an ActionCard)
 *   confirmed -> the change is made, and logged (`ActionLogEntry`)
 *
 * A permissions page reads `permissionOf` and writes `setPermission`; an activity
 * log lists `ActionLogEntry`s. Both are blocks (`npx rift-ds init block
 * permissions`, `activity`). Run the same decision on the server before a change
 * is made: a card that was never shown protects nothing.
 *
 * No dependencies: a page and its route share it.
 */

/** What an assistant or an agent may do with one action. Every action starts on `ask`. */
export type ActionPermission = 'blocked' | 'ask' | 'always';

/** What the person has set, by action id. An id in neither list is on `ask`. Plain data, so it stores and sends as JSON. */
export interface ActionPermissions {
  /** Never asks for these again. Each change still gets its own card. */
  always?: readonly string[];
  /** May not use these at all. */
  blocked?: readonly string[];
}

/** An action, as a permission sees it: a `defineAction` row fits. */
export interface PermittedAction {
  id: string;
  /** Other actions whose work this one also does (billing time sends an invoice), so blocking one of them blocks this too. */
  uses?: readonly string[];
}

/** The action whose block stops this one: itself, or one whose work it does. Null when none does. */
export function actionBlockedBy(permissions: ActionPermissions, action: PermittedAction): string | null {
  return [action.id, ...(action.uses ?? [])].find((id) => permissions.blocked?.includes(id)) ?? null;
}

/** An action's permission as it stands, a block on an action it uses included. */
export function permissionOf(permissions: ActionPermissions, action: PermittedAction): ActionPermission {
  if (actionBlockedBy(permissions, action)) return 'blocked';
  return permissions.always?.includes(action.id) ? 'always' : 'ask';
}

/** The settings with one action's permission changed. */
export function setPermission(permissions: ActionPermissions, id: string, permission: ActionPermission): ActionPermissions {
  const without = (list: readonly string[] | undefined) => (list ?? []).filter((entry) => entry !== id);
  return {
    always: permission === 'always' ? [...without(permissions.always), id] : without(permissions.always),
    blocked: permission === 'blocked' ? [...without(permissions.blocked), id] : without(permissions.blocked),
  };
}

/** What happens next when an action is asked for. `by` names the action whose block is in the way. */
export type ActionStep =
  | { step: 'refuse'; by: string }
  | { step: 'ask'; because: 'first' }
  | { step: 'ask'; because: 'blocked'; by: string }
  | { step: 'confirm' };

/** Who asked, and whether the person has just allowed it. */
export interface ActionRequest {
  /**
   * `person`: they asked their own assistant, so a block is theirs to lift and they
   * are asked. `agent`: an outside agent asked, so a block is a flat no: blocked
   * means it may not even bring it up.
   */
  from: 'person' | 'agent';
  /** The person has just allowed this action, for this one change. */
  allowedOnce?: boolean;
}

/** The one decision on the path: refuse, ask for the function, or show the change to confirm. */
export function nextActionStep(permissions: ActionPermissions, action: PermittedAction, { from, allowedOnce = false }: ActionRequest): ActionStep {
  const by = actionBlockedBy(permissions, action);
  if (by && from === 'agent') return { step: 'refuse', by };
  if (allowedOnce) return { step: 'confirm' };
  if (by) return { step: 'ask', because: 'blocked', by };
  return permissionOf(permissions, action) === 'always' ? { step: 'confirm' } : { step: 'ask', because: 'first' };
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
