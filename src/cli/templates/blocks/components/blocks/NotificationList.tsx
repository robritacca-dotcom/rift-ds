'use client';

/**
 * The notifications list: All and Unread tabs, a category filter and the rows
 * by day, each read on open and cleared on its own. It holds no data: give it
 * the notifications and which are unread, and record what `onRead` and
 * `onDismiss` say. Opening a row is `onRead`, so take the reader to what it
 * is about from there. This file is yours.
 */

import { useState } from 'react';
import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { NotificationItem } from 'rift-ds/components/NotificationCenter/NotificationCenter';
import { Tabs } from 'rift-ds/components/Tabs/Tabs';
import type { AppNotification } from './notifications';
import styles from './NotificationList.module.css';

const GROUPS = ['Today', 'This week', 'Earlier'] as const;

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All categories' },
  { value: 'payments', label: 'Payments' },
  { value: 'cards', label: 'Cards' },
  { value: 'team', label: 'Team' },
  { value: 'approvals', label: 'Approvals' },
];

export interface NotificationListProps {
  items: AppNotification[];
  /** The ids of the ones not read yet. */
  unread: string[];
  /** Called with the notification a reader opens. */
  onRead: (id: string) => void;
  /** Called with the notification a reader clears. */
  onDismiss: (id: string) => void;
}

export function NotificationList({ items, unread, onRead, onDismiss }: NotificationListProps) {
  const [show, setShow] = useState('all');
  const [category, setCategory] = useState('all');

  const shown = items.filter(
    (item) =>
      (show === 'all' || unread.includes(item.id)) && (category === 'all' || item.category === category),
  );

  return (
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
                    onSelect={() => onRead(item.id)}
                    onDismiss={() => onDismiss(item.id)}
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
  );
}
