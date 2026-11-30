'use client';

/**
 * The one record of the app's notifications and which are unread. The bell
 * in the shell's toolbar (AppShell.tsx) and the notifications block's page
 * (app/notifications/Inbox.tsx) both read it, so a count is the same
 * wherever it shows and "Mark all as read" on the page clears the bell. It
 * lives in memory for the visit. This file is yours: swap it for your own
 * notifications and your server's read state, behind the same
 * `useNotifications`.
 */

import { useSyncExternalStore } from 'react';

/** One notification, as the bell and the notifications page both show it. */
export interface AppNotification {
  id: string;
  /** Which day group the row sits under on the notifications page. */
  group: 'Today' | 'This week' | 'Earlier';
  category: 'payments' | 'cards' | 'team' | 'approvals';
  icon: string;
  title: string;
  text: string;
  /** When it happened, already written for the reader. */
  time: string;
}

const NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', group: 'Today', category: 'payments', icon: 'payments', title: 'Payment received', text: 'Northwind Supply paid invoice 1042 for $4,180.00.', time: '2m' },
  { id: 'n2', group: 'Today', category: 'approvals', icon: 'approval', title: 'Approval needed', text: 'Jordan Reyes asked to spend $1,632.42 from the Software budget.', time: '1h' },
  { id: 'n3', group: 'Today', category: 'cards', icon: 'credit_card_off', title: 'Card frozen', text: 'The card ending in 7781 is frozen until you unfreeze it.', time: '3h' },
  { id: 'n4', group: 'This week', category: 'team', icon: 'person_add', title: 'Invite accepted', text: 'Sam Patel joined the workspace as an admin.', time: 'Tue' },
  { id: 'n5', group: 'This week', category: 'payments', icon: 'schedule', title: 'Payment scheduled', text: '$5,000.00 to Bright Studio goes out on Friday.', time: 'Mon' },
  { id: 'n6', group: 'This week', category: 'approvals', icon: 'receipt_long', title: 'Receipt missing', text: 'Add a receipt for $375.87 at Harbor Bistro.', time: 'Mon' },
  { id: 'n7', group: 'Earlier', category: 'cards', icon: 'credit_card', title: 'New card requested', text: 'Lee Chen asked for a card with a $5,000 limit.', time: 'Nov 18' },
  { id: 'n8', group: 'Earlier', category: 'team', icon: 'shield_person', title: 'Two admins required', text: 'Sensitive changes now need a second admin to approve.', time: 'Nov 14' },
  { id: 'n9', group: 'Earlier', category: 'payments', icon: 'description', title: 'Statement ready', text: 'Your October statement is ready to download.', time: 'Nov 1' },
];

// The record itself, held in memory for the visit.
let inbox: { items: AppNotification[]; unread: string[] } = {
  items: NOTIFICATIONS,
  unread: ['n1', 'n2', 'n3', 'n4'],
};
const inboxListeners = new Set<() => void>();
const subscribeInbox = (listener: () => void) => {
  inboxListeners.add(listener);
  return () => {
    inboxListeners.delete(listener);
  };
};
const readInbox = () => inbox;
function writeInbox(next: typeof inbox) {
  inbox = next;
  inboxListeners.forEach((listener) => listener());
}

/** The notifications, which are unread, and the four things a reader does to them. */
export function useNotifications() {
  const { items, unread } = useSyncExternalStore(subscribeInbox, readInbox, readInbox);
  return {
    items,
    unread,
    /** Marks one as read. */
    read: (id: string) => writeInbox({ items: inbox.items, unread: inbox.unread.filter((other) => other !== id) }),
    /** Marks every one as read. */
    readAll: () => writeInbox({ items: inbox.items, unread: [] }),
    /** Clears one from the list. */
    dismiss: (id: string) =>
      writeInbox({
        items: inbox.items.filter((item) => item.id !== id),
        unread: inbox.unread.filter((other) => other !== id),
      }),
    /** Clears the whole list. */
    clear: () => writeInbox({ items: [], unread: [] }),
  };
}
