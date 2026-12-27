/**
 * The receipt the merchant and Rift chats draw under a reply that changed a
 * table off the reader's screen or made a change on another page: what
 * happened as the card's title with its icon at the top end, the from-to
 * facts of what it moved (each table setting, before → after), and in the
 * foot only the actions that help from where the reader is (Go to, Show
 * table, Undo). It is the library's MessageCard with the chat card recipe's
 * fact list, so it has the header, rule and foot every chat card has and no
 * styles of its own.
 */

import { Fragment, type ReactNode } from "react";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";

export function ChatReceipt({ text, detail, icon, facts, children }: { text: string; detail?: string; icon: string; facts?: { label: string; value: string }[]; children?: ReactNode }) {
  return (
    <MessageCard title={text} icon={icon} description={detail} actions={children || undefined}>
      {facts?.length ? (
        <dl className="ds-chat-card-facts">
          {facts.map((fact) => (
            <Fragment key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
    </MessageCard>
  );
}
