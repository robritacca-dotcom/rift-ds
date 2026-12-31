'use client';

/**
 * A change in the app (rift-ds/app), as the chat draws it. The card is one of
 * three:
 *
 *   blocked       "Edit product is blocked", its status Blocked, with the way to the Permissions page,
 *                 the one place a block is lifted. Once it is, the card shows the
 *                 change it stood in for.
 *   confirmation  "Allow “Edit product: Mug”?", with what moves, from → to: an
 *                 action on Ask first. Allow once makes it, Always allow makes it
 *                 and stops the asking, Don't allow leaves things as they are.
 *   the record    what was done and where it stands (the badge in its title), with the ways on
 *                 from it (the record, Activity) and Undo. It always comes, confirmed
 *                 first or made at once.
 *
 * Every press goes to the app's server and is said in the chat as the person's
 * own message, and the reply to it opens with the next card. ChatProvider draws
 * these by itself: an app has nothing to register.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '../components/Button/Button';
import { ActionCard } from '../components/ActionCard/ActionCard';
import { useApp, useAppConnection } from '../app/AppProvider';
import type { AppPreview } from '../app/server';
import { useTurnAwaiting } from './awaiting';
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';
import { useGoTo, useSay } from './useSay';

/* How many facts one step of several shows. */
const STEP_FACTS = 3;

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
  /* Several changes on one card go by every action among them: one blocked blocks them all, and one that asks asks for all. */
  const actions = sent.steps ? [...new Set(sent.steps.map((step) => step.action))] : [sent.action];
  const held = actions.map((id) => permissions?.find((row) => row.id === id)?.permission);
  const permission = held.includes('blocked') ? 'blocked' : held.includes('ask') ? 'ask' : held[0];
  const stopped = (id: string) => permissions?.find((row) => row.id === id)?.permission === 'blocked';
  /* Read from the settings as they are now, so unblocked, the card becomes the change. */
  const blocked = sent.source === 'assistant' && change.status === 'open' && (permission ? permission === 'blocked' : sent.step.step === 'refuse');
  /* A step shows its first few facts: a card of several changes is read for what each is, and each one's whole list is on its own card when asked for alone. */
  const steps = sent.steps?.map((step) => ({ title: step.title, facts: step.facts.slice(0, STEP_FACTS), ...((permissions ? stopped(step.action) : step.blocked) ? { blocked: true } : {}) }));
  const role = sent.status === 'confirmed' ? 'record' : blocked ? 'blocked' : 'confirmation';
  const waiting = role === 'confirmation' && change.status === 'open' && !problem;
  useTurnAwaiting(waiting, `${role}:${sent.id}`);

  /* Made as it was proposed, with no press here: the page reads its records and its log again. */
  const connection = useAppConnection();
  const made = sent.entry?.id;
  useEffect(() => {
    if (made && !connection.getState()?.log.some((entry) => entry.id === made)) void connection.refresh();
  }, [connection, made]);

  /* A card's way to a record opens it first and then says so, with where it went, so the reply opens with the receipt of it. */
  const goTo = useGoTo();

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

  if (role === 'blocked') {
    const by = sent.step.step === 'refuse' ? sent.step.by : sent.action;
    const other = by !== sent.action ? (permissions?.find((row) => row.id === by)?.label ?? by) : null;
    const path = app.state?.permissionsPath;
    const count = steps?.filter((step) => step.blocked).length ?? 0;
    return (
      <ActionCard
        title={steps ? words.blockedSteps(count || 1, steps.length) : words.blockedTitle(sent.label)}
        detail={steps ? words.blockedDetail : other ? words.blockedByDetail(other) : words.blockedDetail}
        steps={steps}
        icon={change.icon}
        status="blocked"
        blockedLabel={words.blocked}
        actions={path ? <Button variant="secondary" tone="neutral" size="compact" iconLeft="shield_person" label={words.openPermissions} href={path} onClick={() => say(copy?.sayOpenPermissions ?? copy?.openPermissions ?? words.sayOpenPermissions)} /> : undefined}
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
      title={status === 'proposed' && sent.source === 'assistant' ? (steps ? words.askChanges(steps.length) : change.ask ? words.askChangeAs(app.state?.assistant ?? 'Assistant', change.ask) : words.askChange(change.title)) : change.title}
      receipt={role === 'record' ? change.done : change.title}
      detail={problem ?? (status === 'proposed' ? detail || undefined : undefined)}
      facts={!steps && (status === 'proposed' || status === 'confirmed') ? [...change.facts] : undefined}
      steps={status === 'proposed' || status === 'confirmed' ? steps : undefined}
      icon={change.icon}
      tone={change.destructive ? 'destructive' : 'default'}
      status={status}
      /* Made at once, nothing was asked. */
      confirmedLabel={sent.step.step === 'apply' ? words.made : entry?.permission === 'always' ? words.answered.always : words.answered.once}
      /* The Permissions page's own mark for an answer that always allows. */
      confirmedIcon={sent.step.step !== 'apply' && entry?.permission === 'always' ? 'done_all' : 'check'}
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
                  for (const id of actions) if (!sent.steps || permissions?.find((row) => row.id === id)?.permission === 'ask') await app.setPermission(id, 'always');
                  await app.confirm(sent.id);
                },
                () => say(words.say.always(sent.label))
              )
          : undefined
      }
      onConfirm={problem || change.status !== 'open' ? undefined : () => void press(() => app.confirm(sent.id), () => say(words.say.confirm(change.title)))}
      onDismiss={change.status !== 'open' ? undefined : () => void press(() => app.dismiss(sent.id), () => say(words.say.dismiss))}
      /* The way to what it made or changed: there at once, then said, as every way to a page is. */
      actions={
        status === 'confirmed' && (change.opens || change.activity) ? (
          <>
            {change.opens ? <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_forward" label={words.open(change.opens.title)} onClick={() => void goTo(change.opens!, words.sayOpen(change.opens!.title))} /> : null}
            {change.activity ? <Button variant="secondary" tone="neutral" size="compact" iconLeft="history" label={words.activity} onClick={() => void goTo(change.activity!, words.sayActivity)} /> : null}
          </>
        ) : undefined
      }
      onUndo={role === 'record' && entry?.undoable ? () => void press(() => app.undo(entry.id), () => say(words.say.undo)) : undefined}
    />
  );
}
