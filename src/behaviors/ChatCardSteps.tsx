import React from 'react';
import { Badge } from '../components/Badge/Badge';
import './chat-card.css';

/** One line of a step: what it measures and its value. */
type StepFact = { label: string; value: React.ReactNode };

/** One change of several, as a card lists it. A card's own step type is this shape with its props documented. */
export type ChatCardStep = { title: React.ReactNode; facts?: StepFact[]; blocked?: boolean };

/**
 * Several changes stacked in one chat card, in the order they are made: each a
 * numbered title over its own facts, a line between them. Drawn once here for
 * ActionCard and ActionReadout, so a run of changes reads the same before it is
 * allowed, once it is made and in the dialog an agent's request opens. Every gap
 * is the recipe's one seam (chat-card.css), either side of each line. Internal to
 * the package.
 */
export function ChatCardSteps({ steps, blockedLabel = 'Blocked' }: { steps: ChatCardStep[]; blockedLabel?: string }) {
  return (
    <ol className="ds-chat-card-steps">
      {steps.map((step, index) => (
        <li key={index} className="ds-chat-card-step">
          <span className="ds-chat-card-step__title">
            <span className="ds-chat-card-step__name">{step.title}</span>
            {step.blocked && <Badge role="presentation" variant="error" label={blockedLabel} />}
          </span>
          {step.facts?.length ? (
            <dl className="ds-chat-card-facts">
              {step.facts.map((fact, at) => (
                <React.Fragment key={`${at}-${fact.label}`}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </React.Fragment>
              ))}
            </dl>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
