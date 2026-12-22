'use client';

/**
 * Requests waiting on a decision, each a DecisionRow that settles to the
 * answer and offers Undo. It holds no data: give it the requests with where
 * each stands, and record what `onStatusChange` says (an undo arrives there
 * too, as `pending`). This file is yours.
 */

import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import { DecisionRow, type DecisionRowStatus } from 'rift-ds/components/DecisionRow/DecisionRow';
import { Widget } from 'rift-ds/components/Widget/Widget';

export interface WaitingRequest {
  id: string;
  name: string;
  what: string;
  /** When it was asked, already written for the reader. */
  when: string;
  status: DecisionRowStatus;
}

export interface RequestQueueProps {
  requests: WaitingRequest[];
  /** Called with a request and its answer, or `pending` when the answer is undone. */
  onStatusChange: (id: string, status: DecisionRowStatus) => void;
  title?: string;
  className?: string;
}

/** Drawing Undo is what `onUndo` asks for; the change itself reaches `onStatusChange`. */
const OFFER_UNDO = () => {};

export function RequestQueue({ requests, onStatusChange, title = 'Waiting on you', className }: RequestQueueProps) {
  return (
    <Widget className={className} title={title} titleAs="h2" count={requests.filter((request) => request.status === 'pending').length}>
      {requests.map((request) => (
        <DecisionRow
          key={request.id}
          title={request.name}
          description={request.what}
          meta={request.when}
          leading={<Avatar name={request.name} size="sm" />}
          status={request.status}
          onStatusChange={(status) => onStatusChange(request.id, status)}
          onUndo={OFFER_UNDO}
          acceptLabel="Approve"
          declineLabel="Deny"
          acceptedLabel="Approved"
          declinedLabel="Denied"
        />
      ))}
    </Widget>
  );
}
