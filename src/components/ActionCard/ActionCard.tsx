import React from 'react';
import { Button } from '../Button/Button';
import './ActionCard.css';
import '../../behaviors/chat-card.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';
import { ActionCardRoot } from '../../behaviors/ActionCardRoot';
import { ChatCardStatus } from '../../behaviors/ChatCardStatus';
import { ChatCardFoot } from '../../behaviors/ChatCardFoot';
import { ChatCardSteps } from '../../behaviors/ChatCardSteps';
import type { ActionReadoutFact, ActionReadoutStep } from '../ActionReadout/ActionReadout';

/** Where a proposed change stands. */
export type ActionCardStatus = 'proposed' | 'confirmed' | 'dismissed' | 'undone' | 'blocked';

/** One change of several on a card: its words, what it does, and whether the reader's settings stop it. */
export interface ActionCardStep extends ActionReadoutStep {
  /** The reader's own settings stop this one: it is marked, so a blocked card says which of its changes is in the way. */
  blocked?: boolean;
}

/** Props owned by ActionCard itself — everything else falls through to the root `<div>`. */
type ActionCardOwnProps = {
  /** What the change is, with how much it touches: "Cancel orders: 69 orders". Collides with the native `title` tooltip attribute on purpose: the card shows it. */
  title: React.ReactNode;
  /** A quiet line under the title: what the change leaves alone, and why ("Left as they are: 2 already shipped"). */
  detail?: React.ReactNode;
  /** What the change will do, a line each, as ActionReadout lists what one did: shown over the answers, then kept, under the receipt, by the confirmed card. A blocked card shows them too; a dismissed or undone card is one row and shows none. Write them for the state the card is in. */
  facts?: ActionReadoutFact[];
  /** Several changes made together, in order: each a numbered section with its own facts, under one title and answered once ("Allow Rift AI to make these 2 changes?"). Shown over the answers, kept by the confirmed card, and by a blocked one, which marks each step that is `blocked`. A dismissed or undone card is one row and shows none. For one change, use `facts`. */
  steps?: ActionCardStep[];
  /** The mark trailing the title while the card asks, and on the one-row dismissed and undone records: a Material Symbol name, or your own element. A confirmed or blocked card shows its status badge in that place instead, and a confirmed card laid out as a `row` shows its check. */
  icon?: string | React.ReactNode;
  /** Where the change stands. Fully controlled by design: the host makes the change, so it owns whether it was made. `proposed` offers its answers (Allow once and Don’t allow); `blocked` says the reader's own settings stop it, with no way to confirm it here (give `actions` the way to those settings); the others are the card's record. Defaults to `proposed`. */
  status?: ActionCardStatus;
  /** The shape of a confirmed card. `row` draws it as one row, the height of a closed ToolCall: a check, what was done, and its `actions` and Undo at the row's end, with no facts, steps or body. For something done that moved no record and needs no reading: a page opened. The other statuses draw as they do in `card`, the default. */
  layout?: 'card' | 'row';
  /** What the confirmed card says was done: "69 orders cancelled". Defaults to the title. */
  receipt?: React.ReactNode;
  /** The colour of the button that makes the change: `destructive` for a change that takes something away (a cancellation, a refund). Defaults to `default`. */
  tone?: 'default' | 'destructive';
  /** Called by the button that makes the change (Allow once). The host makes the change, then sets `status` to `confirmed`. */
  onConfirm?: () => void;
  /** Called by the button that turns it down (Don’t allow). The host sets `status` to `dismissed`; nothing changed. */
  onDismiss?: () => void;
  /** Called by Always allow, between Confirm and Dismiss, shown only when this is set: the change waits on the reader's permission, so the card asks for it, and this answer makes the change and stops the asking. `title` is then the question ("Allow Rift AI to refund ORD-1000201?"). */
  onAlwaysAllow?: () => void;
  /** Called by Undo, the last button of a confirmed card's foot, shown only when this is set. The host reverses the change and sets `status` to `undone`. */
  onUndo?: () => void;
  /** The card's body, between its facts and its foot: any of the library's content a change needs shown before it is confirmed (a draft document, a message as it will read, a small table). Kept by the confirmed card and shown by a blocked one; a dismissed or undone card is one row and shows none. */
  children?: React.ReactNode;
  /** More actions for the foot, after the answers, or before Undo, which is always last: the way to the page a change landed on, for instance. Compact Buttons, which the host words and wires, each an icon and the destination or action it names, with no verb in front ("Orders", never "Go to Orders"). The foot keeps to one line: where the card is short of room the icons step aside and the words alone answer. A dismissed or undone card is one row and shows none. */
  actions?: React.ReactNode;
  /** The words of the button that makes the change. Defaults to "Allow once": the card's answers are worded as the permission they give, in every app, so a card and the Permissions page say the same thing. */
  confirmLabel?: string;
  /** The words of the button that turns the change down. Not "Cancel", which beside a cancellation reads as the action itself. Defaults to "Don’t allow". */
  dismissLabel?: string;
  /** The Always allow button's words. Defaults to "Always allow". */
  alwaysAllowLabel?: string;
  /** The icon on the button that makes the change, a Material Symbol name: the single check of a yes for this once. A card whose answers are other words (Send) names its own, and `null` shows none. Defaults to `check`. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. */
  confirmIcon?: string | null;
  /** The icon on Always allow: the Permissions page's own for that setting. Defaults to `done_all`; `null` shows none. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. */
  alwaysAllowIcon?: string | null;
  /** The icon on the button that turns the change down: the Permissions page's own for Blocked. Defaults to `block`; `null` shows none. Shown where the card has room for every answer's icon on one line; in a narrower card the words alone answer. */
  dismissIcon?: string | null;
  /** The icon on a confirmed card's status badge: `done_all` for an answer that always allows, as the Permissions page marks it. Defaults to `check`. */
  confirmedIcon?: string;
  /** The Undo button's words. Defaults to "Undo". */
  undoLabel?: string;
  /** What a confirmed card's status says, on the badge at its title's end: the answer that was given. Defaults to "Allowed once"; a change made with nothing asked says "Done". In `layout="row"` it is not shown: it is only part of the card's accessible name. */
  confirmedLabel?: string;
  /** What a dismissed card says after its title. Defaults to "Not allowed". */
  dismissedLabel?: string;
  /** What a blocked card's status says, on the badge at its title's end, and the mark on each of its `steps` that is blocked. Defaults to "Blocked". */
  blockedLabel?: string;
  /** What an undone card says after its title. Defaults to "Undone". */
  undoneLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface ActionCardProps
  extends ActionCardOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ActionCardOwnProps> {}

const baseClass = 'ds-action-card';

/* The card as a named group, where its words are plain text: the name a screen reader gives the card when focus lands on it, as it does when a pressed button leaves. */
const groupNamed = (...parts: React.ReactNode[]) =>
  parts.every((part) => typeof part === 'string') ? ({ role: 'group', 'aria-label': parts.join(', ') } as const) : {};

/**
 * A change an assistant proposes and the reader confirms: what it does and what
 * it leaves alone, with its answers (Allow once, Don’t allow), then the record of what happened:
 * where it stands on a badge at its title's end, in the icon's place, and the ways on from it
 * in the foot, with Undo last while it can be reversed. Where the change waits on
 * the reader's permission, the card asks for that instead, about this very change:
 * allowing it is the confirm. The card never makes the change itself:
 * the host does, from `onConfirm`, through the same action its own buttons use.
 * The record is announced as a status, so a confirmation is heard as well as seen.
 * A button that leaves with the reader's press leaves its focus to Undo, or to the card,
 * which is a group named by its title and where it stands whenever both are plain text.
 * Hook-free, so its records render from a Server Component; its root, its
 * foot and its buttons are client islands of their own.
 */
export function ActionCard({
  ref,
  title,
  detail,
  facts,
  steps,
  icon,
  status = 'proposed',
  layout = 'card',
  receipt,
  tone = 'default',
  onConfirm,
  onDismiss,
  onAlwaysAllow,
  onUndo,
  actions,
  children,
  confirmLabel = 'Allow once',
  dismissLabel = 'Don’t allow',
  alwaysAllowLabel = 'Always allow',
  undoLabel = 'Undo',
  confirmIcon = 'check',
  alwaysAllowIcon = 'done_all',
  dismissIcon = 'block',
  confirmedIcon = 'check',
  confirmedLabel = 'Allowed once',
  dismissedLabel = 'Not allowed',
  undoneLabel = 'Undone',
  blockedLabel = 'Blocked',
  className = '',
  ...rest
}: ActionCardProps) {
  const mark = icon ? (
    <span className={`${baseClass}__icon`} aria-hidden="true">
      {typeof icon === 'string' ? <span className={`material-symbols-rounded ${mirrorClass(icon)}`}>{icon}</span> : icon}
    </span>
  ) : null;

  /* A fact list. */
  const factsOf = (lines: ActionReadoutFact[]) =>
    lines.length ? (
      <dl className={`ds-chat-card-facts ${baseClass}__facts`}>
        {lines.map((fact, index) => (
          <React.Fragment key={`${index}-${fact.label}`}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </React.Fragment>
        ))}
      </dl>
    ) : null;
  const stepList = steps?.length ? <ChatCardSteps steps={steps} blockedLabel={blockedLabel} /> : null;

  const body = children ? <div className={`${baseClass}__body`}>{children}</div> : null;

  /* A confirmed card keeps the proposal's shape: the receipt in the title tier, where the change
     stands at the title's end (a badge in the positive status, in the place the action's icon
     held while it was a proposal), the facts under it, and one row of buttons at the foot: the
     ways on, then Undo. Undo is the foot's, never the head's, so a host that holds Undo back
     (until its reply has finished) adds a button without moving anything. */
  /* As a row, a confirmed card is one line: the check that says it was done, what was done, and the way back at the row's end. */
  if (status === 'confirmed' && layout === 'row') {
    return (
      <ActionCardRoot tabIndex={-1} {...groupNamed(receipt ?? title, confirmedLabel)} {...rest} ref={ref} status={status} className={[baseClass, `${baseClass}--confirmed`, `${baseClass}--row`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__record`}>
          <span className={`${baseClass}__done material-symbols-rounded`} aria-hidden="true">
            check_circle
          </span>
          <span className={`${baseClass}__record-line`} role="status">
            {receipt ?? title}
          </span>
        </span>
        {(actions || onUndo) && (
          <span className={`${baseClass}__row-actions`}>
            {actions}
            {onUndo && <Button className={`${baseClass}__undo`} variant="secondary" tone="neutral" size="compact" iconLeft="undo" label={undoLabel} onClick={onUndo} />}
          </span>
        )}
      </ActionCardRoot>
    );
  }

  if (status === 'confirmed') {
    return (
      <ActionCardRoot tabIndex={-1} {...groupNamed(receipt ?? title, confirmedLabel)} {...rest} ref={ref} status={status} className={[baseClass, `${baseClass}--confirmed`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__title`}>
          <span role="status">{receipt ?? title}</span>
          <ChatCardStatus className={`${baseClass}__status`} variant="positive" icon={confirmedIcon} label={confirmedLabel} />
        </span>
        {factsOf(facts ?? [])}
        {stepList}
        {body}
        {(actions || onUndo) && (
          <ChatCardFoot className={`${baseClass}__actions`}>
            {actions}
            {/* Undo is always the foot's last action. */}
            {onUndo && <Button className={`${baseClass}__undo`} variant="secondary" tone="neutral" size="compact" iconLeft="undo" label={undoLabel} onClick={onUndo} />}
          </ChatCardFoot>
        )}
      </ActionCardRoot>
    );
  }

  /* Stopped by the reader's own settings: the proposal's shape, with Blocked at its title's end and the way to those settings in the foot. */
  if (status === 'blocked') {
    return (
      <ActionCardRoot tabIndex={-1} {...groupNamed(title, blockedLabel)} {...rest} ref={ref} status={status} className={[baseClass, `${baseClass}--blocked`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__title`}>
          <span role="status">{title}</span>
          <ChatCardStatus className={`${baseClass}__status`} variant="error" icon="block" label={blockedLabel} />
        </span>
        {detail && <span className={`${baseClass}__detail`}>{detail}</span>}
        {factsOf(facts ?? [])}
        {stepList}
        {body}
        {actions && <ChatCardFoot className={`${baseClass}__actions`}>{actions}</ChatCardFoot>}
      </ActionCardRoot>
    );
  }

  if (status !== 'proposed') {
    return (
      <ActionCardRoot tabIndex={-1} {...groupNamed(title, status === 'dismissed' ? dismissedLabel : undoneLabel)} {...rest} ref={ref} status={status} className={[baseClass, `${baseClass}--${status}`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__record`} role="status">
          {mark}
          <span className={`${baseClass}__record-text`}>
            {title}
            <span className={`${baseClass}__record-note`}>{status === 'dismissed' ? dismissedLabel : undoneLabel}</span>
          </span>
        </span>
      </ActionCardRoot>
    );
  }

  return (
    <ActionCardRoot tabIndex={-1} {...groupNamed(title)} {...rest} ref={ref} status={status} className={[baseClass, `${baseClass}--proposed`, className].filter(Boolean).join(' ')}>
      <span className={`${baseClass}__title`}>
        {mark}
        {title}
      </span>
      {detail && <span className={`${baseClass}__detail`}>{detail}</span>}
      {factsOf(facts ?? [])}
      {stepList}
      {body}
      <ChatCardFoot className={`${baseClass}__actions`}>
        <Button variant="primary" tone={tone} size="compact" iconLeft={confirmIcon ?? undefined} label={confirmLabel} onClick={onConfirm} />
        {onAlwaysAllow && <Button variant="secondary" size="compact" iconLeft={alwaysAllowIcon ?? undefined} label={alwaysAllowLabel} onClick={onAlwaysAllow} />}
        <Button variant="secondary" tone="neutral" size="compact" iconLeft={dismissIcon ?? undefined} label={dismissLabel} onClick={onDismiss} />
        {actions}
      </ChatCardFoot>
    </ActionCardRoot>
  );
}
