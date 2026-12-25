"use client";

/**
 * The ledger with the page's edits laid on it, which every figure in the Rift
 * demo is worked out from.
 */
import { useMemo } from "react";
import { ledgerRows } from "@/data/order-ledger";
import { layEdits } from "@/lib/demos/rift-catalogue";
import type { OrderEdits } from "@/lib/order-actions";
import { useArrived } from "./arrival";
import { useOrderEdits } from "@/components/demos/orders/orderEdits";

/** The ledger with these edits laid on it: the seeded rows themselves until anything changes. */
export function editedRows(edits: OrderEdits) {
  return layEdits(ledgerRows(), edits);
}

const NO_ROWS: ReturnType<typeof ledgerRows> = [];

/** The ledger with the page's edits laid on it; no rows while the page is arriving (arrival.tsx), when what reads them is drawn loading. */
export function useEditedRows() {
  const { edits } = useOrderEdits();
  const arrived = useArrived();
  return useMemo(() => (arrived ? editedRows(edits) : NO_ROWS), [arrived, edits]);
}
