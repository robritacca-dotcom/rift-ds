"use client";

/**
 * The people and businesses outside the family that money is sent to. Money is
 * never sent to a typed name: an Interac e-Transfer finds its recipient by an
 * email address or a phone number, so each is saved once, here, and picked
 * when sending. A row opens the recipient beside the page, with what was sent
 * them and a way to send again.
 */

import { useMemo } from "react";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { Under } from "@/components/demos/Under";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY } from "@/data/family-ledger";
import type { RecipientValues, TransactionValues } from "@/lib/demos/family/features";
import { besidePath } from "./beside";
import styles from "./family.module.css";
import { cad, cadRound, fromCents, shortDate, sum, toCents } from "./money";

const COLUMNS: DataTableColumn[] = [
  { key: "name", header: "Recipient", rowHeader: true, sortable: true, width: "18rem", minWidth: 250, pin: "start", locked: true, cellText: "nowrap", render: (row) => (
      /* Each recipient leads with their initials, as a contact does. */
      <span className={styles.marked}>
        <Avatar name={String(row.values.name)} size="sm" round />
        <Under line={String(row.values.relation)}>{String(row.values.name)}</Under>
      </span>
    ),
  },
  { key: "contact", header: "Sent to", minWidth: 200, cellText: "nowrap" },
  { key: "times", header: "Times", align: "end", width: "9rem", minWidth: 136, sortable: true },
  { key: "sent", header: "Sent", align: "end", width: "9rem", minWidth: 130, sortable: true, render: (row) => (Number(row.values.sent) ? cad(fromCents(Number(row.values.sent))) : "") },
  { key: "lastPaid", header: "Last paid", width: "9rem", minWidth: 130, sortable: true, render: (row) => (row.values.lastPaid ? shortDate(String(row.values.lastPaid)) : "Not yet") },
];

export function FamilyRecipients() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const { records, error } = useAppRecords<RecipientValues>("recipients");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const loading = !records || !transactions;
  /* What each has been sent since September: the transactions that name them, money out only. */
  const rows = useMemo<DataTableRow[]>(
    () =>
      (records ?? []).map(({ id, values }) => {
        const paid = (transactions ?? []).filter((row) => toCents(row.values.amount) < 0 && row.values.payee.startsWith(values.name));
        return { id, values: { ...values, times: paid.length, sent: -sum(paid.map((row) => toCents(row.values.amount))) } };
      }),
    [records, transactions],
  );
  const month = FAMILY_TODAY.slice(0, 7);
  const thisMonth = (transactions ?? []).filter((row) => row.values.date.startsWith(month) && toCents(row.values.amount) < 0 && ["e-Transfer", "PayPal", "Wire"].includes(row.values.method));
  return (
    <>
      <PageHeader title="Recipients" breadcrumbFromBar actions={<AppActionButton action="add-recipient" label="Add recipient" iconLeft="person_add" size={size} variant="primary" />} />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Recipients" caption="Saved to send money to" value={String(rows.length)} loading={loading} />
        <FigureCard label="Sent this month" caption={`${thisMonth.length === 1 ? "1 payment" : `${thisMonth.length} payments`} by e-Transfer, PayPal or wire`} value={cadRound(-sum(thisMonth.map((row) => toCents(row.values.amount))))} loading={loading} />
        <FigureCard label="Sent since September" caption="To everyone on this list" value={cadRound(sum(rows.map((row) => Number(row.values.sent))))} loading={loading} />
        <FigureCard label="Not paid yet" caption="Saved, with nothing sent" value={String(rows.filter((row) => !row.values.lastPaid).length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Recipients"
        /* A recipient opens beside the page: how they are reached, what they were sent, and Send. */
        rowHref={(row) => besidePath("recipients", row.id)}
        defaultSort={{ key: "lastPaid", direction: "desc" }}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search recipients" }} />}
      />
    </>
  );
}
