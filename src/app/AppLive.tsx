'use client';

/**
 * What happens in the app while the person looks elsewhere on it: mount it once,
 * beside the chat. Every change lands with the same notice and the same Undo,
 * whoever made it, and an outside agent that wants to use something new asks
 * here, on the person's own page, since its chat is in another app.
 *
 * It is also the page's half of an outside agent's reach: while an agent is
 * connected it tells the server where the person is and which controls are on
 * screen (those under an AppControlsProvider), and it does what an agent asks
 * to be shown, a page opened or a control set, once, with a notice naming the
 * agent. Nothing is reported while no agent is connected.
 */

import { useEffect, useRef } from 'react';
import { useAppControls } from '../behaviors/AppControls';
import { useLinkComponent } from '../behaviors/LinkProvider';
import { ActionReadout } from '../components/ActionReadout/ActionReadout';
import { Button } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { ToastProvider, useToast } from '../components/Toast/Toast';
import { arrivedAt } from '../chat/arrived';
import { useApp, useAppChange, useAppConnection } from './AppProvider';

export interface AppLiveProps {
  /** Shows a notice, with Undo, for each change that lands. On unless the app shows its own. */
  notices?: boolean;
  /** What the notices' region is called, for a screen reader. */
  regionLabel?: string;
  /** The notice's way back. */
  undoLabel?: string;
  /** The notice's way to what a change made or changed, where it is on another page, given that page's or record's name: the name alone, behind an arrow, as a chat card's button reads. */
  showLabel?: (title: string) => string;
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
  /** The notice for a page an agent opened, given the agent's name and the page's. */
  openedNotice?: (agent: string, page: string) => string;
  /** The notice for a control an agent set, given the agent's name, the control's and the value. */
  setNotice?: (agent: string, control: string, value: string) => string;
  /** The notice for a control that did not take the value, given the agent's name and why. */
  notSetNotice?: (agent: string, problem: string) => string;
}

/* How often the screen is reported again with nothing changed, so the server knows the page is still open. */
const SCREEN_BEAT_MS = 15_000;

/* Opens a page the way a link on it would, by pressing one, so the app's own router takes it. */
function Opener({ path }: { path: string }) {
  const Link = useLinkComponent();
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.click(), []);
  return (
    // eslint-disable-next-line react-hooks/static-components
    <Link ref={link} href={path} hidden tabIndex={-1} aria-hidden="true" />
  );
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
  showLabel = (title) => title,
  onceLabel = 'Allow once',
  alwaysLabel = 'Always allow',
  refuseLabel = "Don't allow",
  askTitle = (agent, action) => `Allow ${agent} to use ${action}?`,
  askDescription = (action) => `Allow once makes the change below. Always allow makes it too, and stops it asking for ${action}.`,
  openedNotice = (agent, page) => `${agent} opened ${page}.`,
  setNotice = (agent, control, value) => `${agent} set ${control} to ${value}.`,
  notSetNotice = (agent, problem) => `${agent} tried to set something on this page. ${problem}`,
}: AppLiveProps) {
  const { state, undo, answer } = useApp();
  const { toast, dismiss } = useToast();
  const connection = useAppConnection();
  const controls = useAppControls();

  /* The screen, for an outside agent: reported when it changes and on a slow beat, only while one is connected. Each read of the app (every few seconds while an agent is connected) is the tick. */
  const connected = Boolean(state?.agents.some((agent) => agent.status === 'connected'));
  const reported = useRef({ said: '', at: 0 });
  useEffect(() => {
    if (!connected || typeof window === 'undefined') return;
    const report = () => {
      const path = window.location.pathname;
      const list = (controls?.list() ?? []).map(({ id, label, does, accepts, value, settable, values }) => ({ id, label, does, accepts, value, settable, values }));
      const said = JSON.stringify([path, list]);
      const now = Date.now();
      if (said === reported.current.said && now - reported.current.at < SCREEN_BEAT_MS) return;
      reported.current = { said, at: now };
      void connection.reportScreen(path, list).catch(() => undefined);
    };
    report();
    const timer = setInterval(report, 2000);
    return () => clearInterval(timer);
  }, [connected, controls, connection]);

  /* What an agent asked this page to show, done once each. */
  const done = useRef(new Set<string>());
  /* A page to open is drawn as a link and pressed once as it mounts; it is gone once the server hears it was done. */
  const toOpen = (state?.shows ?? []).filter((show) => show.open && /^\/(?!\/)/.test(show.open.path));
  useEffect(() => {
    for (const show of state?.shows ?? []) {
      if (done.current.has(show.id)) continue;
      done.current.add(show.id);
      if (show.open && /^\/(?!\/)/.test(show.open.path)) {
        toast({ variant: 'info', description: openedNotice(show.agent, show.open.title) });
      } else if (show.control) {
        const result = controls?.set(show.control.id, show.control.value) ?? { ok: false as const, problem: 'That control is not on this page now.' };
        toast({ variant: 'info', description: result.ok ? setNotice(show.agent, result.control.label, result.afterLabel) : notSetNotice(show.agent, result.problem) });
      }
      void connection.shown(show.id).catch(() => undefined);
    }
  }, [state?.shows, controls, connection, toast, openedNotice, setNotice, notSetNotice]);
  useAppChange((entry) => {
    if (!notices) return;
    /* Undone, the first notice has nothing left to offer. */
    if (entry.undoes) dismiss(entry.undoes);
    /* The way to what changed, when it is somewhere other than the page in front. */
    const away = entry.opens && typeof window !== 'undefined' && entry.opens.path.split(/[?#]/)[0] !== window.location.pathname ? entry.opens : undefined;
    toast({
      id: entry.id,
      variant: 'positive',
      description: `${entry.title}.`,
      holdWhileAway: true,
      action:
        entry.undoable || away ? (
          <>
            {away ? (
              <Button
                variant="secondary"
                tone="neutral"
                size="compact"
                iconLeft="arrow_forward"
                label={showLabel(away.title)}
                href={away.path}
                onClick={() => {
                  dismiss(entry.id);
                  /* Once that page is in front, its table shows what changed. */
                  void arrivedAt(away.path).then(() => away.controls?.forEach((one) => controls?.set(one.control, one.value)));
                }}
              />
            ) : null}
            {entry.undoable ? (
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
            ) : null}
          </>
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
      {toOpen.map((show) => (
        <Opener key={show.id} path={show.open!.path} />
      ))}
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
