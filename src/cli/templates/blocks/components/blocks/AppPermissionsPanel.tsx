'use client';

/**
 * One agent's permissions: every action of every feature with its setting, read
 * from your app (rift-ds/app). It is the opened view of the Permissions page
 * (AppPermissions.tsx), and stands by itself anywhere one agent's settings are
 * wanted, such as a panel beside the chat. This file is yours.
 */

import { Banner } from 'rift-ds/components/Banner/Banner';
import { Skeleton } from 'rift-ds/components/Skeleton/Skeleton';
import { useApp } from 'rift-ds/app/client';
import { PermissionsTable } from './PermissionsTable';

/** Your own agent's, unless a connected one is named by its id. Nothing for one that is not connected: it has none. */
export function AppPermissionsPanel({ actor = 'assistant', size }: { actor?: string; size?: 'default' | 'compact' }) {
  const { state, error, setPermission, resetPermissions } = useApp();
  if (error) return <Banner variant="error" title={error} />;
  if (!state) return <Skeleton variant="rectangular" height="280px" />;
  const rows = state.permissions[actor];
  if (!rows) return null;
  return (
    <PermissionsTable
      size={size}
      subject={state.agents.find((agent) => agent.id === actor)?.name ?? state.assistant}
      rows={rows}
      onPermissionChange={(ids, permission) => void setPermission(ids, permission, actor)}
      onReset={() => void resetPermissions(actor)}
    />
  );
}
