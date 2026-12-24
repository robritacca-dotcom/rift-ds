'use client';

/**
 * What an assistant, or an agent, may do: one table, a row for each action, each
 * Blocked, Ask first or Always allow. On Ask first a card shows each change and
 * asks to be allowed; on Always allow it is made at once. Either way a card says
 * what changed, with Undo. Where each starts follows from the harm the action can
 * do (its `impact`). The bar over it searches, filters by category or setting, and
 * sets every ticked action at once. In a narrow space,
 * such as a chat's side panel, each action stacks into a card.
 *
 * It holds nothing. Give it a row per action and it reports each pick: keep the
 * settings as `ActionPermissions` and read a row's with `permissionOf`, from
 * rift-ds/chat/actions, which is also what the chat and your server read. This file
 * is yours.
 */

import { useSyncExternalStore, type ReactNode } from 'react';
import { DataTable, type DataTableColumn, type DataTableRow } from 'rift-ds/components/DataTable/DataTable';
import { Dropdown, type DropdownOption } from 'rift-ds/components/Dropdown/Dropdown';
import { TableToolbar, type TableToolbarSelection } from 'rift-ds/components/TableToolbar/TableToolbar';
import type { ActionPermission } from 'rift-ds/chat/actions';
import { BREAKPOINT_TABLET_PX, mediaAbove } from 'rift-ds/tokens/breakpoints';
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
  /** Whether it is away from where it starts, which is what makes Reset to default available. */
  changed?: boolean;
  /** Why there is no setting at all, for an action the person cannot use themselves. */
  unavailable?: string;
}

/* Each setting in its status colour, the same three the chat's permission card answers with. */
const CHOICES: (DropdownOption & { value: ActionPermission })[] = [
  { value: 'blocked', label: 'Blocked', description: 'Never uses it', icon: 'block', variant: 'error' },
  { value: 'ask', label: 'Ask first', description: 'Asks you each time', icon: 'front_hand', variant: 'warning' },
  { value: 'always', label: 'Always allow', description: 'Makes the change at once', icon: 'done_all', variant: 'positive' },
];
const LOCKED = CHOICES.map((choice) => ({ ...choice, disabled: choice.value !== 'blocked' }));

export interface PermissionsTableProps {
  rows: readonly PermissionRow[];
  /** A permission was picked: for one action, or for each one ticked. */
  onPermissionChange: (ids: string[], permission: ActionPermission) => void;
  /** Every setting was sent back to where it starts. Left out, the bar has no Reset to default. */
  onReset?: () => void;
  /** Whose permissions these are, read out with each setting: "Assistant". */
  subject: string;
  size?: 'default' | 'compact';
  /** Search, filters and the tick boxes that set several at once. Off, for a list of two or three. */
  toolbar?: boolean;
  /** The heading over the rows' `details`, when any has some. */
  detailsLabel?: string;
}

/* What the setting decides, in its header's info button. */
const PERMISSION_HELP = 'Does each change wait for you to allow it?';

/* A tick box hangs beside its row, and shows on hover, where the page's margin has room for it; on a phone or a tablet it is an ordinary first column. */
const ROOMY = mediaAbove(BREAKPOINT_TABLET_PX);
const hasRoom = () => window.matchMedia(ROOMY).matches;
const watchRoom = (change: () => void) => {
  const media = window.matchMedia(ROOMY);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
};

type Row = DataTableRow & { row: PermissionRow };

export function PermissionsTable({ rows, onPermissionChange, onReset, subject, size = 'compact', toolbar = true, detailsLabel = 'Details' }: PermissionsTableProps) {
  const roomy = useSyncExternalStore(watchRoom, hasRoom, () => true);
  const detailed = rows.some((row) => row.details !== undefined);
  /* A ticked row with nothing to pick is left as it is. */
  const permit = (permission: ActionPermission) => (selection: TableToolbarSelection) => {
    const ids = rows.filter((row) => selection.ids.includes(row.id) && !row.unavailable && !row.locked && row.permission !== permission).map((row) => row.id);
    if (ids.length) onPermissionChange(ids, permission);
  };

  const columns: DataTableColumn<Row>[] = [
    { key: 'name', header: 'Action', rowHeader: true, sortable: true, filterable: false },
    { key: 'category', header: 'Category', sortable: true, options: [...new Set(rows.map((row) => row.category))].map((value) => ({ value, label: value })), render: ({ row }) => row.category },
    ...(detailed ? [{ key: 'details', header: detailsLabel, filterable: false, render: ({ row }: Row) => row.details }] : []),
    {
      key: 'permission',
      header: 'Permission',
      help: PERMISSION_HELP,
      width: '12rem',
      options: CHOICES.map(({ value, label }) => ({ value, label })),
      render: ({ row }) =>
        row.unavailable ? (
          <span className={styles.words}>{row.unavailable}</span>
        ) : (
          <Dropdown
            size={size}
            aria-label={`${row.label}, for ${subject}`}
            value={row.permission}
            onValueChange={(next) => onPermissionChange([row.id], next as ActionPermission)}
            options={row.locked ? LOCKED : CHOICES}
          />
        ),
    },
  ];

  return (
    <DataTable<Row>
      frameless
      phoneLayout="stack"
      size={size}
      caption={`What ${subject} may do`}
      appControlsId="permissions"
      selectable={toolbar}
      outerControl={roomy}
      selectRowLabel={({ row }) => `Select ${row.label}`}
      columns={columns}
      rows={rows.map((row) => ({ id: row.id, row, values: { name: row.label, category: row.category, permission: row.permission } }))}
      toolbar={
        toolbar ? (
          <TableToolbar
            columnsPanel={false}
            densitySwitch={false}
            labels={{ search: 'Search actions' }}
            secondaryActions={onReset ? [{ id: 'reset', label: 'Reset to default', disabled: !rows.some((row) => row.changed), onSelect: onReset }] : []}
            bulkActions={CHOICES.map(({ value, label, icon }) => ({ id: value, label: value === 'blocked' ? 'Block' : label, icon, onSelect: permit(value) }))}
          />
        ) : undefined
      }
    />
  );
}
