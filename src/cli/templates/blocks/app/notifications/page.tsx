/**
 * The notifications block: the full list a notification panel's See all
 * opens, the same rows the panel shows, laid out as a page. Filter by All or
 * Unread and by category, open a row to read it, clear one with its close
 * button, or read or clear them all from the page header. The notifications
 * are placeholders (components/blocks/notifications.ts holds them); read your own.
 */

import { Inbox } from './Inbox';

export default function NotificationsPage() {
  return <Inbox />;
}
