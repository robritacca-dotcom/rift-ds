/**
 * A page's connection to its app: one shared state (permissions, the log, what
 * is waiting) and the calls that change it. The cards in the chat, the
 * Permissions and Activity pages and an action's own button all read the one
 * connection, so an answer pressed in the chat is on the Permissions page at once.
 *
 * It talks to the route at `/api/app`. Given a server instead, it runs the same
 * thing in the browser with no route at all, which is how a preview, a story or a
 * demo shows the real behaviour.
 */

import { browserTimeZone, timeZoneHeader, wantTimeZone } from '../behaviors/timeZone';
import type { ActionPermission } from '../chat/permissions';
import type { ActionRecord } from './define';
import type { AppActionForm, AppActor, AppLogEntry, AppPreview, AppServer, AppState, NothingToChange } from './server';
import type { ParamValues } from './params';
import type { AppPerson, RecordsChanged } from './store';

/** Where the app's route is mounted. */
export const APP_ENDPOINT = '/api/app';

export interface AppConnection {
  /** The state as last read, null before the first read. */
  getState: () => AppState | null;
  /** Why the last read failed, or null. */
  getError: () => string | null;
  /** Runs when the state, the records or an error changes. */
  subscribe: (listener: () => void) => () => void;
  /** Runs for each change and undo that reaches the log from now on, whoever made it. */
  onChange: (listener: (entry: AppLogEntry) => void) => () => void;
  refresh: () => Promise<void>;
  records: (kind: string) => Promise<readonly ActionRecord[]>;
  /** How the person's records differ from where everyone's start, by kind, for a page that holds the starting records itself (`createOverlayData` on the server). */
  changed: () => Promise<Record<string, RecordsChanged>>;
  /** Moves on whenever the records may have changed. */
  getVersion: () => number;
  form: (action: string, ids?: readonly string[]) => Promise<AppActionForm>;
  /** Works a change out and writes nothing. `scripted`: asked for by a chat playing a script, so it is held to what the assistant may do. */
  preview: (action: string, ids?: readonly string[], params?: ParamValues, options?: { scripted?: boolean; /** The id the change goes by, a UUID the page made, where it must find the change again in the log. */ id?: string }) => Promise<AppPreview | NothingToChange>;
  /** Several changes as they stand, by id: the ones still kept. For a page reading what each line of its log changed. */
  lookMany: (previews: readonly string[]) => Promise<AppPreview[]>;
  /** A change as it was last seen here, without asking the server. */
  peek: (preview: string) => AppPreview | undefined;
  look: (preview: string) => Promise<AppPreview>;
  answer: (preview: string, answer: 'once' | 'always' | 'no') => Promise<AppPreview>;
  confirm: (preview: string) => Promise<AppPreview>;
  dismiss: (preview: string) => Promise<AppPreview>;
  undo: (entry: string) => Promise<AppLogEntry>;
  /** Sets what one actor may do, for one action or several at once: the assistant, or a connected agent by its id. */
  setPermission: (action: string | readonly string[], permission: ActionPermission, actor?: AppActor) => Promise<void>;
  /** Puts every setting of one actor back to where it starts. */
  resetPermissions: (actor?: AppActor) => Promise<void>;
  /** Connects an outside agent and returns its key, shown once. With `agent`, connects a disconnected one again. */
  connectAgent: (name: string, options?: { kind?: string; agent?: string }) => Promise<{ key: string; id: string }>;
  /** Tells the server where the person is and what is on their screen, for an outside agent to read. */
  reportScreen: (path: string | null, controls: readonly unknown[]) => Promise<void>;
  /** Tells the server the page did what an agent asked it to show. */
  shown: (show: string) => Promise<void>;
  /** Ends its access at once, and keeps it on the list as disconnected. */
  disconnectAgent: (id: string) => Promise<void>;
  /** Takes it off the list, its access with it. */
  removeAgent: (id: string) => Promise<void>;
}

/** A call that failed, in words to show. */
export class AppCallError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AppCallError';
    this.code = code;
  }
}

type Call = (body: Record<string, unknown>) => Promise<unknown>;

async function readReply(response: Response): Promise<unknown> {
  const body = (await response.json().catch(() => null)) as { error?: string; code?: string } | null;
  if (!response.ok || body === null) throw new AppCallError(body?.code ?? 'failed', body?.error ?? 'The app did not answer. Try again.');
  return body;
}

