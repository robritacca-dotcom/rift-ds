'use client';

/**
 * The page of the app a path is on, from the pages the app declared
 * (`defineApp`'s features and `pages`), and that page as the chat composer's
 * context: the note that says what the next message is about. A host hands
 * `useAppChatContext(pathname)` to its ChatWidget or ChatLauncher as `context`
 * and writes no page names of its own; what the reader points at
 * (ReaderFocusProvider) still stands over it.
 */
import { useMemo } from 'react';
import { useApp } from './AppProvider';
import type { AppState } from './server';

type Page = AppState['pages'][number];

/** The declared page a path sits on: the one whose own path is the longest start of it. Null for none, and while the app loads. */
export function pageAt(pages: readonly Page[] | undefined, path: string | null | undefined): Page | null {
  if (!pages || !path) return null;
  const [bare] = path.split('?');
  return [...pages].filter((page) => bare === page.path || bare.startsWith(`${page.path === '/' ? '' : page.path}/`)).sort((a, b) => b.path.length - a.path.length)[0] ?? null;
}

/** The page of the app the person is on, given the path from your router. */
export function useAppPage(path: string | null | undefined): Page | null {
  const { state } = useApp();
  return useMemo(() => pageAt(state?.pages, path), [state?.pages, path]);
}

/** The chat composer's context for the page the person is on: pass it to the chat as `context`. Null while there is no page to name. */
export function useAppChatContext(path: string | null | undefined): { label: string; icon?: string } | null {
  const page = useAppPage(path);
  return useMemo(() => (page ? { label: page.label, ...(page.icon ? { icon: page.icon } : {}) } : null), [page]);
}
