"use client";

/**
 * Live context: what is on the reader's screen now, reported by the parts that
 * draw it. A component that shows something an assistant may be asked about
 * calls `useAppContext(id)` while it is mounted (the KPI band, the charts, the
 * orders table), and the app's assistant reads the ids on screen at the moment
 * a message is sent (`useAppContextReader`). So a new page, or a part moved to
 * another page, is known to the assistant the moment it mounts, with no prompt
 * written for it; the app manifest says which part lives on which page
 * (`parts`, `pages[].shows` in engine/manifest.ts), so whatever is not on screen
 * can be named and linked.
 *
 * The values are ids only: what a part shows comes from the app's own data on
 * the server, never from words the browser sends.
 *
 * Borrowed from CopilotKit's useAgentContext; incubated here with the package's
 * shape (the plan's `rift-ds/app`): React only, nothing from the website. Outside
 * a provider the hook does nothing, so a part can register in any host.
 */

import React from "react";

type Registry = {
  /** Counts per id, so two mounts of one part (Home's summary beside a dashboard) unmount cleanly. */
  counts: Map<string, number>;
};

const AppContext = React.createContext<Registry | null>(null);

export function AppContextProvider({ children }: { children: React.ReactNode }) {
  const registry = React.useMemo<Registry>(() => ({ counts: new Map() }), []);
  return <AppContext.Provider value={registry}>{children}</AppContext.Provider>;
}

/** Reports a part as on screen while the calling component is mounted. Pass null to report nothing. */
export function useAppContext(id: string | null) {
  const registry = React.useContext(AppContext);
  React.useEffect(() => {
    if (!registry || !id) return;
    registry.counts.set(id, (registry.counts.get(id) ?? 0) + 1);
    return () => {
      const left = (registry.counts.get(id) ?? 1) - 1;
      if (left > 0) registry.counts.set(id, left);
      else registry.counts.delete(id);
    };
  }, [registry, id]);
}

/** A reader of the ids on screen now, for the request a message sends. Null outside a provider. */
export function useAppContextReader(): (() => string[]) | null {
  const registry = React.useContext(AppContext);
  return React.useMemo(() => (registry ? () => [...registry.counts.keys()].sort() : null), [registry]);
}
