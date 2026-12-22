'use client';

/**
 * The rows ticked in a table, told to whoever follows them.
 *
 * A table that lets its rows be ticked calls `useTickedRows` with its id, its
 * name and what is ticked now; a chat that follows the reader provides
 * `TickedRowsContext` (rift-ds/chat's ReaderFocusProvider) and hears every
 * table under it, so no host wires one up by hand. Outside a provider the
 * hook does nothing. DataTable calls it; a table of an app's own may too,
 * through rift-ds/chat.
 */
import { createContext, useContext, useEffect, useRef } from 'react';
import { useStableList } from './useStableList';

/** What is ticked in one table. */
export interface TickedRows {
  /** The table's id on the screen: DataTable's `appControlsId`, or its caption as a slug. */
  table: string;
  /** The table's name, as its caption reads. */
  label: string;
  /** The ticked rows' ids; the loaded ones alone when `all` holds more than the page has. */
  ids: readonly string[];
  /** How many rows are ticked. */
  count: number;
  /** Whether that is every row matching the table's search and filters as they stand. */
  all: boolean;
}

/** Hears each table: its ticks now, or null as it leaves the page. `owner` tells two tables apart. */
export type TickedRowsListener = (owner: object, rows: TickedRows | null) => void;

export const TickedRowsContext = createContext<TickedRowsListener | null>(null);

/** Reports a table's ticked rows while it is mounted, whenever they change. Pass null for a table whose rows are not ticked. */
export function useTickedRows(rows: TickedRows | null) {
  const listen = useContext(TickedRowsContext);
  const owner = useRef({});
  const ids = useStableList(rows?.ids ?? NONE, (id) => id);
  const table = rows?.table;
  const label = rows?.label ?? '';
  const count = rows?.count ?? 0;
  const all = rows?.all ?? false;
  useEffect(() => {
    if (listen && table !== undefined) listen(owner.current, { table, label, ids, count, all });
  }, [listen, table, label, ids, count, all]);
  useEffect(() => {
    const key = owner.current;
    return () => listen?.(key, null);
  }, [listen]);
}

const NONE: readonly string[] = [];
