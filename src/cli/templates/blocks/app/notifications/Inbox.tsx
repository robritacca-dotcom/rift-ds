'use client';

/**
 * The notifications block's page: the app shell, with the read and clear
 * actions in its header, around the list (components/blocks/NotificationList.tsx).
 * It shares one record of what is read and what is left with the bell in the
 * shell's toolbar (`useNotifications` in components/blocks/notifications.ts),
 * so a count reads the same in both. Swap that record for your own.
 */

import { Button } from 'rift-ds/components/Button/Button';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { NotificationList } from '../../components/blocks/NotificationList';
import { useNotifications } from '../../components/blocks/notifications';

export function Inbox() {
  const { items, unread, read, readAll, dismiss, clear } = useNotifications();

  return (
    <AppShell
      activeKey="inbox"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Notifications' }]}
      title="Notifications"
      actions={
        <>
          <Button
            label="Mark all as read"
            variant="secondary"
            size="compact"
            iconLeft="done_all"
            disabled={unread.length === 0}
            onClick={readAll}
          />
          <Button
            label="Clear all"
            variant="tertiary"
            size="compact"
            tone="destructive"
            disabled={items.length === 0}
            onClick={clear}
          />
        </>
      }
    >
      <NotificationList items={items} unread={unread} onRead={read} onDismiss={dismiss} />
    </AppShell>
  );
}
