'use client';

/**
 * What happens in the app while the person looks elsewhere on it: mount it once,
 * beside the chat. Every change lands with the same notice and the same Undo,
 * whoever made it, and an outside agent that wants to use something new asks
 * here, on the person's own page, since its chat is in another app.
 */

import { useRef } from 'react';
import { ActionReadout } from '../components/ActionReadout/ActionReadout';
import { Button } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { ToastProvider, useToast } from '../components/Toast/Toast';
import { useApp, useAppChange } from './AppProvider';

export interface AppLiveProps {
  /** Shows a notice, with Undo, for each change that lands. On unless the app shows its own. */
  notices?: boolean;
  /** What the notices' region is called, for a screen reader. */
  regionLabel?: string;
  /** The notice's way back. */
  undoLabel?: string;
  /** The answer that lets an agent use an action for this one change. */
  onceLabel?: string;
  /** The answer that lets it from now on. */
  alwaysLabel?: string;
  /** The answer that does not. */
  refuseLabel?: string;
  /** The question, given the agent's name and the action's. */
  askTitle?: (agent: string, action: string) => string;
  /** What each answer does, given the action's name. */
  askDescription?: (action: string) => string;
}

/** Notices for every change, and an outside agent's questions. */
export function AppLive({ notices = true, regionLabel = 'Changes', ...words }: AppLiveProps) {
  /* One at a time: an agent making ten changes is one notice that keeps up, and Activity has them all. */
  return (
    <ToastProvider position="bottom-center" maxToasts={1} regionLabel={regionLabel}>
      <Live notices={notices} {...words} />
    </ToastProvider>
  );
}

function Live({
  notices,
  undoLabel = 'Undo',
  onceLabel = 'Allow once',
  alwaysLabel = 'Always allow',
  refuseLabel = "Don't allow",
  askTitle = (agent, action) => `Allow ${agent} to use ${action}?`,
  askDescription = (action) => `Allow once makes the change below. Always allow makes it too, and stops it asking for ${action}.`,
}: AppLiveProps) {
  const { state, undo, answer } = useApp();
  const { toast, dismiss } = useToast();
  useAppChange((entry) => {
    if (!notices) return;
    /* Undone, the first notice has nothing left to offer. */
    if (entry.undoes) dismiss(entry.undoes);
    toast({
      id: entry.id,
      variant: 'positive',
      description: `${entry.title}.`,
      holdWhileAway: true,
      action: entry.undoable ? (
        <Button
          variant="secondary"
          tone="neutral"
          size="compact"
          iconLeft="undo"
          label={undoLabel}
          onClick={() => {
            dismiss(entry.id);
            void undo(entry.id).catch((error: Error) => toast({ variant: 'info', description: error.message }));
          }}
        />
      ) : undefined,
    });
  });

  const ask = state?.asks[0];
  const answering = useRef<string | null>(null);
  /* Allowed, the change is made there and then and lands with its own notice. One that could not be made says why. */
  const said = (reply: 'once' | 'always' | 'no') => {
    if (!ask || answering.current === ask.id) return;
    answering.current = ask.id;
    void answer(ask.id, reply)
      .catch((error: Error) => toast({ variant: 'info', description: error.message }))
      .finally(() => {
        answering.current = null;
      });
  };
  return (
    <>
      {ask ? (
        <Dialog
          open
          onOpenChange={(open) => !open && said('no')}
          title={askTitle(ask.client ?? 'Your agent', ask.label)}
          description={askDescription(ask.label)}
          footer={
            <>
              <Button variant="secondary" tone="neutral" label={refuseLabel} onClick={() => said('no')} />
              <Button variant="secondary" label={alwaysLabel} onClick={() => said('always')} />
              <Button variant="primary" tone={ask.destructive ? 'destructive' : 'default'} label={onceLabel} onClick={() => said('once')} />
            </>
          }
        >
          <ActionReadout title={ask.title} facts={[...ask.facts]} />
        </Dialog>
      ) : null}
    </>
  );
}
