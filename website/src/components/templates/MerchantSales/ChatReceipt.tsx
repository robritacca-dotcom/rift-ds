/**
 * The one-row receipt the merchant and Rift chats draw under a reply that
 * moved the reader or changed a table off their screen: what happened, said
 * in one line on the chat card fill, with the way to it (Open, Show table,
 * Undo) at its end. Drawn once here, so the chat's four receipts (a page
 * opened, a table updated or its change undone, a change made on another
 * page) and the chat cards lab show the same row.
 */

import type { ReactNode } from "react";
import styles from "./MerchantSales.module.css";

export function ChatReceipt({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className={styles.receipt}>
      <span className={styles.receiptText}>{text}</span>
      {children ? <span className={styles.receiptActions}>{children}</span> : null}
    </div>
  );
}
