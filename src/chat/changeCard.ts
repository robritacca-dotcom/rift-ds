/** What the app's server sends the chat by name: the card a change is drawn on, and the page a reply opens. */
export const APP_CHANGE_CARD_KIND = 'app-change';
/** The card for what the assistant did on the person's screen and changed no record by: a page opened, a control set. */
export const APP_RECEIPT_CARD_KIND = 'app-receipt';
/** The card for a chart of the app's records. ChatProvider draws its figures as a table; `chartRenderers` (rift-ds/chat/charts, which needs recharts) draws the chart itself. */
export const APP_CHART_CARD_KIND = 'app-chart';
/** The card for one record, shown when the person asks about it: what is on file, and the way to its page. A host's renderer of this kind draws a kind of record its own way. */
export const APP_RECORD_CARD_KIND = 'app-record';
/** The page action that opens a page of the app: the provider follows it with the app's own router. */
export const OPEN_PAGE_ACTION = 'app-open-page';
/** The page action that sets a control on the reader's screen: the provider runs it through the control's own registration. */
export const SET_CONTROL_ACTION = 'app-set-control';

/**
 * The words the cards use, each with an English default. A button's words are
 * the destination or the action alone, behind its icon, with no verb in front:
 * "Orders" and "Permissions", never "Go to Orders" or "Open Permissions". What
 * a press says as the person's message is a sentence of its own (`sayOpen`,
 * `sayOpenPermissions`, `sayBack`), so the button stays short.
 */
export interface AppChangeCardCopy {
  /**
   * The question an action on Ask first used to open with, on a card of its own.
   * @deprecated Not shown: an action on Ask first goes straight to the change's own card.
   */
  askTitle: (assistant: string, action: string) => string;
  /**
   * The words under that question.
   * @deprecated Not shown, as `askTitle`.
   */
  askDetail: string;
  /** The title of the card that stands in for a change the person blocked. */
  blockedTitle: (action: string) => string;
  /** Under it: nothing changed, and where the setting is. */
  blockedDetail: string;
  /** Blocked because it does the work of another action that is. */
  blockedByDetail: (other: string) => string;
  /** Its status, on the badge at its title's end. */
  blocked: string;
  /** The way to the Permissions page (`permissionsPath` in `defineApp`), as its button reads: the page's name. */
  openPermissions: string;
  /** What that press says, as the person's message. */
  sayOpenPermissions: string;
  /** What the status badge says on the card of a change made with nothing asked. */
  made: string;
  /** The question on a change that waits on its permission, about the change itself. Allowing it is the confirm. */
  askChange: (title: string) => string;
  /** The same question where the action says what it would do in its own words (`wording.ask` on the action): given the assistant's name and those words, "Allow Rift AI to refund ORD-1019956?". */
  askChangeAs: (assistant: string, what: string) => string;
  /** Under it, beside what the change does: what Always allow would stop. */
  askChangeDetail: (action: string) => string;
  /** The answer that makes this one, and leaves the next to ask again. */
  once: string;
  /** The answer that makes this one, and the next ones at once. */
  always: string;
  /** The answer that turns this one down. The next still asks. */
  refuse: string;
  /**
   * The answer that left a block as it was.
   * @deprecated Not shown: a block is lifted on the Permissions page alone.
   */
  keepBlocked: string;
  /** What each answer leaves on its card. `keepBlocked` is no longer shown. */
  answered: { once: string; always: string; refuse: string; keepBlocked: string };
  /** What each press says, as the person's message. `once` and `refuse` are no longer sent: allowing a change says `confirm`, and Don't allow says `dismiss`. */
  say: { once: (action: string) => string; always: (action: string) => string; refuse: (action: string) => string; confirm: (title: string) => string; dismiss: string; undo: string; };
  /** A change that can never be undone says so before it is allowed. */
  irreversible: (reason: string) => string;
  /** The question on several changes that wait on one answer. */
  askChanges: (count: number) => string;
  /** The title of the card for several changes of which some are blocked. */
  blockedSteps: (blocked: number, count: number) => string;
  /** The page receipt's one line: "Navigated to Orders". The page's name inside it becomes the link. */
  opened: (title: string) => string;
  /**
   * The label of the page receipt's from and to.
   * @deprecated Not shown: the page receipt is one row, with no from and to.
   */
  page: string;
  /** The page receipt's way back, as its button reads: the page they left, behind a back arrow. */
  back: (title: string) => string;
  /** What that press says, as the person's message. */
  sayBack: (title: string) => string;
  /**
   * The title of a control's receipt when it named no value.
   * @deprecated The receipt is one row that says the value: `controlSetTo`.
   */
  controlSet: (label: string) => string;
  /** The receipt for one control the assistant set, on its one row: the control and what it reads now. */
  controlSetTo: (label: string, value: string) => string;
  /** A control asked to be set to what it already reads, given its name and the value: "Density is already Compact". Nothing changed, so the row has no Undo. */
  controlAlready: (label: string, value: string) => string;
  /** The control receipt's title when the page would not take the value. */
  controlNotSet: (label: string) => string;
  /** What several controls set together are called as a group, for a screen reader: each is its own row. */
  controlsSet: (count: number) => string;
  /** The control receipt's Undo. */
  undo: string;
  /** What Undo says for a control that goes back to a value, as the person's message. */
  sayUndoControl: (label: string, before: string) => string;
  /** What Undo says for a control that goes back to empty. */
  sayClearControl: (label: string) => string;
  /** How an empty value reads on a control's receipt. */
  empty: string;
  /** The receipt for several controls of one thing set together (a table's filter and sort), given what they are parts of: "Orders table updated". */
  viewChanged: (group: string) => string;
  /** What its one Undo says, as the person's message. */
  sayUndoView: (group: string) => string;
  /** The way from a chart to the rows it counts, given what they are called: its button, which reads as their name ("Orders"), and what the press says. */
  showRows: (noun: string) => string;
  /** What that press says, as the person's message. */
  sayShowRows: (noun: string) => string;
  /**
   * What joined the settings one Undo named when several went back in one message.
   * @deprecated Not used: each control set has its own row and its own Undo.
   */
  sayJoin: string;
  /** The receipt for a change the assistant took back when asked in words: its title, and its status. */
  undoneTitle: (title: string) => string;
  /** What that receipt's status badge says. */
  undone: string;
  /** The way from a change's card to the record it made or changed, as its button reads: the record's own name. */
  open: (title: string) => string;
  /** What that press says, as the person's message. */
  sayOpen: (title: string) => string;
  /** The way from a made change's card to its line on the Activity page, as its button reads. */
  activity: string;
  /** What that press says, as the person's message. */
  sayActivity: string;
}

