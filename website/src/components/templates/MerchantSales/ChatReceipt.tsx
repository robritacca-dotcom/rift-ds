/**
 * The receipt the merchant and Rift chats draw under a reply that moved the
 * reader or changed a table off their screen, in ActionCard's confirmed
 * shape: what happened in the title tier with its icon at the top end, a line
 * under it saying what changed (or what was put back), any from-to facts, and the way to it in a
 * foot row (the page or table as the primary button, then Undo, as
 * ActionCard's foot has it). Every receipt carries an icon and a detail, so no
 * card in the thread reads as empty. Drawn once here, so the chat's four
 * receipts (a page opened, a table updated or its change undone, a change
 * made on another page) and the chat cards lab show the same card.
 */

import { Fragment, type ReactNode } from "react";
import styles from "./MerchantSales.module.css";

export function ChatReceipt({ text, detail, icon, facts, children }: { text: string; detail: string; icon: string; facts?: { label: string; value: string }[]; children?: ReactNode }) {
  return (
    <div className={styles.receipt}>
      <span className={styles.receiptHead}>
        <span className={styles.receiptText}>{text}</span>
        <span className={`material-symbols-rounded ${styles.receiptIcon}`} aria-hidden="true">
          {icon}
        </span>
      </span>
      <span className={styles.receiptDetail}>{detail}</span>
      {/* The from-to list in the chat card recipe's fact list (src/behaviors/chat-card.css, loaded with ActionCard beside it), as every card's is. */}
      {facts?.length ? (
        <dl className={`ds-chat-card-facts ${styles.receiptFacts}`}>
          {facts.map((fact) => (
            <Fragment key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {children ? <span className={styles.receiptActions}>{children}</span> : null}
    </div>
  );
}
