'use client';

/**
 * Permissions, as two views of one page, read from your app (rift-ds/app) with
 * nothing to list here:
 *
 *   the agents   a row for each: your own, which is always there, then every one
 *                connected since, with how it connects and whether it still is
 *   an agent     its row opened: every action of every feature with its setting,
 *                and, for a connected one, Disconnect
 *
 * The open agent is in the address (inPage.tsx) and at the end of the page's
 * breadcrumb, so Back and the trail both return to the list. An
 * answer pressed on a card in the chat lands here, and is taken back here. These
 * are the person's own controls: no agent can reach them. This file is yours.
 */

import type { ReactNode } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import type { DataTableProps } from 'rift-ds/components/DataTable/DataTable';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { useApp, type AppAgent } from 'rift-ds/app/client';
import { AgentsTable, type AgentRow } from './AgentsTable';
import { AppPermissionsPanel } from './AppPermissionsPanel';
import { ConnectAgent } from './ConnectAgent';
import { openView, useView } from './inPage';

/** Your own agent's place in the state, beside the connected ones' ids. */
const HOST = 'assistant';

export interface PermissionsPageOptions {
  /** Any prop of the list's DataTable. */
  table?: Partial<DataTableProps<AgentRow>>;
  /** Your own agent's mark, in place of the AI icon. */
  mark?: ReactNode;
  /** The path of your app's MCP route, when it is mounted somewhere other than /api/mcp: the command the Connect an agent dialog gives names it. */
  mcpPath?: string;
  /** Connects an agent your own way, in place of a key for your app's MCP route. Given the agent to reconnect, or none for a new one. */
  connect?: (agent?: AppAgent) => ReactNode;
  size?: 'default' | 'compact';
}

/** The page: its title, its one action, and its content, for whichever header your app draws. */
export function usePermissionsPage({ table, mark, mcpPath, connect = (agent) => <ConnectAgent key={agent?.id} agent={agent} onConnected={agent ? undefined : openView} mcpPath={mcpPath} />, size = 'compact' }: PermissionsPageOptions = {}): { title: string; /** The open agent's name, for the end of the page's breadcrumb. */ crumb: string | null; description: string; actions: ReactNode; content: ReactNode } {
  const { state, disconnectAgent, removeAgent } = useApp();
  const asked = useView();
  const agent = state?.agents.find((row) => row.id === asked);
  /* An agent that is gone, or never was, is the list. */
  if (!state || (!agent && asked !== HOST))
    return { title: 'Permissions', crumb: null, description: 'What each agent may do for you, and which changes wait for you to allow them.', actions: connect(), content: <AgentsTable mark={mark} size={size} {...table} /> };
  const name = agent?.name ?? state.assistant;
  const off = agent?.status === 'disconnected';
  return {
    title: name,
    crumb: name,
    description: off ? 'Disconnected. It can do nothing here until you connect it again.' : 'What it may do for you. Every change it makes is shown to you, with Undo where it can be undone.',
    actions: agent ? (
      <>
        {off ? (
          <Button
            size={size}
            variant="secondary"
            tone="destructive"
            iconLeft="delete"
            label="Remove"
            onClick={() => {
              openView(null);
              void removeAgent(agent.id);
            }}
          />
        ) : (
          <Button size={size} variant="secondary" tone="destructive" iconLeft="link_off" label="Disconnect" onClick={() => void disconnectAgent(agent.id)} />
        )}
        {connect(agent)}
      </>
    ) : null,
    content: off ? (
      <EmptyState icon="link_off" title="No access" description="Reconnecting gives it a new key and puts its permissions back to where they start. What it did before stays in Activity." />
    ) : (
      <AppPermissionsPanel actor={agent?.id ?? HOST} size={size} />
    ),
  };
}
