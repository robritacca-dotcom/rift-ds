"use client";

/**
 * The way between the demos, in each one's rail: the one thing the demos know
 * of each other. Each is its own app, with its own records, its own routes and
 * its own assistant's tools, so switching is going to another app. A demo that
 * is added or removed is a row here.
 */

import { useRouter } from "next/navigation";
import type { EntitySwitcherProps } from "rift-ds/components/EntitySwitcher/EntitySwitcher";

const DEMO_ROWS = [
  { id: "shop", name: "Shop", description: "A small business", icon: "storefront", href: "/demo/dashboard" },
  { id: "family", name: "Family", description: "A family's bank", icon: "savings", href: "/demo/family" },
  { id: "hospital", name: "Hospital", description: "An emergency department", icon: "emergency", href: "/demo/hospital" },
] as const;

export type DemoRowId = (typeof DEMO_ROWS)[number]["id"];

/** The rail's switcher for the demo in front. */
export function useDemoSwitcher(current: DemoRowId): EntitySwitcherProps {
  const router = useRouter();
  return {
    switcherLabel: "Switch demo",
    value: current,
    items: DEMO_ROWS.map(({ id, name, description, icon }) => ({ id, name, description, icon })),
    onValueChange: (id) => {
      const row = DEMO_ROWS.find((demo) => demo.id === id);
      if (row && row.id !== current) router.push(row.href);
    },
  };
}
