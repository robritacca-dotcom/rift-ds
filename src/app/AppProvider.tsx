'use client';

/**
 * The page's hooks onto its app. They need no provider: with none, they share one
 * connection to `/api/app`. `AppProvider` is for an app mounted somewhere else,
 * or one run in the browser (a preview, a story).
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { connectApp, type AppConnection } from './connection';
import type { ActionRecord } from './define';
import type { AppState } from './server';
import type { RecordsChanged } from './store';

const ConnectionContext = createContext<AppConnection | null>(null);
let shared: AppConnection | null = null;

export interface AppProviderProps {
  /** The connection its pages read. Make it once, outside the component. */
  connection: AppConnection;
  children: ReactNode;
}

/** Gives the pages and the chat under it one connection in place of the shared one. */
export function AppProvider({ connection, children }: AppProviderProps) {
  return <ConnectionContext.Provider value={connection}>{children}</ConnectionContext.Provider>;
}

/** The connection itself, for a call a hook does not cover. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppConnection(): AppConnection {
  const given = useContext(ConnectionContext);
  return given ?? (shared ??= connectApp());
}

/** How often a page with an agent connected looks for what the agent did. */
const AGENT_POLL_MS = 4000;
const nothing = () => null;

/** The app's state, kept current: permissions, the activity log, and what is waiting. `state` is null until the first read. */
// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppConnection & { state: AppState | null; error: string | null } {
  const connection = useAppConnection();
  const state = useSyncExternalStore(connection.subscribe, connection.getState, nothing);
  const error = useSyncExternalStore(connection.subscribe, connection.getError, nothing);
  const agents = Boolean(state?.agents.some((agent) => agent.status === 'connected'));
  useEffect(() => {
    if (!connection.getState()) void connection.refresh();
    const back = () => {
      if (document.visibilityState === 'visible') void connection.refresh();
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [connection]);
  useEffect(() => {
    if (!agents) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void connection.refresh();
    }, AGENT_POLL_MS);
    return () => clearInterval(timer);
  }, [connection, agents]);
  return { ...connection, state, error };
}

const zero = () => 0;

/**
 * How the person's records differ from where everyone's start, by kind, read again whenever a change lands: for a page that holds the starting records itself and lays these over them, so it never fetches them all (`createOverlayData` on the server). Null until first read.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppChanged(): { changed: Record<string, RecordsChanged> | null; error: string | null } {
  const connection = useAppConnection();
  const version = useSyncExternalStore(connection.subscribe, connection.getVersion, zero);
  const [held, setHeld] = useState<{ changed: Record<string, RecordsChanged> | null; error: string | null }>({ changed: null, error: null });
  useEffect(() => {
    let current = true;
    connection.changed().then(
      (changed) => {
        if (current) setHeld({ changed, error: null });
      },
      (failure: unknown) => {
        if (current) setHeld((was) => ({ changed: was.changed, error: failure instanceof Error ? failure.message : 'These could not be read.' }));
      }
    );
    return () => {
      current = false;
    };
  }, [connection, version]);
  return held;
}

/** Every record of a kind the person may see, read again after each change. `records` is null until the first read. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppRecords<Values = Record<string, unknown>>(kind: string): { records: readonly ActionRecord<Values>[] | null; error: string | null; refresh: () => void } {
  const connection = useAppConnection();
  const version = useSyncExternalStore(connection.subscribe, connection.getVersion, zero);
  const [asked, setAsked] = useState(0);
  const lastAsked = useRef(0);
  const [held, setHeld] = useState<{ kind: string; records: readonly ActionRecord<Values>[] | null; error: string | null }>({ kind, records: null, error: null });
  useEffect(() => {
    let current = true;
    /* Asked again by the caller (`refresh`), it reads afresh; otherwise it shares the page's one read of this kind. */
    connection.records(kind, { fresh: asked !== lastAsked.current }).then(
      (records) => {
        if (current) setHeld({ kind, records: records as readonly ActionRecord<Values>[], error: null });
      },
      (failure: unknown) => {
        if (current) setHeld((was) => ({ kind, records: was.kind === kind ? was.records : null, error: failure instanceof Error ? failure.message : 'These could not be read.' }));
      }
    );
    lastAsked.current = asked;
    return () => {
      current = false;
    };
  }, [connection, kind, version, asked]);
  const refresh = useCallback(() => setAsked((count) => count + 1), []);
  return { records: held.kind === kind ? held.records : null, error: held.error, refresh };
}

/** Runs for each change that lands, whoever made it: the page, the assistant, or an agent. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppChange(listener: Parameters<AppConnection['onChange']>[0]): void {
  const connection = useAppConnection();
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => connection.onChange((entry) => latest.current(entry)), [connection]);
}
