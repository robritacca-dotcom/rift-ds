"use client";

/**
 * Every paper the family's accounts and the tax year produce, in one list:
 * each account's statements, the tax slips and the receipts. A row opens the
 * document beside the page, where a statement shows the transactions it
 * covers and downloads as a file made from them. A paper still to come says
 * who is due to send it and by when. Each account's own page lists its own.
 */

import { useMemo, useState } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { Under } from "@/components/demos/Under";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { documentLines, type DocumentValues } from "@/lib/demos/family/features";
import { AccountMarked } from "./AccountMark";
import { besidePath } from "./beside";
import { shortDate } from "./money";

const KINDS = [{ value: "all", label: "All" }, { value: "Statement", label: "Statements" }, { value: "Tax slip", label: "Tax slips" }, { value: "Receipt", label: "Receipts" }] as const;
type Kind = (typeof KINDS)[number]["value"];

const COLUMNS: DataTableColumn[] = [
  { key: "name", header: "Document", rowHeader: true, sortable: true, width: "18rem", minWidth: 250, pin: "start", locked: true, cellText: "truncate", render: (row) => {
      const { title, detail } = documentLines(row.values as unknown as DocumentValues);
      return <Under line={detail}>{title}</Under>;
    } },
  { key: "accountName", header: "Account", minWidth: 220, sortable: true, cellText: "truncate", render: (row) => (row.values.account ? <AccountMarked account={String(row.values.account)}>{String(row.values.accountName)}</AccountMarked> : String(row.values.owner)) },
  { key: "issuer", header: "From", minWidth: 170, sortable: true, cellText: "nowrap" },
  { key: "issued", header: "Issued", width: "8rem", minWidth: 120, sortable: true, cellText: "nowrap", render: (row) => shortDate(String(row.values.issued)) },
  { key: "status", header: "Status", width: "8rem", minWidth: 120, render: (row) => <Badge label={row.values.status === "ready" ? "Ready" : "Expected"} variant={row.values.status === "ready" ? "positive" : "neutral"} /> },
];

export function FamilyDocuments() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const { records, error } = useAppRecords<DocumentValues>("documents");
  const [kind, setKind] = useState<Kind>("all");
  useAppControl({ id: "documents.kind", label: "Documents: type", does: "Narrows Documents to statements, tax slips or receipts, or shows all of them.", values: KINDS.map((row) => row.value), value: kind, valueLabel: (value) => KINDS.find((row) => row.value === value)?.label ?? value, set: (next) => setKind(next as Kind) });
  const loading = !records;
  const all = records ?? [];
  const rows = useMemo<DataTableRow[]>(() => (records ?? []).filter((row) => kind === "all" || row.values.kind === kind).map(({ id, values }) => ({ id, values: { ...values } })), [records, kind]);
  const count = (which: Kind) => all.filter((row) => which === "all" || row.values.kind === which).length;
  const latest = [...all].filter((row) => row.values.status === "ready").sort((x, y) => y.values.issued.localeCompare(x.values.issued))[0];
  return (
    <>
      <PageHeader title="Documents" breadcrumbFromBar />
      {error ? <Banner variant="error" title={error} /> : null}
      <Tabs /* reach: control documents.kind */ aria-label="Type of document" fullWidthLine size={size} value={kind} onValueChange={(next) => setKind(next as Kind)} tabs={KINDS.map((row) => ({ ...row, count: count(row.value) }))} />
      <FigureRow label="Key figures">
        <FigureCard label="Documents" caption="Across every account and the tax year" value={String(all.length)} loading={loading} />
        <FigureCard label="Statements" caption="Monthly, or one a quarter for investments" value={String(count("Statement"))} loading={loading} />
        <FigureCard label="Still to come" caption="Tax papers their issuers have not sent yet" value={String(all.filter((row) => row.values.status === "expected").length)} loading={loading} />
        <FigureCard label="Newest" caption={latest ? `${latest.values.name}, ${latest.values.issuer}` : ""} value={latest ? shortDate(latest.values.issued) : ""} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Documents"
        /* A document opens beside the page: what it covers, and its download. */
        rowHref={(row) => besidePath("documents", row.id)}
        defaultSort={{ key: "issued", direction: "desc" }}
        defaultPageSize={25}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search documents" }} />}
      />
    </>
  );
}
