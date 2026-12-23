"use client";

import NextLink from "next/link";
import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Table } from "rift-ds/components/Table/Table";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Input } from "rift-ds/components/Input/Input";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/* ============================================
   SHARED TABLE DATA
   ============================================ */

const basicColumns = [
  { key: "name", header: "Name", width: "30%" },
  { key: "role", header: "Role", width: "30%" },
  { key: "email", header: "Email" },
];

const basicRows = [
  { id: "1", cells: { name: "Alice Chen", role: "Designer", email: "alice@example.com" } },
  { id: "2", cells: { name: "Bob Rivera", role: "Engineer", email: "bob@example.com" } },
  { id: "3", cells: { name: "Carol Osei", role: "Product Manager", email: "carol@example.com" } },
  { id: "4", cells: { name: "Dan Petrov", role: "Data Analyst", email: "dan@example.com" } },
];

/* The pinned column demo: more months than the page is wide. */
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthColumns = [
  { key: "line", header: "Line", rowHeader: true, width: "160px" },
  ...months.map((month) => ({ key: month, header: month, align: "end" as const, width: "110px" })),
];
const monthRows = ["Sales", "Costs", "Profit"].map((line, at) => ({
  id: line,
  variant: line === "Profit" ? ("total" as const) : ("default" as const),
  cells: { line, ...Object.fromEntries(months.map((month, index) => [month, `$${([12, 7, 5][at] * 100 + index * [60, 25, 35][at]).toLocaleString("en-US")}`])) },
}));

/* The outer control demo: a checkbox per row, its selection held here so
   selected rows show the tint and two together meet at a seam. */
function OuterControlDemo() {
  const [selected, setSelected] = React.useState<string[]>(["2", "3"]);
  const toggle = (id: string) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  const all = selected.length === basicRows.length;
  return (
    <Table
      frameless
      outerControl
      columns={[
        {
          key: "select",
          header: (
            <Checkbox
              size="compact"
              aria-label="Select all"
              checked={all}
              indeterminate={selected.length > 0 && !all}
              onCheckedChange={() => setSelected(all ? [] : basicRows.map((row) => row.id))}
            />
          ),
        },
        ...basicColumns,
      ]}
      rows={basicRows.map((row) => ({
        ...row,
        selected: selected.includes(row.id),
        cells: {
          ...row.cells,
          select: (
            <Checkbox
              size="compact"
              aria-label={`Select ${row.cells.name}`}
              checked={selected.includes(row.id)}
              onCheckedChange={() => toggle(row.id)}
            />
          ),
        },
      }))}
    />
  );
}

