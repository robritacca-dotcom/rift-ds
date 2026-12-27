'use client';

/**
 * What the assistant did on the person's screen that changed no record, as the
 * chat draws it: a page it opened (where from and where to, with the way back),
 * a control it set (what it read before and now, with Undo), or a change it
 * took back when asked in words (what went back). One card for
 * both, in ActionCard's record shape, so every app on rift-ds/app gets it with
 * nothing to register. Each button is the person speaking: it sends a message,
 * and the reply to it is the next receipt.
 */

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { ActionCard } from '../components/ActionCard/ActionCard';
import { Button } from '../components/Button/Button';
import type { AppReceipt } from '../app/tools';
import { useSay } from './useSay';
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';
import { controlReceipts } from './controlReceipts';
import { useAppConnection } from '../app/AppProvider';

/* A value short enough to say back in a message. */
const SAYABLE = 60;

export interface AppReceiptCardProps {
  /** What was done, as the server sent it, with the id its page action shares. */
  receipt: AppReceipt & { id: string };
  /** Replacement words, over the English ones. */
  copy?: Partial<AppChangeCardCopy>;
}

export function AppReceiptCard({ receipt, copy }: AppReceiptCardProps) {
  const words = { ...DEFAULT_APP_CHANGE_COPY, ...copy };
  const say = useSay();
  const read = useCallback(() => controlReceipts.get(receipt.id), [receipt.id]);
  const none = useCallback(() => undefined, []);
  const did = useSyncExternalStore(controlReceipts.subscribe, read, none);

  if (receipt.kind === 'page') {
    const { title, from } = receipt;
    return (
      <ActionCard
        title={words.opened(title)}
        icon="open_in_new"
        status="confirmed"
        confirmedLabel={words.made}
        facts={from ? [{ label: words.page, value: `${from.title} → ${title}` }] : undefined}
        actions={from ? <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_back" label={words.back(from.title)} onClick={() => say(words.sayBack(from.title))} /> : undefined}
      />
    );
  }

  if (receipt.kind === 'controls') return <Several receipt={receipt} words={words} say={say} />;
  if (receipt.kind === 'undone') return <Undone receipt={receipt} title={words.undoneTitle(receipt.title)} label={words.undone} />;

  const { label } = receipt;
  if (did && !did.ok) return <ActionCard title={words.controlNotSet(label)} detail={did.problem} icon="tune" status="blocked" blockedLabel={words.answered.refuse} />;
  /* In the control's own words where the page said them, and as it holds them otherwise. */
  const before = (did?.ok ? did.beforeLabel : receipt.before) || words.empty;
  const after = (did?.ok ? did.afterLabel : receipt.value) || words.empty;
  const back = did?.ok ? did.before : receipt.before;
  const moved = back !== receipt.value;
  return (
    <ActionCard
      title={words.controlSet(label)}
      icon="tune"
      status="confirmed"
      confirmedLabel={words.made}
      undoLabel={words.undo}
      facts={[{ label, value: moved ? `${before} → ${after}` : after }]}
      onUndo={moved && back.length <= SAYABLE && !(did?.ok && did.confirm) ? () => say(back ? words.sayUndoControl(label, before) : words.sayClearControl(label)) : undefined}
    />
  );
}

/* A change the assistant took back in words: what went back, and the page told to read its records again, since no press of its own made it. */
function Undone({ receipt, title, label }: { receipt: Extract<AppReceipt, { kind: 'undone' }> & { id: string }; title: string; label: string }) {
  const connection = useAppConnection();
  useEffect(() => {
    void connection.refresh();
  }, [connection, receipt.id]);
  return <ActionCard title={title} icon="undo" status="confirmed" confirmedLabel={label} facts={receipt.facts.length ? receipt.facts : undefined} />;
}

/* Several controls set together: each with what it read before and now, in the control's own words where the page said them, and one Undo for the lot. */
function Several({ receipt, words, say }: { receipt: Extract<AppReceipt, { kind: 'controls' }> & { id: string }; words: AppChangeCardCopy; say: (text: string) => void }) {
  const read = useCallback(() => receipt.items.map((_, index) => controlReceipts.get(`${receipt.id}:${index}`)), [receipt]);
  const key = useCallback(() => read().map((did) => (did ? (did.ok ? 'y' : 'n') : '-')).join(''), [read]);
  useSyncExternalStore(controlReceipts.subscribe, key, () => '');
  const did = read();
  const refused = did.find((each) => each && !each.ok);
  const facts = receipt.items.map((item, index) => {
    const each = did[index];
    const before = (each?.ok ? each.beforeLabel : item.before) || words.empty;
    const after = (each?.ok ? each.afterLabel : item.value) || words.empty;
    return { label: item.label, value: item.before !== item.value ? `${before} → ${after}` : after };
  });
  const back = receipt.items.filter((item) => item.before !== item.value);
  const sayable = back.length > 0 && back.every((item) => item.before.length <= SAYABLE);
  return (
    <ActionCard
      title={words.controlsSet(receipt.items.length)}
      detail={refused && !refused.ok ? refused.problem : undefined}
      icon="tune"
      status="confirmed"
      confirmedLabel={words.made}
      undoLabel={words.undo}
      facts={facts}
      onUndo={sayable && !refused ? () => say(back.map((item) => (item.before ? words.sayUndoControl(item.label, item.before) : words.sayClearControl(item.label))).join(words.sayJoin)) : undefined}
    />
  );
}