/** Connects to the app's route, or to a server run in this browser. */
export function connectApp(source: string | { server: AppServer; person: AppPerson } = APP_ENDPOINT): AppConnection {
  const local = typeof source === 'string' ? null : source;
  const endpoint = typeof source === 'string' ? source : '';
  if (!local) wantTimeZone();
  /* Run in the browser, the server is told the zone it would have been sent. */
  const localPerson = (): AppPerson => ({ ...local!.person, timeZone: local!.person.timeZone ?? browserTimeZone() });

  const post: Call = local
    ? async (body) => {
        /* The route itself, with no network under it, so a preview and a real app run the same code. */
        const { createAppHandler } = await import('./route');
        const own = { ...local.server, whoIs: async () => localPerson() };
        return readReply(await createAppHandler(own)(new Request('http://app.local/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })));
      }
    : async (body) => {
        let response: Response;
        try {
          response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...timeZoneHeader(endpoint) }, body: JSON.stringify(body) });
        } catch {
          throw new AppCallError('offline', 'The app could not be reached. Check your connection and try again.');
        }
        return readReply(response);
      };
  const readState = async (): Promise<AppState> => (local ? local.server.state(localPerson()) : ((await readReply(await fetch(endpoint, { cache: 'no-store', headers: timeZoneHeader(endpoint) }))) as AppState));

  let state: AppState | null = null;
  let error: string | null = null;
  let version = 0;
  const previews = new Map<string, AppPreview>();
  const listeners = new Set<() => void>();
  const changeListeners = new Set<(entry: AppLogEntry) => void>();
  const tell = () => listeners.forEach((listener) => listener());

  const take = (next: AppState) => {
    const known = state && new Set(state.log.map((entry) => entry.id));
    const fresh = known ? next.log.filter((entry) => !known.has(entry.id)) : [];
    /* Read again and nothing moved: nobody draws again. */
    if (state && !error && JSON.stringify(state) === JSON.stringify(next)) return;
    state = next;
    error = null;
    if (fresh.length) version += 1;
    tell();
    for (const entry of [...fresh].reverse()) changeListeners.forEach((listener) => listener(entry));
  };
  let reading: Promise<void> | null = null;
  const refresh = () =>
    (reading ??= readState()
      .then(take, (failure: unknown) => {
        error = failure instanceof Error ? failure.message : 'The app could not be read.';
        tell();
      })
      .finally(() => {
        reading = null;
      }));

  const keep = (value: unknown) => {
    const preview = value as AppPreview;
    previews.set(preview.id, preview);
    tell();
    return preview;
  };
  /* A read begun before a change would answer with how things were, so the one after it is its own. */
  const settle = async () => {
    await reading;
    await refresh();
  };
  const change = async (body: Record<string, unknown>) => {
    try {
      return keep(await post(body));
    } finally {
      /* A refused call is read again too: what was waiting may be stale, blocked or gone. */
      await settle();
    }
  };

  return {
    getState: () => state,
    getError: () => error,
    getVersion: () => version,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onChange: (listener) => {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },
    refresh,
    records: async (kind) => {
      if (local) {
        const entity = local.server.app.entity(kind);
        return (await local.server.read(localPerson(), kind)).map((record) => ({ ...record, ...(entity ? { name: entity.name(record.values, record.id) } : {}) }));
      }
      const body = (await readReply(await fetch(`${endpoint}?records=${encodeURIComponent(kind)}`, { cache: 'no-store', headers: timeZoneHeader(endpoint) }))) as { records: ActionRecord[] };
      return body.records;
    },
    changed: async () => {
      if (local) {
        if (!local.server.changed) throw new AppCallError('not-found', 'These records are not kept as changes to a starting set.');
        return local.server.changed(localPerson());
      }
      return ((await readReply(await fetch(`${endpoint}?changed`, { cache: 'no-store', headers: timeZoneHeader(endpoint) }))) as { changed: Record<string, RecordsChanged> }).changed;
    },
    form: async (action, ids = []) => (await post({ op: 'form', action, ids })) as AppActionForm,
    preview: async (action, ids = [], params = {}, options = {}) => {
      const made = (await post({ op: 'preview', action, ids, params, ...(options.scripted ? { scripted: true } : {}), ...(options.id ? { id: options.id } : {}) })) as AppPreview | NothingToChange;
      if (!('nothing' in made)) previews.set(made.id, made);
      return made;
    },
    peek: (preview) => previews.get(preview),
    look: async (preview) => keep(await post({ op: 'look', preview })),
    lookMany: async (asked) => (asked.length ? ((await post({ op: 'look', previews: asked })) as { previews: AppPreview[] }).previews : []),
    answer: (preview, answer) => change({ op: 'answer', preview, answer }),
    confirm: (preview) => change({ op: 'confirm', preview }),
    dismiss: (preview) => change({ op: 'dismiss', preview }),
    undo: async (entry) => {
      const line = (await post({ op: 'undo', entry })) as AppLogEntry;
      const held = previews.get(entry);
      if (held) previews.set(entry, { ...held, status: 'undone' });
      await settle();
      return line;
    },
    setPermission: async (action, permission, actor = 'assistant') => take((await post({ op: 'permission', action, permission, actor })) as AppState),
    resetPermissions: async (actor = 'assistant') => take((await post({ op: 'reset-permissions', actor })) as AppState),
    connectAgent: async (name, options = {}) => {
      const made = (await post({ op: 'connect', name, ...options })) as { key: string; id: string };
      await settle();
      return made;
    },
    reportScreen: async (path, controls) => void (await post({ op: 'screen', path: path ?? '', controls })),
    shown: async (show) => void (await post({ op: 'shown', show })),
    disconnectAgent: async (agent) => take((await post({ op: 'disconnect', agent })) as AppState),
    removeAgent: async (agent) => take((await post({ op: 'remove', agent })) as AppState),
  };
}
