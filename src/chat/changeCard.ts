/** What the app's server sends the chat by name: the card a change is drawn on, and the page a reply opens. */
export const APP_CHANGE_CARD_KIND = 'app-change';
export const OPEN_PAGE_ACTION = 'app-open-page';

/** The words the cards use, each with an English default. */
export interface AppChangeCardCopy {
  /** The permission card's question, given the assistant's name and the action's. */
  askTitle: (assistant: string, action: string) => string;
  askDetail: string;
  /** Asked for something the person blocked. */
  blockedTitle: (action: string) => string;
  blockedDetail: string;
  /** Blocked because it does the work of another action that is. */
  blockedByDetail: (other: string) => string;
  once: string;
  always: string;
  refuse: string;
  keepBlocked: string;
  answered: { once: string; always: string; refuse: string; keepBlocked: string };
  /** What each press says, as the person's message. */
  say: { once: (action: string) => string; always: (action: string) => string; refuse: (action: string) => string; confirm: (title: string) => string; dismiss: string; undo: string };
  /** A change that can never be undone says so before Confirm. */
  irreversible: (reason: string) => string;
}

export const DEFAULT_APP_CHANGE_COPY: AppChangeCardCopy = {
  askTitle: (assistant, action) => `Let ${/^assistant$/i.test(assistant) ? 'the assistant' : assistant} use ${action}?`,
  askDetail: 'Always allow stops it asking again. You still confirm each change.',
  blockedTitle: (action) => `${action} is blocked. Keep it blocked?`,
  blockedDetail: 'Allow once leaves it blocked after this. Always allow unblocks it. You still confirm each change.',
  blockedByDetail: (other) => `It includes ${other}, which you blocked. Allow once leaves that blocked. You still confirm the change.`,
  once: 'Allow once',
  always: 'Always allow',
  refuse: 'Don’t allow',
  keepBlocked: 'Keep blocked',
  answered: { once: 'Allowed once', always: 'Always allowed', refuse: 'Not allowed', keepBlocked: 'Kept blocked' },
  say: {
    once: (action) => `Yes, allow ${action} this once`,
    always: (action) => `Yes, always allow ${action}`,
    refuse: (action) => `No, don’t allow ${action}`,
    confirm: (title) => `Yes, confirm: ${title}`,
    dismiss: 'No, leave it as it is',
    undo: 'Undo that change',
  },
  irreversible: (reason) => `This cannot be undone: ${reason}`,
};
