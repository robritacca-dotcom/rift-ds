/** /demo/studio/expenses/[id]: one of Fernwork Studio's expenses and its receipt (StudioExpense in components/demos/studio/StudioDemo.tsx). An id the ledger lacks is a 404. */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { StudioExpense } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Expense ${id}` };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (!studioLedger(utcToday()).expenses.some((row) => row.id === id)) notFound();
  return <StudioExpense id={id} />;
}
