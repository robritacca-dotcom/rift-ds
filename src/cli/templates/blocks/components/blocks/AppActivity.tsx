'use client';

/**
 * The Activity page's content, read from your app (rift-ds/app): every change
 * and every undo, whoever made it, with nothing to write here. It starts empty
 * and fills as the app is used. This file is yours.
 */

import { Banner } from 'rift-ds/components/Banner/Banner';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Stack } from 'rift-ds/components/Stack/Stack';
import type { ActionLogEntry } from 'rift-ds/chat/actions';
import { useApp } from 'rift-ds/app/client';
import { ActivityLog, type ActivityLogProps } from './ActivityLog';
import { AgentMark } from './AgentMark';

/** The log, without a page's title. Any prop of the ActivityLog can be given; `include` picks the changes it lists, such as the agents' alone. */
export function AppActivityPanel({ include, ...props }: Partial<ActivityLogProps> & { include?: (entry: ActionLogEntry) => boolean }) {
  const { state, error } = useApp();
  if (error) return <Banner variant="error" title={error} />;
  if (!state) return <ActivityLog entries={[]} today={new Date().toISOString().slice(0, 10)} loading {...props} />;
  const { features, assistant } = state;
  const log = include ? state.log.filter(include) : state.log;
  return (
    <ActivityLog
      entries={log.map((entry) => ({ ...entry, categories: [entry.category] }))}
      today={new Date().toISOString().slice(0, 10)}
      people={[...new Set(log.map((entry) => entry.person))]}
      categories={features.map((feature) => feature.label)}
      assistantName={assistant}
      markOf={(entry) => (entry.source === 'agent' ? <AgentMark name={entry.client ?? 'Agent'} /> : undefined)}
      {...props}
    />
  );
}

export function AppActivity() {
  return (
    <Stack gap="500">
      <PageHeader title="Activity" description="Every change, newest first: what it was, who made it and through what." />
      <AppActivityPanel />
    </Stack>
  );
}
