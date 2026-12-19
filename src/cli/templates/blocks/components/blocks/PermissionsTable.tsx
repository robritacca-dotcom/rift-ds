'use client';

/**
 * What an assistant, or an agent, may do: one table, a row for each action, each
 * Blocked, Ask first or Always allow. The setting is about the function ("send
 * invoices"); every change it makes still gets its own card to confirm.
 *
 * It holds nothing. Give it a row per action and it reports each pick: keep the
 * settings as `ActionPermissions` and read a row's setting with `permissionOf`,
 * from rift-ds/chat/actions, which is also what the chat and your server read. This
 * file is yours.
 */

import type { ReactNode } from 'react';
import { Dropdown, type DropdownOption } from 'rift-ds/components/Dropdown/Dropdown';
import { Table } from 'rift-ds/components/Table/Table';
import type { ActionPermission } from 'rift-ds/chat/actions';
import styles from './PermissionsTable.module.css';

/** One action, as a person decides about it. */
export interface PermissionRow {
  id: string;
  label: string;
  /** The part of the app it changes. */
  category: string;
  /** Anything more a person needs to decide by: words, a Badge, your own element. No row with one, no column. */
  details?: ReactNode;
  permission: ActionPermission;
  /** Blocked with another action whose work it does, so there is nothing to pick until that one is unblocked. */
  locked?: boolean;
  /** Why there is no setting at all, for an action the person cannot use themselves. */
  unavailable?: string;
}

/* Each setting in its status colour, the same three the chat's permission card answers with. */
const CHOICES: (DropdownOption & { value: ActionPermission })[] = [
  { value: 'blocked', label: 'Blocked', icon: 'block', variant: 'error' },
  { value: 'ask', label: 'Ask first', icon: 'front_hand', variant: 'warning' },
  { value: 'always', label: 'Always allow', icon: 'done_all', variant: 'positive' },
];
const LOCKED = CHOICES.map((choice) => ({ ...choice, disabled: choice.value !== 'blocked' }));

export interface PermissionsTableProps {
  rows: readonly PermissionRow[];
  onPermissionChange: (id: string, permission: ActionPermission) => void;
  /** Whose permissions these are, read out with each setting: "Assistant". */
  subject: string;
  size?: 'default' | 'compact';
  /** A narrow space, such as a chat's side panel: the category and details sit under the name at any width. */
  narrow?: boolean;
  /** The heading over the rows' `details`, when any has some. */
  detailsLabel?: string;
}

export function PermissionsTable({ rows, onPermissionChange, subject, size = 'compact', narrow = false, detailsLabel = 'Details' }: PermissionsTableProps) {
  const detailed = rows.some((row) => row.details !== undefined);
  const name = { key: 'name', header: 'Action', rowHeader: true };
  const setting = { key: 'setting', header: 'Permission', width: narrow ? '10rem' : '12rem' };
  const table = (
    <Table
      className={narrow ? `${styles.table} ${styles.narrow}` : styles.table}
      size={size}
      frameless
      caption={`What ${subject} may do`}
      captionHidden
      columns={[name, { key: 'category', header: 'Category' }, ...(detailed ? [{ key: 'details', header: detailsLabel }] : []), setting]}
      rows={rows.map((row) => ({
        id: row.id,
        cells: {
          name: (
            <span className={styles.name}>
              {row.label}
              <span className={styles.under}>
                {row.category}
                {row.details}
              </span>
            </span>
          ),
          category: row.category,
          details: row.details,
          setting: row.unavailable ? (
            <span className={styles.words}>{row.unavailable}</span>
          ) : (
            <Dropdown
              size={size}
              aria-label={`${row.label}, for ${subject}`}
              value={row.permission}
              onValueChange={(next) => onPermissionChange(row.id, next as ActionPermission)}
              options={row.locked ? LOCKED : CHOICES}
            />
          ),
        },
      }))}
    />
  );
  return narrow ? <div className={styles.panel}>{table}</div> : table;
}
