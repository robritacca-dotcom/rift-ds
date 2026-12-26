"use client";

import type { ReactNode } from "react";
import { useAppRecords } from "rift-ds/app/client";
import type { AccountValues } from "@/lib/demos/family/features";
import { BankMark, bankNamed } from "./BankMark";
import styles from "./family.module.css";

/**
 * An account named anywhere wears the mark of the bank it is held at: beside a
 * bill it is paid from, a transaction on it, a holding in it. Given the
 * account's id, it reads the bank from the app's own records, so an account
 * connected a minute ago is marked like the rest.
 */
export function AccountMarked({ account, children }: { /** The account's id. */ account: string; /** What is written beside the mark. */ children: ReactNode }) {
  const { records } = useAppRecords<AccountValues>("accounts");
  const held = records?.find((record) => record.id === account)?.values.institution;
  return (
    <span className={styles.marked}>
      <BankMark id={held ? bankNamed(held) : "hearth"} />
      <span className={styles.markedText}>{children}</span>
    </span>
  );
}

/** How a transaction was paid, with the end of the card's number on a purchase, as a statement shows it: "Card ••8830". Anything else is the method alone. */
export function PaidBy({ account, method }: { account: string; method: string }) {
  const { records } = useAppRecords<AccountValues>("accounts");
  const last4 = ["Card", "Debit"].includes(method) ? records?.find((record) => record.id === account)?.values.last4 : null;
  return <>{last4 ? `${method} ••${last4}` : method}</>;
}
