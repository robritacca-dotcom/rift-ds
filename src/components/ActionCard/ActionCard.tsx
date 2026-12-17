import React from 'react';
import { Button } from '../Button/Button';
import './ActionCard.css';
import '../../behaviors/chat-card.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';
import type { ActionReadoutFact } from '../ActionReadout/ActionReadout';

/** Where a proposed change stands. */
export type ActionCardStatus = 'proposed' | 'confirmed' | 'dismissed' | 'undone';

/** Props owned by ActionCard itself — everything else falls through to the root `<div>`. */
type ActionCardOwnProps = {
  /** What the change is, with how much it touches: "Cancel orders: 69 orders". Collides with the native `title` tooltip attribute on purpose: the card shows it. */
  title: React.ReactNode;
  /** A quiet line under the title: what the change leaves alone, and why ("Left as they are: 2 already shipped"). */
  detail?: React.ReactNode;
  /** What the change will do, a line each, as ActionReadout lists what one did: shown over Confirm, then kept, under the receipt, by the confirmed card. A dismissed or undone card is one row and shows none. Write them for the state the card is in. */
  facts?: ActionReadoutFact[];
  /** The mark trailing the title, at the card's top end in every state: a Material Symbol name, or your own element. */
  icon?: string | React.ReactNode;
  /** Where the change stands. Fully controlled by design: the host makes the change, so it owns whether it was made. `proposed` offers Confirm and Dismiss; the others are the card's record. Defaults to `proposed`. */
  status?: ActionCardStatus;
  /** What the confirmed card says was done: "69 orders cancelled". Defaults to the title. */
  receipt?: React.ReactNode;
  /** The colour of Confirm: `destructive` for a change that takes something away (a cancellation, a refund). Defaults to `default`. */
  tone?: 'default' | 'destructive';
  /** Called by Confirm. The host makes the change, then sets `status` to `confirmed`. */
  onConfirm?: () => void;
  /** Called by Dismiss. The host sets `status` to `dismissed`; nothing changed. */
  onDismiss?: () => void;
  /** Called by Undo, in a confirmed card's foot beside the read-out, shown only when this is set. The host reverses the change and sets `status` to `undone`. */
  onUndo?: () => void;
  /** The card's body, between its facts and its foot: any of the library's content a change needs shown before it is confirmed (a draft document, a message as it will read, a small table). Kept by the confirmed card; a dismissed or undone card is one row and shows none. */
  children?: React.ReactNode;
  /** More actions for the foot, after Confirm and Dismiss, or after the read-out and before Undo, which is always last: the way to the page a change landed on, for instance. Compact Buttons, which the host words and wires. A dismissed or undone card is one row and shows none. */
  actions?: React.ReactNode;
  /** The Confirm button's words. Defaults to "Confirm". */
  confirmLabel?: string;
  /** The Dismiss button's words. Not "Cancel", which beside a cancellation reads as the action itself. Defaults to "Dismiss". */
  dismissLabel?: string;
  /** The Undo button's words. Defaults to "Undo". */
  undoLabel?: string;
  /** The read-out where Confirm stood, at the foot of a confirmed card beside Undo. Defaults to "Confirmed". */
  confirmedLabel?: string;
  /** What a dismissed card says after its title. Defaults to "Not changed". */
  dismissedLabel?: string;
  /** What an undone card says after its title. Defaults to "Undone". */
  undoneLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface ActionCardProps
  extends ActionCardOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ActionCardOwnProps> {}

const baseClass = 'ds-action-card';

/**
 * A change an assistant proposes and the reader confirms: what it does and what
 * it leaves alone, with Confirm and Dismiss, then the record of what happened,
 * with Undo in the same foot while it can be reversed. The card never makes the change itself:
 * the host does, from `onConfirm`, through the same action its own buttons use.
 * The record is announced as a status, so a confirmation is heard as well as seen.
 * Hook-free, so its records render from a Server Component; its buttons are
 * Button's own client islands.
 */
export function ActionCard({
  ref,
  title,
  detail,
  facts,
  icon,
  status = 'proposed',
  receipt,
  tone = 'default',
  onConfirm,
  onDismiss,
  onUndo,
  actions,
  children,
  confirmLabel = 'Confirm',
  dismissLabel = 'Dismiss',
  undoLabel = 'Undo',
  confirmedLabel = 'Confirmed',
  dismissedLabel = 'Not changed',
  undoneLabel = 'Undone',
  className = '',
  ...rest
}: ActionCardProps) {
  const mark = icon ? (
    <span className={`${baseClass}__icon`} aria-hidden="true">
      {typeof icon === 'string' ? <span className={`material-symbols-rounded ${mirrorClass(icon)}`}>{icon}</span> : icon}
    </span>
  ) : null;

  const factList = facts?.length ? (
    <dl className={`ds-chat-card-facts ${baseClass}__facts`}>
      {facts.map((fact, index) => (
        <React.Fragment key={`${index}-${fact.label}`}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </React.Fragment>
      ))}
    </dl>
  ) : null;

  const body = children ? <div className={`${baseClass}__body`}>{children}</div> : null;

  /* A confirmed card keeps the proposal's shape: the receipt in the title tier with the
     action's icon at its end, the facts under it, and one row of actions at the foot, where
     Confirm stood a read-out of the decision in the positive status, with Undo beside it.
     Undo is the foot's, never the head's, so the icon holds its place, and a host that holds
     Undo back (until its reply has finished) adds a button without moving anything. */
  if (status === 'confirmed') {
    return (
      <div {...rest} ref={ref} className={[baseClass, `${baseClass}--confirmed`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__title`}>
          {mark}
          <span role="status">{receipt ?? title}</span>
        </span>
        {factList}
        {body}
        <span className={`${baseClass}__actions`}>
          <span className={`ds-chat-card-readout ds-chat-card-readout--positive ${baseClass}__readout`}>
            <span className={`ds-chat-card-readout__icon ${baseClass}__readout-icon material-symbols-rounded`} aria-hidden="true">
              check
            </span>
            {confirmedLabel}
          </span>
          {actions}
          {/* Undo is always the foot's last action. */}
          {onUndo && <Button variant="secondary" tone="neutral" size="compact" iconLeft="undo" label={undoLabel} onClick={onUndo} />}
        </span>
      </div>
    );
  }

  if (status !== 'proposed') {
    return (
      <div {...rest} ref={ref} className={[baseClass, `${baseClass}--${status}`, className].filter(Boolean).join(' ')}>
        <span className={`${baseClass}__record`} role="status">
          {mark}
          <span className={`${baseClass}__record-text`}>
            {title}
            <span className={`${baseClass}__record-note`}>{status === 'dismissed' ? dismissedLabel : undoneLabel}</span>
          </span>
        </span>
      </div>
    );
  }

  return (
    <div {...rest} ref={ref} className={[baseClass, `${baseClass}--proposed`, className].filter(Boolean).join(' ')}>
      <span className={`${baseClass}__title`}>
        {mark}
        {title}
      </span>
      {detail && <span className={`${baseClass}__detail`}>{detail}</span>}
      {factList}
      {body}
      <span className={`${baseClass}__actions`}>
        <Button variant="primary" tone={tone} size="compact" label={confirmLabel} onClick={onConfirm} />
        <Button variant="secondary" tone="neutral" size="compact" label={dismissLabel} onClick={onDismiss} />
        {actions}
      </span>
    </div>
  );
}
