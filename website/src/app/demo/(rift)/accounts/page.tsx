/**
 * /demo/accounts: the Rift demo's Accounts page (RiftDemoAccounts in
 * components/demos/RollupPages.tsx). Its accounts are sample data, so the route is kept
 * out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoAccounts } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Accounts" };

export default function DemoAccountsPage() {
  return <RiftDemoAccounts />;
}
