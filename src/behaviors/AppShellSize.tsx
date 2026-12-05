'use client';

import React, { createContext, useContext } from 'react';

/** The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px. */
export type AppShellSize = 'default' | 'compact';

const AppShellSizeContext = createContext<AppShellSize | null>(null);

/**
 * Carries one size to the chrome of an app shell, so the rail, its side
 * panel, the bar above the page and a chat docked beside it are always
 * drawn at the same density. AppLayout provides it from its own `size`;
 * an app that composes AppSidebar, AppToolbar and ChatWidget itself mounts
 * it around them. Each reads it when it is given no `size` of its own,
 * which wins.
 */
export function AppShellSizeProvider({ size, children }: { size: AppShellSize; children?: React.ReactNode }) {
  return <AppShellSizeContext.Provider value={size}>{children}</AppShellSizeContext.Provider>;
}

/**
 * The size to draw at: the component's own `size` prop, else the nearest
 * AppShellSizeProvider's, else `default`.
 */
// The hook shares the provider's private context, so the two live in one module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAppShellSize(override?: AppShellSize): AppShellSize {
  const provided = useContext(AppShellSizeContext);
  return override ?? provided ?? 'default';
}
