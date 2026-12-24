/**
 * The logo of a storefront or an account, found from its name alone, for every
 * place that names one: a cell, a fact, a menu, a title. `Marked` sets it beside
 * the words, and `withMarks` gives it to a table's options, so a tag, a filter
 * and a grouped row wear it too. A name that is neither draws nothing.
 */
import type { ReactNode } from "react";
import type { DataTableColumn } from "rift-ds/components/DataTable/DataTable";
import { Stack } from "rift-ds/components/Stack/Stack";
import { DIRECT_SALES, kindOfId, seededRecord, slugOf } from "@/lib/demos/rift-catalogue";
import { AccountMark } from "./AccountMark";
import { Under } from "./Under";
import { StorefrontMark, type MarkSize } from "./StorefrontMark";
import styles from "./BusinessMark.module.css";

/** The mark for a name, the height of a line of text unless it leads a row or a title; null when no storefront or account has it. */
export function markOf(name: string, size: MarkSize = "line"): ReactNode {
  const id = slugOf(name);
  const kind = name === DIRECT_SALES ? "storefronts" : kindOfId(id);
  if (kind === "storefronts") return <StorefrontMark name={name} size={size} />;
  if (kind === "accounts") return <AccountMark institution={String(seededRecord(id)?.institution)} size={size} />;
  return null;
}

/** A name, or the link that holds it, behind its mark, with a quieter line `under` it where one helps. */
export function Marked({ name, children = name, size, under }: { name: string; children?: ReactNode; size?: MarkSize; under?: string }) {
  const mark = markOf(name, size);
  const words = under ? <Under line={under}>{children}</Under> : <span className={size === "row" ? undefined : styles.words}>{children}</span>;
  return mark ? (
    <Stack as="span" direction="row" align="center" gap={size === "row" ? "300" : "200"}>
      {mark}
      {words}
    </Stack>
  ) : under ? (
    words
  ) : (
    children
  );
}

/** A choice of storefronts or accounts, each with its mark; any other choice as it was. */
export const withMark = <O extends { label: string }>(option: O): O => {
  const icon = markOf(option.label);
  return icon ? { ...option, icon } : option;
};

/** Columns whose choices are storefronts or accounts, with their marks. */
export const withMarks = (columns: readonly DataTableColumn[], keys: readonly string[]): DataTableColumn[] =>
  columns.map((column) => (keys.includes(column.key) && column.options ? { ...column, options: column.options.map(withMark) } : column));
