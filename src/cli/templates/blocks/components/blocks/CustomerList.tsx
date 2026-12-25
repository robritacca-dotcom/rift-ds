'use client';

/**
 * A list of records: a row of figures, then a table that searches, filters,
 * sorts and groups, each row opening its record in a panel beside the page.
 * It holds no data. Give it your rows and figures, and hear a change in
 * `onEdit` and a removal in `onRemove`; its page (app/list/page.tsx) shows it
 * with sample customers in the app shell.
 *
 * The record opens in a Drawer with `layout="docked"`: inside the app shell
 * the page moves over to make room for it, and on a phone it covers the screen. To list
 * something else, change `Customer` and COLUMNS. This file is yours.
 */

import { useState } from 'react';
import { useLocale } from 'rift-ds/behaviors/LocaleProvider';
import { DataTable, type DataTableColumn, type DataTableRow } from 'rift-ds/components/DataTable/DataTable';
import { DescriptionList } from 'rift-ds/components/DescriptionList/DescriptionList';
import { Drawer } from 'rift-ds/components/Drawer/Drawer';
import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';
import { Panel } from 'rift-ds/components/Panel/Panel';
import { Stat, type StatProps } from 'rift-ds/components/Stat/Stat';
import { TableToolbar } from 'rift-ds/components/TableToolbar/TableToolbar';
import { formatMoney } from 'rift-ds/format';
import styles from './CustomerList.module.css';

export interface Customer {
  id: string;
  name: string;
  /** Who looks after them. */
  owner: string;
  plan: 'starter' | 'team' | 'business';
  status: 'trial' | 'active' | 'past-due' | 'paused';
  /** What they pay a month, as a decimal string. */
  monthly: string;
  /** When they renew, as YYYY-MM-DD. */
  renews: string;
  email: string;
}

/** The parts of a customer a reader can change. */
export type CustomerChange = Partial<Pick<Customer, 'plan' | 'status'>>;

export interface CustomerFigure {
  id: string;
  label: string;
  value: string;
  delta?: string;
  trend?: StatProps['trend'];
  /** Whether the change is good news, where the arrow alone would say otherwise. */
  sentiment?: StatProps['sentiment'];
}

export interface CustomerListProps {
  customers: Customer[];
  figures: CustomerFigure[];
  /** The currency the money is written in, such as `USD`. */
  currency: string;
  /** Called with the customer and what changed. */
  onEdit: (id: string, change: CustomerChange) => void;
  /** Called when a customer is removed. */
  onRemove: (id: string) => void;
}

const PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'team', label: 'Team' },
  { value: 'business', label: 'Business' },
];

const STATUSES = [
  { value: 'trial', label: 'Trial', status: 'info' as const },
  { value: 'active', label: 'Active', status: 'positive' as const },
  { value: 'past-due', label: 'Past due', status: 'error' as const },
  { value: 'paused', label: 'Paused', status: 'neutral' as const },
];

const columnsFor = (currency: string): DataTableColumn[] => [
  { key: 'name', header: 'Customer', rowHeader: true, sortable: true },
  { key: 'owner', header: 'Owner', type: 'person', sortable: true, groupable: true },
  { key: 'plan', header: 'Plan', sortable: true, groupable: true, options: PLANS },
  { key: 'status', header: 'Status', type: 'status', sortable: true, groupable: true, options: STATUSES },
  { key: 'monthly', header: 'Monthly', type: 'currency', format: { currency }, sortable: true },
  { key: 'renews', header: 'Renews', type: 'date', sortable: true },
];

const rowOf = ({ id, name, owner, plan, status, monthly, renews }: Customer): DataTableRow => ({
  id,
  values: { name, owner, plan, status, monthly: Number(monthly), renews },
});

export function CustomerList({ customers, figures, currency, onEdit, onRemove }: CustomerListProps) {
  const locale = useLocale();
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const [openId, setOpenId] = useState<string | null>(null);
  // The panel keeps the last customer while it slides away.
  const [lastId, setLastId] = useState<string | null>(null);
  const open = (id: string) => {
    setOpenId(id);
    setLastId(id);
  };
  const shown = customers.find((customer) => customer.id === lastId);
  const nameOf = (id: string) => customers.find((customer) => customer.id === id)?.name ?? '';

  return (
    <>
      <div className={styles.figures}>
        {figures.map(({ id, ...figure }) => (
          <Panel key={id} bordered>
            <Stat {...figure} deltaPlacement="inline" />
          </Panel>
        ))}
      </div>

      <DataTable
        columns={columnsFor(currency)}
        rows={customers.map(rowOf)}
        caption="Customers"
        defaultSort={{ key: 'name', direction: 'asc' }}
        phoneLayout="stack"
        toolbar={<TableToolbar labels={{ search: 'Search customers' }} />}
        onRowClick={(row) => open(row.id)}
        rowActions={(row) => [
          { id: 'open', label: `Open ${nameOf(row.id)}`, icon: 'chevron_right', onSelect: () => open(row.id) },
          { id: 'remove', label: `Remove ${nameOf(row.id)}`, icon: 'delete', destructive: true, onSelect: () => onRemove(row.id) },
        ]}
      />

      <Drawer
        open={openId !== null && shown !== undefined}
        onOpenChange={(next) => !next && setOpenId(null)}
        layout="docked"
        title={shown?.name ?? 'Customer'}
        description={shown?.email}
      >
        {shown && (
          <div className={styles.record}>
            <Dropdown
              label="Status"
              options={STATUSES.map(({ value, label }) => ({ value, label }))}
              value={shown.status}
              onValueChange={(status) => onEdit(shown.id, { status: status as Customer['status'] })}
            />
            <Dropdown
              label="Plan"
              options={PLANS}
              value={shown.plan}
              onValueChange={(plan) => onEdit(shown.id, { plan: plan as Customer['plan'] })}
            />
            <DescriptionList
              dividers
              size="compact"
              layout="inline"
              items={[
                { id: 'owner', term: 'Owner', details: shown.owner },
                { id: 'monthly', term: 'Monthly', details: formatMoney(shown.monthly, { currency, locale }) },
                { id: 'renews', term: 'Renews', details: day.format(new Date(`${shown.renews}T00:00:00Z`)) },
              ]}
            />
          </div>
        )}
      </Drawer>
    </>
  );
}