export const DEFAULT_APP_CHANGE_COPY: AppChangeCardCopy = {
  askTitle: (assistant, action) => `Let ${/^assistant$/i.test(assistant) ? 'the assistant' : assistant} use ${action}?`,
  askDetail: 'Always allow stops it asking again.',
  blockedTitle: (action) => `${action} is blocked`,
  blockedDetail: 'Nothing has changed. You can allow it on the Permissions page.',
  blockedByDetail: (other) => `It includes ${other}, which you blocked. Nothing has changed. You can allow it on the Permissions page.`,
  blocked: 'Blocked',
  openPermissions: 'Permissions',
  sayOpenPermissions: 'Open Permissions',
  made: 'Done',
  askChange: (title) => `Allow “${title}”?`,
  askChangeAs: (assistant, what) => `Allow ${/^assistant$/i.test(assistant) ? 'the assistant' : assistant} to ${what}?`,
  askChangeDetail: (action) => `Always allow stops it asking for ${action}.`,
  once: 'Allow once',
  always: 'Always allow',
  refuse: 'Don’t allow',
  keepBlocked: 'Keep blocked',
  answered: { once: 'Allowed once', always: 'Always allowed', refuse: 'Not allowed', keepBlocked: 'Kept blocked' },
  say: {
    once: (action) => `Yes, allow ${action} this once`,
    always: (action) => `Yes, always allow ${action}`,
    refuse: (action) => `No, don’t allow ${action}`,
    confirm: (title) => `Yes, allow it: ${title}`,
    dismiss: 'No, don’t allow it',
    undo: 'Undo that change',
  },
  irreversible: (reason) => `This cannot be undone: ${reason}`,
  askChanges: (count) => `Allow these ${count} changes?`,
  blockedSteps: (blocked, count) => `${blocked} of these ${count} changes ${blocked === 1 ? 'is' : 'are'} blocked`,
  opened: (title) => `Navigated to ${title}`,
  page: 'Page',
  back: (title) => title,
  sayBack: (title) => `Take me back to ${title}`,
  controlSet: (label) => `${label} changed`,
  controlSetTo: (label, value) => `${label} changed to ${value}`,
  controlAlready: (label, value) => `${label} is already ${value}`,
  controlNotSet: (label) => `${label} not changed`,
  controlsSet: (count) => `${count} settings changed`,
  undo: 'Undo',
  sayUndoControl: (label, before) => `Set ${label} back to ${before}`,
  sayClearControl: (label) => `Clear ${label}`,
  empty: 'None',
  viewChanged: (group) => `${group} updated`,
  sayUndoView: (group) => `Undo the changes to the ${group}`,
  showRows: (noun) => noun.charAt(0).toUpperCase() + noun.slice(1),
  sayShowRows: (noun) => `Show me those ${noun}`,
  sayJoin: ', and ',
  undoneTitle: (title) => `Undone: ${title}`,
  undone: 'Undone',
  open: (title) => title,
  sayOpen: (title) => `Take me to ${title}`,
  activity: 'Activity',
  sayActivity: 'Show me that change in Activity',
};
