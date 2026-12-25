'use client';

/**
 * The Activity page's content, read from your app (rift-ds/app): every change
 * and every undo, whoever made it, with nothing to write here. It starts empty
 * and fills as the app is used. This file is yours.
 */

import { useRef, useState, useSyncExternalStore } from 'react';
import { Banner } from 'rift-ds/components/Banner/Banner';
import { Button } from 'rift-ds/components/Button/Button';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { Text } from 'rift-ds/components/Text/Text';
import type { ActionLogEntry } from 'rift-ds/chat/actions';
import { useApp } from 'rift-ds/app/client';
import { ActivityLog, type ActivityLogEntry, type ActivityLogProps } from './ActivityLog';
import { AgentMark } from './AgentMark';

/* Today in UTC, as the log's times are read. A page is prerendered with no clock, so it starts on a fixed day, under the loading state, and the browser's day takes over. */
const readDay = () => new Date().toISOString().slice(0, 10);
const readNoClock = () => '2026-01-01';
const subscribeNothing = () => () => {};

/** The way back for one change, in its line's panel. It runs the app's own undo, and says why when the change can no longer be taken back. */
function UndoChange({ entry, size }: { entry: string; size: 'default' | 'compact' }) {
  const { undo } = useApp();
  const own = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const press = async () => {
    if (busy) return;
    /* Undone, the button goes, so the panel it was in takes the focus it would drop. */
    const panel = own.current?.closest<HTMLElement>('[tabindex="-1"]');
    setBusy(true);
    setProblem(null);
    try {
      await undo(entry);
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) panel?.focus();
      });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Stack ref={own} gap="200" align="end">
      <div role="status">{problem ? <Text tier="paragraph-sm">{problem}</Text> : null}</div>
      <Button size={size} variant="secondary" tone="neutral" iconLeft="undo" label="Undo" aria-busy={busy} onClick={() => void press()} />
    </Stack>
  );
}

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
      actionsOf={(entry, where) => (where === 'panel' && log.some((line) => line.id === entry.id && line.undoable) ? <UndoChange key={entry.id} entry={entry.id} size={props.size ?? 'compact'} /> : null)}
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