export default function TablePage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Table</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-table--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Structured data in rows and columns
        </p>
        <p className={styles.introBody}>
          Cells are flexible and can hold text, icons, form inputs, or action buttons. Supports striped rows for readability and a compact size for denser layouts.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.tableWrapper}>
          <Table columns={basicColumns} rows={basicRows} bordered />
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.tableWrapper}>
          <Table columns={basicColumns} rows={basicRows} size="compact" bordered />
        </div>
      </section>

      {/* Row links */}
      <section className={styles.section}>
        <SectionTitle title="Row links" />
        <p className={styles.introBody}>
          With <code>rowLinks</code> a press anywhere on a row follows the link its first cell holds. The link stays the row&apos;s one tab stop.
        </p>
        <div className={styles.tableWrapper}>
          <Table
            rowLinks
            bordered
            columns={[
              { key: "page", header: "Page", rowHeader: true },
              { key: "about", header: "What it covers" },
            ]}
            rows={[
              { id: "data-table", cells: { page: <NextLink href="/components/data-table">DataTable</NextLink>, about: "Sorting, filters and selection" } },
              { id: "breadcrumb", cells: { page: <NextLink href="/components/breadcrumb">Breadcrumb</NextLink>, about: "The way back up" } },
            ]}
          />
        </div>
      </section>

      {/* Pinned first column */}
      <section className={styles.section}>
        <SectionTitle title="Pinned first column" />
        <p className={styles.introBody}>
          With <code>pinFirstColumn</code> a bordered or frameless table holds its first column while the rest scroll under it, so a row never loses its name. Add <code>stickyToPage</code> for a statement longer than the screen: its header holds at the top of the page and the totals it ends with at the bottom.
        </p>
        <div className={styles.tableWrapper}>
          <Table bordered pinFirstColumn columns={monthColumns} rows={monthRows} />
        </div>
      </section>

      {/* Striped */}
      <section className={styles.section}>
        <SectionTitle title="Striped" />
        <div className={styles.tableWrapper}>
          <Table columns={basicColumns} rows={basicRows} striped bordered />
        </div>
      </section>

      {/* Frameless */}
      <section className={styles.section}>
        <SectionTitle title="Frameless" />
        <div>
          <Table columns={basicColumns} rows={basicRows} frameless />
          <p className={styles.kitNote}>
            No outline, header band or column dividers: the first and last columns line up with the page, and a hovered row lifts into a raised tile that reaches past them. The page needs a little room on both sides for that reach.
          </p>
        </div>
      </section>

      {/* Outer control */}
      <section className={styles.section}>
        <SectionTitle title="Outer control" />
        <div>
          <div className={styles.outerRoom}>
            <OuterControlDemo />
          </div>
          <p className={styles.kitNote}>
            With <code>outerControl</code>, a frameless table’s first column holds the row’s control, a checkbox here or a drag grip, inside the start of the tile. It shows on hover, on focus and while any row is selected.
          </p>
        </div>
      </section>

      {/* With icons */}
      <section className={styles.section}>
        <SectionTitle title="With icons" />
        <div className={styles.tableWrapper}>
          <Table
            bordered
            columns={[
              { key: "name", header: "Name", width: "35%" },
              { key: "department", header: "Department", width: "30%" },
              { key: "status", header: "Status", align: "center" },
            ]}
            rows={[
              {
                id: "1",
                cells: {
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Alice Chen
                    </span>
                  ),
                  department: "Design",
                  status: <span className="material-symbols-rounded" style={{ color: "var(--color-status-positive-icon)" }}>check_circle</span>,
                },
              },
              {
                id: "2",
                cells: {
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Bob Rivera
                    </span>
                  ),
                  department: "Engineering",
                  status: <span className="material-symbols-rounded" style={{ color: "var(--color-status-positive-icon)" }}>check_circle</span>,
                },
              },
              {
                id: "3",
                cells: {
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Carol Osei
                    </span>
                  ),
                  department: "Product",
                  status: <span className="material-symbols-rounded" style={{ color: "var(--color-status-error-icon)" }}>cancel</span>,
                },
              },
            ]}
          />
        </div>
      </section>

      {/* With controls */}
      <section className={styles.section}>
        <SectionTitle title="With controls" />
        <div className={styles.tableWrapper}>
          <Table
            bordered
            columns={[
              { key: "select", header: "", width: "48px", align: "center" },
              { key: "name", header: "Name", width: "25%" },
              { key: "role", header: "Role", width: "20%" },
              { key: "email", header: "Email" },
              { key: "actions", header: "Actions", align: "end" },
            ]}
            rows={[
              {
                id: "1",
                cells: {
                  select: <Checkbox checked aria-label="Select Alice" />,
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Alice Chen
                    </span>
                  ),
                  role: "Designer",
                  email: "alice@example.com",
                  actions: (
                    <span style={{ display: "inline-flex", gap: "4px" }}>
                      <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
                      <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
                    </span>
                  ),
                },
              },
              {
                id: "2",
                cells: {
                  select: <Checkbox aria-label="Select Bob" />,
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Bob Rivera
                    </span>
                  ),
                  role: "Engineer",
                  email: "bob@example.com",
                  actions: (
                    <span style={{ display: "inline-flex", gap: "4px" }}>
                      <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
                      <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
                    </span>
                  ),
                },
              },
              {
                id: "3",
                cells: {
                  select: <Checkbox aria-label="Select Carol" />,
                  name: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span className="material-symbols-rounded">person</span>
                      Carol Osei
                    </span>
                  ),
                  role: "Product Manager",
                  email: "carol@example.com",
                  actions: (
                    <span style={{ display: "inline-flex", gap: "8px" }}>
                      <Button label="Invite" variant="secondary" size="compact" />
                    </span>
                  ),
                },
              },
            ]}
          />
        </div>
      </section>

      {/* With inputs */}
      <section className={styles.section}>
        <SectionTitle title="With inputs" />
        <div className={styles.tableWrapper}>
          <Table
            bordered
            columns={[
              { key: "setting", header: "Setting", width: "30%" },
              { key: "value", header: "Value" },
            ]}
            rows={[
              {
                id: "1",
                cells: {
                  setting: "Display name",
                  value: <Input placeholder="Enter name" value="Alice Chen" size="compact" />,
                },
              },
              {
                id: "2",
                cells: {
                  setting: "Email address",
                  value: <Input placeholder="Enter email" value="alice@example.com" type="email" size="compact" />,
                },
              },
              {
                id: "3",
                cells: {
                  setting: "Location",
                  value: <Input placeholder="Enter city" size="compact" />,
                },
              },
            ]}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Code columns" />
        <div className={styles.kitDemo}>
          <Table
            bordered
            size="compact"
            caption="Props"
            columns={[
              { key: "prop", header: "Prop", mono: true, width: "24%", rowHeader: true },
              { key: "type", header: "Type", mono: true, width: "32%" },
              { key: "description", header: "Description" },
            ]}
            rows={[
              { id: "items", cells: { prop: "items", type: "SideNavEntry[]", description: "Navigation tree to render." } },
              { id: "size", cells: { prop: "size", type: "'default' | 'compact'", description: "Row density." } },
              { id: "change", cells: { prop: "onExpandedChange", type: "(expandedIds: string[]) => void", description: "Fires with the new list of expanded ids." } },
            ]}
          />
          <p className={styles.kitNote}>
            A <code>mono</code> column sets its cells in the code face and wraps long values inside the column, for a reference table of props, types and tokens.
          </p>
        </div>
      </section>

      <ComponentInstallStrip slug="table" />
    </div>
  );
}
