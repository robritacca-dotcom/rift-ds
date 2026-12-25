'use client';

/**
 * A change in the app (rift-ds/app), as the chat draws it. The card is one of
 * three:
 *
 *   blocked       "Edit product is blocked", with the way to the Permissions page,
 *                 the one place a block is lifted. Once it is, the card shows the
 *                 change it stood in for.
 *   confirmation  "Allow “Edit product: Mug”?", with what moves, from → to: an
 *                 action on Ask first. Allow once makes it, Always allow makes it
 *                 and stops the asking, Don't allow leaves things as they are.
 *   the record    what was done, with Undo. Its line is in Activity. It always
 *                 comes, confirmed first or made at once.
 *
 * Every press goes to the app's server and is said in the chat as the person's
 * own message, and the reply to it opens with the next card. ChatProvider draws
 * these by itself: an app has nothing to register.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from '../components/Button/Button';
import { ActionCard } from '../components/ActionCard/ActionCard';
import { useApp, useAppConnection } from '../app/AppProvider';
import type { AppPreview } from '../app/server';
import { useTurnAwaiting } from './awaiting';
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';
import { useChatWidget } from './context';

/* A press made while the reply that carried the card still arrives waits for it to end, so no press goes unsaid.
   A press is said once the app has kept it, by when the reply may have ended, so it reads whether one is arriving
   from the ref and never from the render it was pressed in. */
function useSay(id: string) {
  const { send, streaming } = useChatWidget();
  const arriving = useRef(streaming);
  const queued = useRef<string | null>(null);
  useEffect(() => {
    arriving.current = streaming;
    if (streaming || queued.current === null) return;
    const text = queued.current;
    queued.current = null;
    send(text, { change: id });
  }, [streaming, send, id]);
  return (text: string) => {
    if (arriving.current || !send(text, { change: id })) queued.current = text;
  };
}

export interface AppChangeCardProps {
  /** The change, as it stood when the card was sent. */
  change: AppPreview;
  /** Replacement words, over the English ones. */
  copy?: Partial<AppChangeCardCopy>;
}

export function AppChangeCard({ change: sent, copy }: AppChangeCardProps) {
  const words = { ...DEFAULT_APP_CHANGE_COPY, ...copy };
  const app = useApp();
  const say = useSay(sent.id);
  const { subscribe, peek } = app;
  const latest = useCallback(() => peek(sent.id), [peek, sent.id]);
  const none = useCallback(() => undefined, []);
  const change = useSyncExternalStore(subscribe, latest, none) ?? sent;
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const permissions = app.state?.permissions.assistant;
  const permission = permissions?.find((row) => row.id === sent.action)?.permission;
  /* Read from the settings as they are now, so unblocked, the card becomes the change. */
  const blocked = sent.source === 'assistant' && change.status === 'open' && (permission ? permission === 'blocked' : sent.step.step === 'refuse');
  const role = sent.status === 'confirmed' ? 'record' : blocked ? 'blocked' : 'confirmation';
  const waiting = role === 'confirmation' && change.status === 'open' && !problem;
  useTurnAwaiting(waiting, `${role}:${sent.id}`);

  /* Made as it was proposed, with no press here: the page reads its records and its log again. */
  const connection = useAppConnection();
  const made = sent.entry?.id;
  useEffect(() => {
    if (made && !connection.getState()?.log.some((entry) => entry.id === made)) void connection.refresh();
  }, [connection, made]);

  /* A press takes its own button away, so once the app has answered the card itself holds the focus it would drop:
     a card just allowed offers no Undo, which comes with the reply's record, and one just undone is a single line.
     A reader who has moved on in the meantime is left where they are. */
  const root = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (busy || !pressed.current) return;
    pressed.current = false;
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
  }, [busy]);

  const press = async (work: () => Promise<unknown>, then: () => void) => {
    if (busy) return;
    pressed.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await work();
      then();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  if (role === 'blocked') {
    const by = sent.step.step === 'refuse' ? sent.step.by : sent.action;
    const other = by !== sent.action ? (permissions?.find((row) => row.id === by)?.label ?? by) : null;
    const path = app.state?.permissionsPath;
    return (
      <ActionCard
        ref={root}
        tabIndex={-1}
        title={words.blockedTitle(sent.label)}
        detail={other ? words.blockedByDetail(other) : words.blockedDetail}
        icon={change.icon}
        status="blocked"
        blockedLabel={words.blocked}
        actions={path ? <Button variant="secondary" tone="neutral" size="compact" label={words.openPermissions} href={path} onClick={() => say(words.openPermissions)} /> : undefined}
      />
    );
  }

  const status = change.status === 'confirmed' || change.status === 'undone' || change.status === 'dismissed' ? change.status : 'proposed';
  const entry = change.entry;
  const always = role === 'confirmation' && change.status === 'open' && !problem && sent.source === 'assistant' && permission === 'ask';
  const skipped = Object.entries(change.skipped).map(([reason, count]) => `${count} ${reason}`);
  const detail = [change.effect, change.irreversible ? words.irreversible(change.irreversible) : null, always ? words.askChangeDetail(sent.label) : null, skipped.length ? `Left as they are: ${skipped.join(', ')}.` : null].filter(Boolean).join(' ');
  return (
    <ActionCard
      ref={root}
      tabIndex={-1}
      title={status === 'proposed' && sent.source === 'assistant' ? words.askChange(change.title) : change.title}
      receipt={role === 'record' ? change.done : change.title}
      detail={problem ?? (status === 'proposed' ? detail || undefined : undefined)}
      facts={status === 'proposed' || status === 'confirmed' ? [...change.facts] : undefined}
      icon={change.icon}
      tone={change.destructive ? 'destructive' : 'default'}
      status={status}
      /* Made at once, nothing was asked. */
      confirmedLabel={sent.step.step === 'apply' ? words.made : entry?.permission === 'always' ? words.answered.always : words.answered.once}
      dismissedLabel={words.answered.refuse}
      confirmLabel={words.once}
      alwaysAllowLabel={words.always}
      dismissLabel={words.refuse}
      onAlwaysAllow={
        always
          ? () =>
              void press(
                async () => {
                  /* Kept first, so the change is logged as made under it. */
                  await app.setPermission(sent.action, 'always');
                  await app.confirm(sent.id);
                },
                () => say(words.say.always(sent.label))
              )
          : undefined
      }
      onConfirm={problem || change.status !== 'open' ? undefined : () => void press(() => app.confirm(sent.id), () => say(words.say.confirm(change.title)))}
      onDismiss={change.status !== 'open' ? undefined : () => void press(() => app.dismiss(sent.id), () => say(words.say.dismiss))}
      onUndo={role === 'record' && entry?.undoable ? () => void press(() => app.undo(entry.id), () => say(words.say.undo)) : undefined}
    />
  );
}
