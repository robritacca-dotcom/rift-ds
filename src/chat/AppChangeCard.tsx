'use client';

/**
 * A change in the app (rift-ds/app), as the chat draws it. The card is one of
 * three, fixed by how the change stood when it was sent:
 *
 *   permission    "Let the assistant use Edit product?" About the function, asked
 *                 until the person says always.
 *   confirmation  what moves, from → to. About this one change, so it is always
 *                 shown, whatever is allowed.
 *   the record    what was done, with Undo. Its line is in Activity.
 *
 * Every press goes to the app's server and is said in the chat as the person's
 * own message, and the reply to it opens with the next card. ChatProvider draws
 * these by itself: an app has nothing to register.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ActionCard } from '../components/ActionCard/ActionCard';
import { InterruptCard, type InterruptCardOption } from '../components/InterruptCard/InterruptCard';
import { useApp } from '../app/AppProvider';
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

  const role = sent.status === 'confirmed' ? 'record' : sent.step.step === 'ask' ? 'permission' : 'confirmation';
  const waiting = role === 'permission' ? !change.answer : role === 'confirmation' && change.status === 'open' && !problem;
  useTurnAwaiting(waiting, `${role}:${sent.id}`);

  const press = async (work: () => Promise<unknown>, then: () => void) => {
    if (busy) return;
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

  if (role === 'permission') {
    const by = sent.step.step === 'ask' && sent.step.because === 'blocked' ? sent.step.by : null;
    const other = by !== null && by !== sent.action ? (app.state?.permissions.assistant.find((row) => row.id === by)?.label ?? by) : null;
    const once: InterruptCardOption = { value: 'once', label: words.once, answeredLabel: words.answered.once, answeredVariant: 'warning', answeredIcon: 'check' };
    const always: InterruptCardOption = { value: 'always', label: words.always, answeredLabel: words.answered.always, answeredVariant: 'positive', answeredIcon: 'done_all' };
    const options: InterruptCardOption[] = by
      ? [
          { value: 'no', label: words.keepBlocked, variant: 'primary', answeredLabel: words.answered.keepBlocked, answeredVariant: 'error', answeredIcon: 'block' },
          once,
          /* Allowing it always would not lift the other action's block, so it is not offered. */
          ...(other ? [] : [always]),
        ]
      : [{ ...once, variant: 'primary' }, always, { value: 'no', label: words.refuse, answeredLabel: words.answered.refuse, answeredVariant: 'neutral', answeredIcon: 'close' }];
    return (
      <InterruptCard
        title={by ? words.blockedTitle(sent.label) : words.askTitle(app.state?.assistant ?? 'the assistant', sent.label)}
        description={problem ?? (other ? words.blockedByDetail(other) : by ? words.blockedDetail : words.askDetail)}
        icon="lock_open"
        options={options}
        value={change.answer}
        onValueChange={(value) => {
          const answer = value as 'once' | 'always' | 'no';
          void press(
            () => app.answer(sent.id, answer),
            () => say((answer === 'no' ? words.say.refuse : words.say[answer])(sent.label))
          );
        }}
      />
    );
  }

  const status = change.status === 'confirmed' || change.status === 'undone' || change.status === 'dismissed' ? change.status : 'proposed';
  const entry = change.entry;
  const skipped = Object.entries(change.skipped).map(([reason, count]) => `${count} ${reason}`);
  const detail = [change.effect, change.irreversible ? words.irreversible(change.irreversible) : null, skipped.length ? `Left as they are: ${skipped.join(', ')}.` : null].filter(Boolean).join(' ');
  return (
    <ActionCard
      title={change.title}
      receipt={role === 'record' ? change.done : change.title}
      detail={problem ?? (status === 'proposed' ? detail || undefined : undefined)}
      facts={status === 'proposed' || status === 'confirmed' ? [...change.facts] : undefined}
      icon={change.icon}
      tone={change.destructive ? 'destructive' : 'default'}
      status={status}
      onConfirm={problem || change.status !== 'open' ? undefined : () => void press(() => app.confirm(sent.id), () => say(words.say.confirm(change.title)))}
      onDismiss={change.status !== 'open' ? undefined : () => void press(() => app.dismiss(sent.id), () => say(words.say.dismiss))}
      onUndo={role === 'record' && entry?.undoable ? () => void press(() => app.undo(entry.id), () => say(words.say.undo)) : undefined}
    />
  );
}
