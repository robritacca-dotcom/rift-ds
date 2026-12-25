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
import { ActivityLog, type ActivityLogEntry, type ActivityLogProps } from './ActivityLog';
import { AgentMark } from './AgentMark';

/** The log, without a page's title. Any prop of the ActivityLog can be given; `include` picks the changes it lists, such as the agents' alone, and `more` adds lines the app's log has none for, such as a request still waiting or one that was not allowed. A line in both is drawn once, as `more` gives it. */
export function AppActivityPanel({ include, more = [], ...props }: Partial<ActivityLogProps> & { include?: (entry: ActionLogEntry) => boolean; more?: readonly ActivityLogEntry[] }) {
  const { state, error } = useApp();
  if (error) return <Banner variant="error" title={error} />;
  if (!state) return <ActivityLog entries={[]} today={new Date().toISOString().slice(0, 10)} loading {...props} />;
  const { features, assistant } = state;
  const added = new Set(more.map((entry) => entry.id));
  const log = state.log.filter((entry) => !added.has(entry.id) && (include?.(entry) ?? true));
  return (
    <ActivityLog
      entries={[...more, ...log.map((entry) => ({ ...entry, categories: [entry.category] }))]}
      today={new Date().toISOString().slice(0, 10)}
      people={[...new Set([...more, ...log].map((entry) => entry.person))]}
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
