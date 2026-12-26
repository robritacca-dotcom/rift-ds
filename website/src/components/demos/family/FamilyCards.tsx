"use client";

/**
 * Every card the family carries, in one place: the debit card on each chequing
 * and savings account and each credit card, with who carries it, what it spent
 * this month and whether it is locked. A card is part of its account, so a row
 * opens the account beside the page, where a Rift card is locked, unlocked and
 * limited; a card from another bank is read here and managed there.
 */

import { useMemo } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { Under } from "@/components/demos/Under";
import { useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY, memberById } from "@/data/family-ledger";
import { FAMILY_PATH, type AccountValues, type TransactionValues } from "@/lib/demos/family/features";
import { BankMark, bankNamed } from "./BankMark";
import { MemberAvatar } from "./MemberAvatar";
import { cad, cadRound, fromCents, sum, toCents } from "./money";
import styles from "./family.module.css";

const COLUMNS: DataTableColumn[] = [
  {
    key: "card",
    header: "Card",
    rowHeader: true,
    sortable: true,
    width: "17rem",
    minWidth: 240,
    pin: "start",
    locked: true,
    cellText: "nowrap",
    render: (row) => (
      <span className={styles.marked}>
        <BankMark id={bankNamed(String(row.values.institution))} />
        <Under line={String(row.values.accountName)}>{String(row.values.card)}</Under>
      </span>
    ),
  },
  { key: "holders", header: "Carried by", width: "8.5rem", minWidth: 136, render: (row) => <span className={styles.faces}>{String(row.values.holders).split(", ").map((name) => <MemberAvatar key={name} name={name} />)}</span> },
  { key: "kind", header: "Type", width: "7.5rem", minWidth: 116, sortable: true },
  { key: "spent", header: "Spent", align: "end", width: "8rem", minWidth: 120, sortable: true, render: (row) => cad(fromCents(Number(row.values.spent))) },
  { key: "limit", header: "Limit", align: "end", width: "8rem", minWidth: 120, render: (row) => String(row.values.limit) },
  { key: "status", header: "Status", minWidth: 170, sortable: true, cellText: "nowrap", render: (row) => <Badge label={String(row.values.status)} variant={row.values.status === "Locked" ? "warning" : row.values.status === "Active" ? "positive" : "neutral"} /> },
];

export function FamilyCards() {
  const [tableSize, setTableSize] = useTemplateTableSize();
  const { records: accounts, error } = useAppRecords<AccountValues>("accounts");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const loading = !accounts || !transactions;
  const month = FAMILY_TODAY.slice(0, 7);
  const rows = useMemo<DataTableRow[]>(
    () =>
      (accounts ?? [])
        .filter(({ values }) => values.last4 && ["chequing", "savings", "credit card"].includes(values.kind))
        .sort((x, y) => x.values.order - y.values.order)
        .map(({ id, values }) => {
          const credit = values.kind === "credit card";
          const spent = -sum((transactions ?? []).filter((row) => row.values.account === id && row.values.date.startsWith(month) && ["Card", "Debit"].includes(row.values.method) && toCents(row.values.amount) < 0).map((row) => toCents(row.values.amount)));
          const atRift = values.institution === "Rift";
          return {
            id,
            values: {
              card: `${credit ? "Credit" : "Debit"} ••${values.last4}`,
              accountName: values.name,
              institution: values.institution,
              holders: values.ownerIds.map((owner) => memberById(owner)!.name).join(", "),
              kind: credit ? "Credit" : "Debit",
              spent,
              limit: credit && values.creditLimit ? cadRound(toCents(values.creditLimit)) : values.cardDailyLimit ? `${cadRound(toCents(values.cardDailyLimit))} a day` : "",
              /* A Rift card says whether it is locked; another bank's card is theirs to report. */
              status: values.cardLocked ? "Locked" : atRift && values.cardLocked === false ? "Active" : atRift ? "No card yet" : `At ${values.institution}`,
            },
          };
        })
        .filter((row) => row.values.status !== "No card yet"),
    [accounts, transactions, month],
  );
  const credit = rows.filter((row) => row.values.kind === "Credit");
  return (
    <>
      <PageHeader title="Cards" breadcrumbFromBar />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Cards" caption={`${credit.length} credit, ${rows.length - credit.length} debit`} value={String(rows.length)} loading={loading} />
        <FigureCard label="Spent this month" caption="On every card, December so far" value={cadRound(sum(rows.map((row) => Number(row.values.spent))))} loading={loading} />
        <FigureCard label="On credit" caption="Spent on the credit cards this month" value={cadRound(sum(credit.map((row) => Number(row.values.spent))))} loading={loading} />
        <FigureCard label="Locked" caption="Cards that refuse every purchase" value={String(rows.filter((row) => row.values.status === "Locked").length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Cards"
        /* A card is part of its account: the row opens the account beside the page, where a Rift card is locked and limited. */
        rowHref={(row) => `${FAMILY_PATH}/accounts/${row.id}`}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search cards" }} />}
      />
    </>
  );
}
