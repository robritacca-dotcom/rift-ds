/**
 * The receipt the merchant and Rift chats draw under a reply that moved the
 * reader or changed a table off their screen, in ActionCard's confirmed
 * shape: what happened in the title tier with its icon at the top end, the
 * from-to facts of what it moved (the page, each table setting, before →
 * after), and in a foot row only the actions that help from where the reader
 * is (the way back, Go to, Show table, Undo, as ActionCard's foot has them).
 * No line says what the title or the facts already say. Drawn once here, so the chat's four
 * receipts (a page opened, a table updated or its change undone, a change
 * made on another page) and the chat cards lab show the same card.
 */

import { Fragment, type ReactNode } from "react";
import styles from "./MerchantSales.module.css";

export function ChatReceipt({ text, detail, icon, facts, children }: { text: string; detail?: string; icon: string; facts?: { label: string; value: string }[]; children?: ReactNode }) {
  return (
    <div className={styles.receipt}>
      <span className={styles.receiptHead}>
        <span className={styles.receiptText}>{text}</span>
        <span className={`material-symbols-rounded ${styles.receiptIcon}`} aria-hidden="true">
          {icon}
        </span>
      </span>
      {detail ? <span className={styles.receiptDetail}>{detail}</span> : null}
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
