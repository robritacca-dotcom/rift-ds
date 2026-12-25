'use client';

/**
 * The Activity page's content, read from your app (rift-ds/app): every change
 * and every undo, whoever made it, with nothing to write here. It starts empty
 * and fills as the app is used. This file is yours.
 */

import { useSyncExternalStore } from 'react';
import { Banner } from 'rift-ds/components/Banner/Banner';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Stack } from 'rift-ds/components/Stack/Stack';
import type { ActionLogEntry } from 'rift-ds/chat/actions';
import { useApp } from 'rift-ds/app/client';
import { ActivityLog, type ActivityLogEntry, type ActivityLogProps } from './ActivityLog';
import { AgentMark } from './AgentMark';

/* Today in UTC, as the log's times are read. A page is prerendered with no clock, so it starts on a fixed day, under the loading state, and the browser's day takes over. */
const readDay = () => new Date().toISOString().slice(0, 10);
const readNoClock = () => '2026-01-01';
const subscribeNothing = () => () => {};

/** The log, without a page's title. Any prop of the ActivityLog can be given; `include` picks the changes it lists, such as the agents' alone, and `more` adds lines the app's log has none for, such as a request still waiting or one that was not allowed. A line in both is drawn once, as `more` gives it. */
export function AppActivityPanel({ include, more = [], ...props }: Partial<ActivityLogProps> & { include?: (entry: ActionLogEntry) => boolean; more?: readonly ActivityLogEntry[] }) {
  const { state, error } = useApp();
  const today = useSyncExternalStore(subscribeNothing, readDay, readNoClock);
  if (error) return <Banner variant="error" title={error} />;
  if (!state) return <ActivityLog entries={[]} today={today} loading {...props} />;
  const { features, assistant } = state;
  const added = new Set(more.map((entry) => entry.id));
  const log = state.log.filter((entry) => !added.has(entry.id) && (include?.(entry) ?? true));
  return (
    <ActivityLog
      entries={[...more, ...log.map((entry) => ({ ...entry, categories: [entry.category] }))]}
      today={today}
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
