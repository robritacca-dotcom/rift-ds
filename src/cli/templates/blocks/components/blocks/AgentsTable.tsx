'use client';

/**
 * Every agent that may act for the person, your own first: how each connects,
 * whether it still is, when it was last used, and Manage, which opens it on the
 * Permissions page (AppPermissions.tsx). This file is yours.
 */

import type { ReactNode } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { DataTable, type DataTableProps } from 'rift-ds/components/DataTable/DataTable';
import { Icon } from 'rift-ds/components/Icon/Icon';
import { StatusDot } from 'rift-ds/components/StatusDot/StatusDot';
import { useApp } from 'rift-ds/app/client';
import { formatRelative } from 'rift-ds/format';
import { AgentMark } from './AgentMark';
import { openView } from './inPage';
import styles from './AgentsTable.module.css';

/** Your own agent's place in the state, beside the connected ones' ids. */
const HOST = 'assistant';

/** How an agent connects, in words. Add your own ways here. */
const KINDS: Readonly<Record<string, string>> = { assistant: '1st party', mcp: 'MCP', cli: 'CLI', api: 'API' };

const day = (at: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(at));

export type AgentRow = { id: string; values: { name: string; kind: string; status: string; used: string; since: string } };

/** Every agent, your own first. On a phone each row stacks into a card. Any prop of the table can be given, its columns too. */
export function AgentsTable({ mark = <Icon name="auto_awesome" size="500" />, size = 'compact', ...props }: Partial<DataTableProps<AgentRow>> & { /** Your own agent's mark. */ mark?: ReactNode; size?: 'default' | 'compact' }) {
  const { state, error, refresh } = useApp();
  /* Your own agent is last used when it last changed something. */
  const ownUse = state?.log.find((entry) => entry.source === 'assistant')?.at;
  const ago = (at?: string) => (at ? formatRelative(at) : 'Never');
  const rows: AgentRow[] = state
    ? [
        { id: HOST, values: { name: state.assistant, kind: KINDS[HOST], status: 'Connected', used: ago(ownUse), since: 'Always' } },
        ...state.agents.map(({ id, name, kind, status, lastUsed, at }) => ({
          id,
          values: { name, kind: KINDS[kind] ?? kind, status: status === 'connected' ? 'Connected' : 'Disconnected', used: ago(lastUsed), since: day(at) },
        })),
      ]
    : [];
  return (
    <DataTable<AgentRow>
      frameless
      phoneLayout="stack"
      caption="Agents"
      loading={!state && !error}
      error={error ?? undefined}
      onRetry={() => void refresh()}
      onRowClick={(row) => openView(row.id)}
      columns={[
        {
          key: 'name',
          header: 'Agent',
          rowHeader: true,
          render: ({ id, values }) => (
            <span className={styles.agent}>
              {id === HOST ? mark : <AgentMark name={values.name} />}
              {values.name}
            </span>
          ),
        },
        { key: 'kind', header: 'Type' },
        {
          key: 'status',
          header: 'Status',
          render: ({ values }) => (
            <span className={styles.agent}>
              <StatusDot size="sm" variant={values.status === 'Connected' ? 'positive' : 'neutral'} decorative />
              {values.status}
            </span>
          ),
        },
        { key: 'used', header: 'Last used' },
        { key: 'since', header: 'Connected' },
        {
          key: 'manage',
          header: 'Actions',
          align: 'end',
          render: ({ id, values }) => <Button size={size} variant="secondary" tone="neutral" label="Manage" aria-label={`Manage ${values.name}`} onClick={() => openView(id)} />,
        },
      ]}
      rows={rows}
      {...props}
    />
  );
}
