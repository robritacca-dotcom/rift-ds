'use client';

/**
 * The notifications block's inbox: the page header's actions, the filters
 * and the list share one record of what is read and what is left with the
 * bell in the shell's toolbar (`useNotifications` in components/blocks/notifications.ts), so a
 * count reads the same in both. Swap that record for your notifications and
 * your server's read state, and the `onSelect` of each row for where it
 * should take the reader.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { NotificationItem } from 'rift-ds/components/NotificationCenter/NotificationCenter';
import { Tabs } from 'rift-ds/components/Tabs/Tabs';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { useNotifications } from '../../components/blocks/notifications';
import styles from './page.module.css';

const GROUPS = ['Today', 'This week', 'Earlier'] as const;

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All categories' },
  { value: 'payments', label: 'Payments' },
  { value: 'cards', label: 'Cards' },
  { value: 'team', label: 'Team' },
  { value: 'approvals', label: 'Approvals' },
];

export function Inbox() {
  const { items, unread, read, readAll, dismiss, clear } = useNotifications();
  const [show, setShow] = useState('all');
  const [category, setCategory] = useState('all');

  const shown = items.filter(
    (item) =>
      (show === 'all' || unread.includes(item.id)) && (category === 'all' || item.category === category),
  );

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
      <div className={styles.column}>
        <div className={styles.filters}>
          <Tabs
            aria-label="Show"
            tabs={[
              { value: 'all', label: 'All', panelId: 'notifications-list' },
              { value: 'unread', label: 'Unread', count: unread.length, panelId: 'notifications-list' },
            ]}
            value={show}
            onValueChange={setShow}
          />
          <Dropdown
            className={styles.category}
            aria-label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onValueChange={setCategory}
          />
        </div>

        <div id="notifications-list" role="tabpanel" aria-label={show === 'all' ? 'All' : 'Unread'} className={styles.groups}>
        {shown.length === 0 ? (
          <EmptyState
            icon="notifications"
            title={items.length === 0 ? 'No notifications' : 'You’re all caught up'}
            description={
              items.length === 0
                ? 'New notifications will collect here as they arrive.'
                : 'Nothing here matches these filters.'
            }
          />
        ) : (
          GROUPS.map((group) => {
            const rows = shown.filter((item) => item.group === group);
            if (rows.length === 0) return null;
            return (
              <section key={group} className={styles.group} aria-labelledby={`group-${group}`}>
                <h2 id={`group-${group}`} className={styles.groupLabel}>
                  {group}
                </h2>
                <div className={styles.list}>
                  {rows.map((item) => (
                    <NotificationItem
                      key={item.id}
                      media={item.icon}
                      title={item.title}
                      time={item.time}
                      unread={unread.includes(item.id)}
                      onSelect={() => read(item.id)}
                      onDismiss={() => dismiss(item.id)}
                    >
                      {item.text}
                    </NotificationItem>
                  ))}
                </div>
              </section>
            );
          })
        )}
        </div>
      </div>
    </AppShell>
  );
}
