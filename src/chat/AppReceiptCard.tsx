'use client';

/**
 * What the assistant did on the person's screen that changed no record, as the
 * chat draws it: a page it opened (one row: where to, with the way back at its end),
 * a control it set (the same row: what it reads now, with Undo at its end; several set together are that row for each, stacked), or a change it
 * took back when asked in words (what went back). One card for
 * both, in ActionCard's record shape, so every app on rift-ds/app gets it with
 * nothing to register. Each button is the person speaking: it sends a message,
 * and the reply to it is the next receipt.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ActionCard } from '../components/ActionCard/ActionCard';
import { Button } from '../components/Button/Button';
import type { AppReceipt } from '../app/tools';
import { PageOpenedCard } from './PageOpenedCard';
import { ScreenReceipt } from './ScreenReceipt';
import { useSay } from './useSay';
import { DEFAULT_APP_CHANGE_COPY, OPEN_PAGE_ACTION, SET_CONTROL_ACTION, type AppChangeCardCopy } from './changeCard';
import { arrivedAt } from './arrived';
import { useChatWidget } from './context';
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

  if (receipt.kind === 'page') return <PageRow receipt={receipt} words={words} say={say} copy={copy} />;

  if (receipt.kind === 'controls') return <Several receipt={receipt} words={words} say={say} />;
  if (receipt.kind === 'undone') return <Undone receipt={receipt} title={words.undoneTitle(receipt.title)} label={words.undone} />;

  return <ControlRow item={receipt} did={did} words={words} say={say} />;
}

/* A page opened, on the screen receipt's row. Return goes back at once, then says so with where it went, so the reply opens with the receipt of it and never opens the page twice. */
function PageRow({ receipt, words, say, copy }: { receipt: Extract<AppReceipt, { kind: 'page' }>; words: AppChangeCardCopy; say: Say; copy?: Partial<AppChangeCardCopy> }) {
  const { title, path, from } = receipt;
  const { act } = useChatWidget();
  const busy = useRef(false);
  const back = async () => {
    if (!from || busy.current) return;
    busy.current = true;
    try {
      const here = `${window.location.pathname}${window.location.search}`;
      const id = act({ name: OPEN_PAGE_ACTION, input: { path: from.path } });
      await arrivedAt(from.path);
      say(words.sayBack(from.title), { id, open: from.path, from: here });
    } finally {
      busy.current = false;
    }
  };
  return <PageOpenedCard title={title} path={path} copy={copy} back={from ? <Button variant="tertiary" tone="neutral" size="compact" iconLeft="arrow_back" label={words.back(from.title)} onClick={() => void back()} /> : undefined} />;
}

type Say = ReturnType<typeof useSay>;

/* One control set, on the screen receipt's row: what it reads now, in the control's own words where the page said them, a theme's own colour beside its name, and Undo at the row's end. Undo sets it back at once through the control's own registration, then says so, and the reply opens with the receipt of that; where the page would not take it, the words alone go, and the assistant sets it. One the page would not take says why, on a card. */
function ControlRow({ item, did, words, say }: { item: { control: string; label: string; before: string; value: string }; did: ReturnType<typeof controlReceipts.get>; words: AppChangeCardCopy; say: Say }) {
  const { label } = item;
  const { act } = useChatWidget();
  const [undone, setUndone] = useState(false);
  if (did && !did.ok) return <ActionCard title={words.controlNotSet(label)} detail={did.problem} icon="tune" status="blocked" blockedLabel={words.answered.refuse} />;
  const before = (did?.ok ? did.beforeLabel : item.before) || words.empty;
  const after = (did?.ok ? did.afterLabel : item.value) || words.empty;
  const back = did?.ok ? did.before : item.before;
  const moved = back !== item.value;
  const line = words.controlSetTo(label, after);
  const undo =
    moved && !undone && back.length <= SAYABLE && !(did?.ok && did.confirm)
      ? () => {
          const text = back ? words.sayUndoControl(label, before) : words.sayClearControl(label);
          const id = act({ name: SET_CONTROL_ACTION, input: { control: item.control, value: back } });
          const set = controlReceipts.get(id);
          setUndone(true);
          say(text, set?.ok ? { id, control: item.control, value: back, before: item.value } : undefined);
        }
      : undefined;
  return <ScreenReceipt label={line} line={line} swatch={did?.ok ? did.afterSwatch : undefined} action={undo ? <Button variant="tertiary" tone="neutral" size="compact" iconLeft="undo" label={words.undo} onClick={undo} /> : undefined} />;
}

/* A change the assistant took back in words: what went back, and the page told to read its records again, since no press of its own made it. */
function Undone({ receipt, title, label }: { receipt: Extract<AppReceipt, { kind: 'undone' }> & { id: string }; title: string; label: string }) {
  const connection = useAppConnection();
  useEffect(() => {
    void connection.refresh();
  }, [connection, receipt.id]);
  return <ActionCard title={title} icon="undo" status="confirmed" confirmedLabel={label} facts={receipt.facts.length ? receipt.facts : undefined} />;
}

/* Several controls set together: the same row for each, stacked, each with its own Undo. */
function Several({ receipt, words, say }: { receipt: Extract<AppReceipt, { kind: 'controls' }> & { id: string }; words: AppChangeCardCopy; say: Say }) {
  const read = useCallback(() => receipt.items.map((_, index) => controlReceipts.get(`${receipt.id}:${index}`)), [receipt]);
  const key = useCallback(() => read().map((did) => (did ? (did.ok ? 'y' : 'n') : '-')).join(''), [read]);
  useSyncExternalStore(controlReceipts.subscribe, key, () => '');
  const did = read();
  return (
    <div className="ds-chat-card-stack" role="group" aria-label={words.controlsSet(receipt.items.length)}>
      {receipt.items.map((item, index) => (
        <ControlRow key={`${index}-${item.control}`} item={item} did={did[index]} words={words} say={say} />
      ))}
    </div>
  );
}
