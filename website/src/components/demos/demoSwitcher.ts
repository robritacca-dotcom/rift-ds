"use client";

/**
 * The way between the demos, in each one's rail: the one thing the demos know
 * of each other. Each is its own app, with its own records, its own routes and
 * its own assistant's tools, so switching is going to another app. A demo that
 * is added or removed is a row here, with a fill of its own so the demos read
 * apart in the rail, and a theme of its own in BRAND_SCOPES (lib/theme/brand).
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { enterBrandScope } from "@/lib/theme/brand";
import type { EntitySwitcherProps } from "rift-ds/components/EntitySwitcher/EntitySwitcher";

/* Under each name, whose it is: the hospital's name (HOSPITAL_NAME in the hospital ledger) and the family's (the
   Bennetts of the family ledger), written here rather than imported, so no demo's page carries another demo's ledger.
   The Shop's business is named here and nowhere else yet: Morgan Supply, after its owner, Alex Morgan. */
export const DEMO_ROWS = [
  { id: "shop", name: "Shop", description: "Morgan Supply", icon: "storefront", fill: 5, href: "/demo/dashboard" },
  { id: "family", name: "Family bank", description: "The Bennetts", icon: "savings", fill: 4, href: "/demo/family" },
  { id: "hospital", name: "Hospital", description: "Harbourview General", icon: "emergency", fill: 1, href: "/demo/hospital" },
] as const;

export type DemoRowId = (typeof DEMO_ROWS)[number]["id"];

/** The rail's switcher for the demo in front. */
export function useDemoSwitcher(current: DemoRowId): EntitySwitcherProps {
  const router = useRouter();
  /* Each demo opens on a theme of its own and keeps its own pick (lib/theme/brand owns which). */
  useEffect(() => enterBrandScope(current), [current]);
  return {
    switcherLabel: "Switch demo",
    value: current,
    items: DEMO_ROWS.map(({ id, name, description, icon, fill }) => ({ id, name, description, icon, fill })),
    onValueChange: (id) => {
      const row = DEMO_ROWS.find((demo) => demo.id === id);
      if (row && row.id !== current) router.push(row.href);
    },
  };
}
