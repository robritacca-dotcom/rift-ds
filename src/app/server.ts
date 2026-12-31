/**
 * An app's server half, worked out from its definition (define.ts). It is the
 * one path every change takes, whoever asks for it: the person on the page, the
 * app's own assistant, or an outside agent over MCP.
 *
 *   preview   works out the change and keeps it. Nothing is written.
 *   answer    the person says whether an agent goes ahead. It never lifts a block: `setPermission` does.
 *   confirm   writes exactly what the preview held, once, and logs it.
 *   settle    does that at once, where the person always allows the action.
 *   undo      writes the same change turned round, and logs that.
 *
 * What it promises:
 * - **Nothing from the browser is believed but an id.** The preview, the
 *   permission and the log live in the store; a request only names a preview.
 * - **Permission is checked where the change is made.** `nextActionStep` runs
 *   again inside `confirm`, so a card nobody saw protects the same.
 * - **A change happens once.** A repeated `confirm` or `undo` returns the first
 *   one's result. Two at the same moment make one change.
 * - **What was shown is what is written.** A record that moved since the preview
 *   refuses the change rather than writing over it.
 * - **No change without its line.** Making the change and writing the log are one
 *   function, and an undo is a line of its own.
 *
 * Web standard and free of dependencies: it runs on a server, at the edge, and
 * (over a memory store) in a browser, which is how a preview shows the real thing.
 */

import { TIME_ZONE_HEADER, dayIn, knownTimeZone } from '../behaviors/timeZone';
import type { SentReaderFocusState } from '../chat/readerFocusContext';
import { actionBlockedBy, nextActionStep, permissionOf, startingPermission, type ActionLogEntry, type ActionPermission, type ActionPermissions, type ActionStep } from '../chat/permissions';
import { nameOf, paramsFor, planChange, planReads, reverseChanges, startingParams, sameValue, type ActionRecord, type AppAction, type AppDefinition, type ChangeAsk, type ChangeFact, type RecordChange, type RecordValues } from './define';
import type { ParamKind, ParamSpec, ParamValues } from './params';
import { ASSISTANT_RULES, appGuide, appTools, requestLines, type AppControlReading, type AppTool } from './tools';
import { packChanges, unpackChanges, type PackedChanges } from './pack';
import type { AppData, AppPerson, AppStore, RecordsChanged, WriteContext } from './store';

export { createAppPairing, type AppPairing, type AppPairingOptions } from './pairing';
export { createMemoryData, createMemoryStore, createOverlayData, type AppData, type AppPerson, type AppStore, type MemoryOptions, type OverlayOptions, type OverlaySeed, type RecordsChanged, type WriteContext } from './store';
export { createAppHandler, type AppHandlerOptions } from './route';
export { createAppMcpHandler, type AppMcpHandlerOptions } from './mcp';
export { ASSISTANT_RULES, MAX_CONTROL_VALUE, appGuide, appTools, controlLines, placeOf, requestLines, sanitiseControls, type AppControlReading, type AppChartRows, type AppQuestion, type AppReceipt, type AppRecordCard, type AppTool, type AppToolResult } from './tools';

/** Whose permissions: the app's own assistant, or one connected agent by its id. Each has its own. */
export type AppActor = 'assistant' | (string & {});
const HOST = 'assistant';
/** An outside agent making a request: the connection it came through, and the name it goes by. */
export interface AgentIdentity {
  id: string;
  name: string;
}
/** Through what a change is asked for. */
export type ChangeSource = ActionLogEntry['source'];

/** A change that could not be made, in words for a person or a model. */
export class AppError extends Error {
  readonly code: 'not-found' | 'invalid' | 'blocked' | 'permission' | 'stale' | 'busy' | 'closed' | 'irreversible' | 'signed-out';
  /** What is left to ask the person for, when that is all that stopped a change. */
  readonly ask?: ChangeAsk;
  constructor(code: AppError['code'], message: string, ask?: ChangeAsk) {
    super(message);
    if (ask) this.ask = ask;
    this.name = 'AppError';
    this.code = code;
  }
}

/** A preview as the store keeps it. */
interface HeldPreview {
  id: string;
  person: string;
  source: ChangeSource;
  client?: string;
  /** The connection of the agent that asked, by id. */
  agent?: string;
  action: string;
  ids: string[];
  params: ParamValues;
  skipped: Record<string, number>;
  title: string;
  done: string;
  effect?: string;
  facts: ChangeFact[];
  changes: RecordChange[];
  at: string;
  answer?: 'once' | 'always' | 'no';
  dismissed?: boolean;
  /** Several changes made together, in order, under one answer: each worked out over the records as the ones before it leave them. `action`, `ids` and `params` are then the first one's, and `changes` what they come to together. */
  steps?: HeldStep[];
  /** The other actions whose work it does with the values it was given, whose permissions it goes by too. */
  uses?: string[];
  /** What the assistant asks to be allowed, in the action's own words. */
  ask?: string;
  /** Writing has begun, so a retry after a crash looks for what it left. */
  started?: boolean;
  /** An agent asked to make it and is waiting on the person. */
  asked?: boolean;
}

/** A preview as it sits in the store: its records packed. One kept before packing holds plain lists, and reads the same. */
type StoredPreview = Omit<HeldPreview, 'changes' | 'steps'> & { changes: PackedChanges | RecordChange[]; steps?: (Omit<HeldStep, 'changes'> & { changes: PackedChanges | RecordChange[] })[] };
const thawed = (kept: StoredPreview | null): HeldPreview | null => {
  if (!kept) return null;
  const { steps, changes, ...rest } = kept;
  return { ...rest, changes: unpackChanges(changes), ...(steps ? { steps: steps.map((step) => ({ ...step, changes: unpackChanges(step.changes) })) } : {}) };
};

/** One change of several held together. */
interface HeldStep {
  action: string;
  ids: string[];
  params: ParamValues;
  title: string;
  done: string;
  facts: ChangeFact[];
  changes: RecordChange[];
  uses?: string[];
}

/** A log line as the store keeps it: what a reader sees, and what an undo needs. */
interface HeldEntry extends ActionLogEntry {
  /** Every action a line of several changes made, in order. */
  actions?: string[];
  team: string;
  /** Only on a line kept before the log was split: a line's records are kept apart from it now (`keys.changes`), read by its undo alone. */
  changes?: RecordChange[];
  params: ParamValues;
  undoes?: string;
  kept?: number;
  /** Where what it made or changed could be seen when it was made. */
  opens?: AppPreview['opens'];
}

/** A log line as a page reads it. */
export interface AppLogEntry extends ActionLogEntry {
  /** The feature it changed. */
  category: string;
  /** Whether it can still be undone. */
  undoable: boolean;
  /** The line it took back, on an undo. */
  undoes?: string;
  /** On an undo that took back part of a change: how many fields or records it left as they were, because they had been changed again since. */
  kept?: number;
  /** Where what it made or changed can be seen, as its card's way there has it: the notice of the change offers it. Gone once the change is undone. */
  opens?: AppPreview['opens'];
}

/** A change waiting on the person, as a card draws it. */
export interface AppPreview {
  id: string;
  action: string;
  label: string;
  icon: string;
  destructive: boolean;
  source: ChangeSource;
  client?: string;
  /** The connection of the agent that asked, by id. */
  agent?: string;
  /** What comes next: the person is asked first, confirms the change, or it is made at once. */
  step: ActionStep;
  /** What was answered when the person was asked first. */
  answer?: 'once' | 'always' | 'no';
  status: 'open' | 'refused' | 'dismissed' | 'confirmed' | 'undone';
  title: string;
  done: string;
  effect?: string;
  /** What moves, from → to. */
  facts: readonly ChangeFact[];
  /** Records left alone, by reason. */
  skipped: Readonly<Record<string, number>>;
  /** The records it changes: none named, for one that makes a record. */
  ids: readonly string[];
  /** The params it was worked out with, checked: what was asked for, and for one record what it starts from. */
  params: ParamValues;
  /** Why it can never be undone, when it cannot. */
  irreversible?: string;
  /** Several changes made together, in order, under this one answer: each with its own facts, and marked where the person's settings block it. `facts` is then empty. */
  steps?: readonly { action: string; label: string; title: string; facts: readonly ChangeFact[]; /** The records this step changes. */ ids: readonly string[]; /** The params this step was worked out with. */ params: ParamValues; blocked?: boolean }[];
  /** Its line in the log, once made. */
  entry?: AppLogEntry;
  /** Where what it made or changed can be seen, once made: the one record it made, or the one it changed, when that kind has a place of its own; or, for several of one kind, the page that lists them, with what to set there so it shows only those. The card offers the way there. */
  opens?: { path: string; title: string; controls?: readonly { control: string; value: string }[] };
  /** What the assistant asks to be allowed, in the action's own words: "refund ORD-1019956". The card asks "Allow Rift AI to refund ORD-1019956?". */
  ask?: string;
  /** Its line on the app's Activity page, once made, where the app has one (`activityPath`). */
  activity?: { path: string };
}

/** One action on the Permissions page. */
export interface AppPermissionRow {
  id: string;
  label: string;
  icon: string;
  feature: string;
  category: string;
  /** What its action says of itself, when it says anything. */
  details?: string;
  permission: ActionPermission;
  /** Blocked with another action whose work it does, so it has no setting of its own until that one is unblocked. */
  locked: boolean;
  /** Whether it is away from where it starts, so a page can offer to put it back. */
  changed?: boolean;
}

/** An outside agent the person connected, now or before. */
export interface AppAgent {
  id: string;
  name: string;
  /** How it connects: `mcp`, or another way your app takes, such as `cli`. */
  kind: string;
  /** A disconnected one keeps its place in the list and has no access at all, until it is connected again or removed. */
  status: 'connected' | 'disconnected';
  /** When it was last connected, as an ISO time. */
  at: string;
  /** When it last called, once it has. */
  lastUsed?: string;
}

/** Something an outside agent asked the person's page to show. */
export interface AppShow {
  /** Its own id, which the page hands back once it has done it. */
  id: string;
  /** The agent's name. */
  agent: string;
  /** A page to open: its path on this site, and what it is called. */
  open?: { path: string; title: string };
  /** A control to set: its id, the value, and what the control is called. */
  control?: { id: string; value: string; label: string };
  /** When it was asked, as an ISO time. The page is given a minute to do it. */
  at: string;
}

/** What is on the person's screen, as their page last reported it. */
export interface AppScreen {
  /** The path they are on, or null when the page sent none. */
  path: string | null;
  /** The controls on screen, checked for shape as they arrived. */
  controls: readonly AppControlReading[];
  /** When the page said so, as an ISO time. It is believed for half a minute. */
  at: string;
}

/** Everything a page needs: what the Permissions and Activity pages list, and what is waiting. */

export interface AppState {
  name: string;
  assistant: string;
  person: { id: string; name: string };
  features: readonly { id: string; label: string; icon?: string; path?: string; about?: string }[];
  /** Every page of the app, for a nav, a search and the chat composer's context. */
  pages: readonly { id: string; label: string; path: string; icon?: string }[];
  /** Where the Permissions page is, when the app says. */
  permissionsPath?: string;
  /** Each actor's permissions: the assistant's under `assistant`, and each connected agent's under its id. */
  permissions: Readonly<{ assistant: readonly AppPermissionRow[] } & Record<string, readonly AppPermissionRow[]>>;
  log: readonly AppLogEntry[];
  /** Changes outside agents are waiting to make. */
  asks: readonly AppPreview[];
  /** What outside agents asked the person's page to show: a page to open, a control to set. The page does each once and says so (AppLive). */
  shows: readonly AppShow[];
  /** The time zone this person's "today" is read in. */
  timeZone?: string;
  /** Today for this person, as YYYY-MM-DD, by the app's own clock (`now`): what a page dates its log and its periods from, so an app whose clock is not the wall's still reads in step. */
  today?: string;
  /** The agents connected, and the ones disconnected since. */
  agents: readonly AppAgent[];
}

export interface PreviewInput {
  action: string;
  ids?: readonly string[];
  params?: unknown;
  source: ChangeSource;
  /** The outside agent asking, for the source `agent`. */
  agent?: AgentIdentity;
  /** The id the change goes by, where the caller already gave it one: a page that drew the change at once and must find it again in the log. A UUID nothing else holds; the server makes one when it is left out. */
  id?: string;
}

/** An action's inputs, ready to draw. A bound worked out from a record is the server's to check. */
export interface AppActionForm {
  action: string;
  label: string;
  effect?: string;
  destructive: boolean;
  /** It acts on no record, so nothing left out has a value to fall back on. */
  standalone?: boolean;
  params: ParamSpec;
  values: ParamValues;
}

/** A preview that would change nothing: who was left alone, and why. */
/** Several changes to work out together, in order. */
export interface SequenceInput {
  /** The changes, in the order they are made: each an action with the records it acts on and its params. */
  steps: readonly { action: string; ids?: readonly string[]; params?: unknown }[];
  /** Through what they are asked for. */
  source: ChangeSource;
  /** The outside agent asking, for the source `agent`. */
  agent?: AgentIdentity;
}

export interface NothingToChange {
  nothing: true;
  skipped: Readonly<Record<string, number>>;
}

export interface AppServerOptions {
  app: AppDefinition;
  /** The app's own records. */
  data: AppData;
  /** What it remembers: `createMemoryStore()` to start, `createUpstashStore()` (rift-ds/app/upstash) or your own for real. */
  store: AppStore;
  /** Who a request is from, read from your own session; null for nobody, who can do nothing. */
  person: (request: Request) => Promise<AppPerson | null> | AppPerson | null;
  /**
   * Makes an action's change through your own code instead of `data.write`, by
   * the action's id: an email to send, a payment to take. Throw and nothing is
   * logged. It may be called again with the same `key` after a failure.
   */
  handlers?: Readonly<Record<string, (changes: readonly RecordChange[], context: WriteContext) => Promise<void> | void>>;
  /** The locale money and dates are written in. */
  locale?: string;
  /**
   * One zone "today" is read in for everyone, as "America/New_York". Left out, it is
   * each person's own: the one `person` gives, else their browser's. An outside agent
   * gets the zone the person's page was last open in, and UTC before there is one.
   */
  timeZone?: string;
  now?: () => number;
  /** How long after a change its Undo is offered, in milliseconds: a day is `86_400_000`. Past it the line stays in the log and can no longer be taken back. Left out, a change can be undone for as long as nothing newer has touched its records. */
  undoFor?: number;
}

export interface AppServer {
  app: AppDefinition;
  /** What `createChatHandler({ app })` reads: the assistant's tools, what it is told of the app, and what it is told of one request. */
  chat: {
    tools: readonly AppTool[];
    system: string;
    lines: (person: AppPerson, at: { path: string | null; preview?: AppPreview | null; /** What the person points at, as the chat checked it: its ids are looked up here. */ focus?: SentReaderFocusState | null; /** The controls on their screen, as `sanitiseControls` returned them. */ controls?: readonly AppControlReading[] | null; /** The message is a press on a screen receipt (its way back, Undo), which moved the screen and changed no record. */ screenPress?: boolean }) => Promise<string>;
  };
  locale: string;
  /** Who a request is from, by your own session alone: an agent's key never passes for the person, so an agent can never answer for them. */
  whoIs: (request: Request) => Promise<AppPerson | null>;
  /** The person and the agent behind an MCP request's key, or null. */
  whoseKey: (request: Request) => Promise<{ person: AppPerson; agent: AgentIdentity } | null>;
  /** Notes that an agent has just called, for whatever names an agent without a key (`createAppPairing`): its line on the Permissions page says when it was last used. */
  used: (agent: string) => Promise<void>;
  /** Today's date for a person, as YYYY-MM-DD: in the app's `timeZone` when it names one, else in their own. With no person it is UTC's, so pass the one `whoIs` gave you. */
  today: (person?: AppPerson) => string;
  /** The person in their time zone: the one they carry, which is kept, else the one they were last seen in. For one your own sign-in names rather than `whoIs` or `whoseKey`. Unchanged when the app names one zone for everyone. */
  withTimeZone: (person: AppPerson) => Promise<AppPerson>;
  /** The records of a kind that are there for the person. `all` adds the ones the store holds that are not (`exists` on the kind), for a caller that offers what an action could bring in. */
  read: (person: AppPerson, entity: string, options?: { all?: boolean }) => Promise<readonly ActionRecord[]>;
  /** A few records of a kind by id, fetched alone where the data layer can (`AppData.get`), so naming three records of twenty thousand never reads the table. A server written by hand may leave it out; the kind is then read and picked from. */
  pick?: (person: AppPerson, entity: string, ids: readonly string[]) => Promise<readonly ActionRecord[]>;
  /** How the person's records differ from where everyone's start, by kind, where the data adapter keeps them that way: what a page that holds the starting records reads in place of every record. */
  changed?: (person: AppPerson) => Promise<Record<string, RecordsChanged>>;
  state: (person: AppPerson) => Promise<AppState>;
  log: (person: AppPerson, count?: number) => Promise<AppLogEntry[]>;
  setPermission: (person: AppPerson, actor: AppActor, action: string, permission: ActionPermission) => Promise<void>;
  permissions: (person: AppPerson, actor: AppActor) => Promise<ActionPermissions>;
  /** Puts every setting of one actor back to where each action's `impact` starts it. */
  resetPermissions: (person: AppPerson, actor: AppActor) => Promise<void>;
  /** An action's inputs as a form asks for them, filled from the record it acts on. */
  form: (person: AppPerson, action: string, ids: readonly string[]) => Promise<AppActionForm>;
  preview: (person: AppPerson, input: PreviewInput) => Promise<AppPreview | NothingToChange>;
  /** Several changes worked out together, in order, each over the records as the ones before it leave them, held as one change: one card, one answer, one line in the log and one undo. One of them blocked blocks them all, and one on Ask first asks for all. */
  previewSequence: (person: AppPerson, input: SequenceInput) => Promise<AppPreview | NothingToChange>;
  /** A held preview, as its card draws it now. */
  look: (person: AppPerson, preview: string) => Promise<AppPreview>;
  /** The person's answer where they are asked first. Never an agent's to give. A yes to an agent's request makes that change, whether or not the agent is still waiting. */
  answer: (person: AppPerson, preview: string, answer: 'once' | 'always' | 'no') => Promise<AppPreview>;
  dismiss: (person: AppPerson, preview: string) => Promise<AppPreview>;
  /** Makes the change, once. Again, it returns the first result. */
  confirm: (person: AppPerson, preview: string) => Promise<AppPreview>;
  /** Makes a change the assistant proposed when the person always allows its action, and leaves any other as it was. */
  settle: (person: AppPerson, preview: AppPreview) => Promise<AppPreview>;
  /** Marks an agent's preview as waiting on the person, so their page asks them. */
  ask: (person: AppPerson, preview: string) => Promise<AppPreview>;
  /** Takes back a change by its line's id, once. Again, it returns the first result. */
  undo: (person: AppPerson, entry: string, by?: { source: ChangeSource; agent?: AgentIdentity }) => Promise<AppLogEntry>;
  /** What the person's page last said is on their screen, or null when no page of theirs is open now. An outside agent reads it to know where they are and what it can set. */
  screen: (person: AppPerson) => Promise<AppScreen | null>;
  /** The page's own report of its screen. From the browser, so checked for shape alone. */
  reportScreen: (person: AppPerson, screen: { path: string | null; controls: readonly AppControlReading[] }) => Promise<void>;
  /** Asks the person's page to open a page or set a control, for an outside agent. Their page does it within a few seconds. */
  show: (person: AppPerson, agent: AgentIdentity, request: { open?: { path: string; title: string }; control?: { id: string; value: string; label: string } }) => Promise<AppShow>;
  /** The page's word that it did what an agent asked it to show, so it is done once. */
  shown: (person: AppPerson, show: string) => Promise<void>;
  /** A key for one outside agent, shown once. With `agent`, connects a disconnected one again, under the same name. */
  connect: (person: AppPerson, name: string, options?: { kind?: string; agent?: string }) => Promise<{ key: string; id: string }>;
  /** Ends an agent's access at once. It stays in the list, disconnected. */
  disconnect: (person: AppPerson, agent: string) => Promise<void>;
  /** Ends an agent's access and takes it off the list. Its lines in the log stay. */
  remove: (person: AppPerson, agent: string) => Promise<void>;
}

const DAY = 86_400;
/* How long the page's report of its screen is believed, how long a page has to do what an agent asked it to show, and how many of those are kept. */
const SCREEN_SECONDS = 30;
const SHOW_SECONDS = 60;
const SHOWS_MAX = 20;
const PREVIEW_SECONDS = DAY;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESULT_SECONDS = 7 * DAY;
const CLAIM_SECONDS = 60;
const LOG_MAX = 2000;
const ASKS_MAX = 20;
/** The most changes one card holds: more than a person reads before answering belongs in separate requests. */
const SEQUENCE_MAX = 8;
/** How long the reads behind worked-out fields are shared, in ms: the span of one request, so a change that reads several kinds reads each other kind once. */
const DERIVE_READS_MS = 1500;
const AGENTS_MAX = 100;
const KEY_SECONDS = 90 * DAY;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function digest(text: string): Promise<string> {
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The app's server half. Hand it to `createAppHandler`, `createChatHandler` and `createAppMcpHandler`. */
export function createAppServer(options: AppServerOptions): AppServer {
  const { app, data, store, handlers = {}, locale = 'en-US', timeZone, now = Date.now, undoFor } = options;
  /* Whether a change made at a time is still young enough to take back. */
  const young = (at: string) => undoFor === undefined || now() - Date.parse(at) <= undoFor;
  for (const id of Object.keys(handlers)) if (!app.action(id)) throw new Error(`createAppServer: \`handlers\` names "${id}", which is not an action.`);

  const zoneOf = (person?: AppPerson) => timeZone ?? knownTimeZone(person?.timeZone) ?? 'UTC';
  const today: AppServer['today'] = (person) => dayIn(zoneOf(person), now());
  const teamOf = (person: AppPerson) => person.team ?? person.id;
  const keys = {
    permission: (person: AppPerson, actor: AppActor, action: string) => `perm:${person.id}:${actor}:${action}`,
    preview: (id: string) => `preview:${id}`,
    log: (team: string) => `log:${team}`,
    /* A log line's records, apart from the line: the log is read on every poll, and these only when the line is undone. */
    changes: (team: string, id: string) => `change:${team}:${id}`,
    asks: (person: AppPerson) => `asks:${person.id}`,
    screen: (person: AppPerson) => `screen:${person.id}`,
    shows: (person: AppPerson) => `shows:${person.id}`,
    shown: (id: string) => `shown:${id}`,
    agents: (person: AppPerson) => `agents:${person.id}`,
    agent: (person: string, id: string) => `agent:${person}:${id}`,
    used: (id: string) => `used:${id}`,
    zone: (person: AppPerson) => `zone:${person.id}`,
    /* Set over what an agent was first listed with: when it was connected again, or that it is gone. */
    listed: (id: string) => `listed:${id}`,
  };

  /* ---- whose today ---- */

  /** The person in their zone: their own, else the one this request came from, else the one they were last seen in. The latest is kept for an agent, which has no browser to say. */
  const placed = async (person: AppPerson, seen?: string | null): Promise<AppPerson> => {
    if (timeZone) return person;
    const zone = knownTimeZone(person.timeZone) ?? knownTimeZone(seen);
    try {
      const kept = knownTimeZone((await store.get([keys.zone(person)]))[0]);
      if (zone && zone !== kept) await store.set(keys.zone(person), zone);
      return { ...person, timeZone: zone ?? kept };
    } catch {
      /* A store that is down says so where it is needed; nobody is signed out over a date. */
      return { ...person, timeZone: zone };
    }
  };

  /* ---- permissions: one key an action, so two settings changed at once never write over each other ---- */

  /** The agents on the list, in the order they came. One whose key has run out reads as disconnected, which it is. */
  const agentsOf = async (person: AppPerson): Promise<AppAgent[]> => {
    const listed = (await store.range(keys.agents(person), AGENTS_MAX)) as { id: string; name: string; kind: string; at: string }[];
    const [connected, used, since] = await Promise.all([store.get(listed.map(({ id }) => keys.agent(person.id, id))), store.get(listed.map(({ id }) => keys.used(id))), store.get(listed.map(({ id }) => keys.listed(id)))]);
    return listed
      .flatMap((agent, index) => {
        const over = since[index] as { at?: string; gone?: boolean } | null;
        if (over?.gone) return [];
        return [{ ...agent, at: over?.at ?? agent.at, status: connected[index] ? ('connected' as const) : ('disconnected' as const), ...(used[index] ? { lastUsed: used[index] as string } : {}) }];
      })
      .reverse();
  };

  const permissions: AppServer['permissions'] = async (person, actor) => {
    const held = await store.get(app.actions.map((action) => keys.permission(person, actor, action.id)));
    const of = (permission: ActionPermission) => app.actions.filter((_, index) => held[index] === permission).map((action) => action.id);
    const ask = of('ask');
    return { always: of('always'), blocked: of('blocked'), ...(ask.length ? { ask } : {}) };
  };

  const keep = async (person: AppPerson, actor: AppActor, action: string, permission: ActionPermission) => {
    const row = app.action(action);
    if (!row) throw new AppError('not-found', `There is no action "${action}".`);
    const key = keys.permission(person, actor, action);
    if (permission === startingPermission(row)) await store.remove(key);
    else await store.set(key, permission);
  };
  const onlyConnected = async (person: AppPerson, actor: AppActor) => {
    if (actor !== HOST && !(await agentsOf(person)).some((agent) => agent.id === actor && agent.status === 'connected')) throw new AppError('not-found', 'That agent is not connected.');
  };
  const setPermission: AppServer['setPermission'] = async (person, actor, action, permission) => {
    await onlyConnected(person, actor);
    await keep(person, actor, action, permission);
  };
  /* A setting nobody has made reads as where it starts, so putting them back is taking them away. */
  const forgetSettings = (person: AppPerson, actor: AppActor) => Promise.all(app.actions.map(({ id }) => store.remove(keys.permission(person, actor, id))));
  const resetPermissions: AppServer['resetPermissions'] = async (person, actor) => {
    await onlyConnected(person, actor);
    await forgetSettings(person, actor);
  };

  /* ---- the log ---- */

  const entriesOf = async (person: AppPerson, count = LOG_MAX) => {
    const seen = new Map<string, HeldEntry>();
    /* The same line pushed twice, by a retry after a failure, is one line. */
    for (const entry of (await store.range(keys.log(teamOf(person)), count)) as HeldEntry[]) if (!seen.has(entry.id)) seen.set(entry.id, entry);
    return [...seen.values()];
  };
  const publicEntry = (entry: HeldEntry, undone: ReadonlySet<string>): AppLogEntry => {
    const action = app.action(entry.action);
    const { id, title, at, person, source, client, permission, facts, undoes } = entry;
    return {
      id,
      action: entry.action,
      title,
      at,
      person,
      source,
      ...(client ? { client } : {}),
      ...(permission ? { permission } : {}),
      ...(facts ? { facts } : {}),
      ...(undone.has(id) ? { undone: true } : {}),
      ...(undoes ? { undoes } : {}),
      ...(entry.kept ? { kept: entry.kept } : {}),
      ...(entry.opens && !undone.has(id) ? { opens: entry.opens } : {}),
      category: action?.category ?? '',
      undoable: !undoes && !undone.has(id) && (entry.actions ?? [entry.action]).every((each) => typeof app.action(each)?.undo === 'string') && young(at),
    };
  };
  const undoneIn = (entries: readonly HeldEntry[]) => new Set(entries.flatMap((entry) => (entry.undoes ? [entry.undoes] : [])));
  const log: AppServer['log'] = async (person, count = 200) => {
    const entries = await entriesOf(person);
    const undone = undoneIn(entries);
    return entries.slice(0, count).map((entry) => publicEntry(entry, undone));
  };

  /* ---- doing a thing once ---- */

  /**
   * Runs `work` for one caller and hands every other caller the same result. The
   * claim lapses, so a server that died half way leaves a change that can be tried
   * again rather than one stuck for good; `work` is written to pick up where it left.
   */
  const once = async <T>(name: string, work: () => Promise<T>): Promise<T> => {
    const key = `once:${name}`;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (await store.set(key, { state: 'working' }, { ifAbsent: true, ttlSeconds: CLAIM_SECONDS })) {
        try {
          const result = await work();
          await store.set(key, { state: 'done', result }, { ttlSeconds: RESULT_SECONDS });
          return result;
        } catch (error) {
          await store.remove(key);
          throw error;
        }
      }
      const held = (await store.get([key]))[0] as { state: string; result?: T } | null;
      if (held?.state === 'done') return held.result as T;
      await wait(250);
    }
    throw new AppError('busy', 'That change is still being made. Look again in a moment.');
  };

  /* ---- previews ---- */

  const held = async (person: AppPerson, id: string): Promise<HeldPreview> => {
    const preview = thawed((await store.get([keys.preview(String(id))]))[0] as StoredPreview | null);
    if (!preview || preview.person !== person.id) throw new AppError('not-found', 'That change is no longer waiting. Ask for it again.');
    return preview;
  };
  /* A preview is kept with its records packed (pack.ts): a change over hundreds of records is mostly one thing said hundreds of times. */
  const save = (preview: HeldPreview) =>
    store.set(keys.preview(preview.id), { ...preview, changes: packChanges(preview.changes), ...(preview.steps ? { steps: preview.steps.map((step) => ({ ...step, changes: packChanges(step.changes) })) } : {}) } satisfies StoredPreview, { ttlSeconds: PREVIEW_SECONDS });

  /* Whose permission a change goes by: the agent's that asked for it, or the assistant's. */
  const actorOf = (preview: HeldPreview): AppActor => preview.agent ?? HOST;

  const stepOf = (settings: ActionPermissions, preview: HeldPreview): ActionStep => {
    /* A person's own press on the page is theirs to make: nobody is asked whether they may. */
    if (preview.source === 'page') return { step: 'confirm' };
    const agent = preview.source === 'agent';
    const each = actionsOf(preview).map((id) =>
      nextActionStep(settings, app.action(id)!, {
        from: agent ? 'agent' : 'person',
        allowedOnce: preview.answer === 'once' || preview.answer === 'always',
      })
    );
    /* Of several, the one that holds back the most decides: blocked, then asked, then confirmed. */
    const step = each.find((one) => one.step === 'refuse') ?? each.find((one) => one.step === 'ask') ?? each.find((one) => one.step === 'confirm') ?? each[0];
    /* Something that cannot be put right by looking again (records removed, money sent), asked of several records at once, always waits on the person, whatever they allow for one: "always" was said of a change they could picture, not of every record a filter reaches. */
    const allowed = preview.answer === 'once' || preview.answer === 'always';
    const many = (preview.steps ?? [preview]).some((one) => one.ids.length > 1 && app.action(one.action)?.destructive);
    if (step.step === 'apply' && many && !allowed) return agent ? { step: 'ask', because: 'first' } : { step: 'confirm' };
    return step;
  };
  /* Every action a held change makes: its own, or each step's. */
  /* The actions a change goes by: its own, and any whose work it does with the values it was given (`usesWhen`), so an edit that sets a price waits where price changes wait. Of several, each step's. */
  const withUsed = (id: string, uses: readonly string[] | undefined) => [id, ...(uses ?? []).filter((used) => app.action(used))];
  const actionsOf = (preview: Pick<HeldPreview, 'action' | 'steps' | 'uses'>) => [...new Set(preview.steps ? preview.steps.flatMap((step) => withUsed(step.action, step.uses)) : withUsed(preview.action, preview.uses))];

  const show = async (person: AppPerson, preview: HeldPreview): Promise<AppPreview> => {
    const action = app.action(preview.action)!;
    const entries = await entriesOf(person);
    const undone = undoneIn(entries);
    const made = entries.find((entry) => entry.id === preview.id);
    const settings = await permissions(person, actorOf(preview));
    const step = stepOf(settings, preview);
    const { id, source, client, agent, answer, title, done, effect, facts, skipped, ids } = preview;
    const several = preview.steps?.map((step) => app.action(step.action)!);
    const never = (several ?? [action]).map((row) => row.undo).find((undo) => typeof undo === 'object');
    return {
      id,
      action: action.id,
      label: several ? `these ${preview.steps!.length} changes` : action.label,
      icon: several ? 'checklist' : action.icon,
      destructive: several ? several.some((row) => row.destructive) : action.destructive,
      ...(preview.steps ? { steps: preview.steps.map((step) => ({ action: step.action, label: app.action(step.action)!.label, title: step.title, facts: step.facts, ids: step.ids, params: step.params, ...(actionBlockedBy(settings, app.action(step.action)!) ? { blocked: true } : {}) })) } : {}),
      source,
      ...(client ? { client } : {}),
      ...(agent ? { agent } : {}),
      step,
      ...(answer ? { answer } : {}),
      status: made ? (undone.has(id) ? 'undone' : 'confirmed') : preview.dismissed ? 'dismissed' : answer === 'no' ? 'refused' : 'open',
      title,
      done,
      ...(effect ? { effect } : {}),
      facts,
      skipped,
      ids,
      params: preview.params,
      ...(preview.ask && !preview.steps ? { ask: preview.ask } : {}),
      ...(made && app.activityPath ? { activity: { path: `${app.activityPath}?change=${encodeURIComponent(id)}` } } : {}),
      ...(typeof never === 'object' ? { irreversible: never.irreversible } : {}),
      ...(made ? { entry: publicEntry(made, undone) } : {}),
      ...(made && !undone.has(id) ? await placeMade(person, preview) : {}),
    };
  };

  /* The one record a change made, or failing that the one it changed, where its kind has a place of its own: where the card's way there leads. A removed record has none, and one since removed has none either. */
  const placeMade = async (person: AppPerson, preview: HeldPreview): Promise<{ opens?: AppPreview['opens'] }> => {
    const all = preview.steps ? preview.steps.flatMap((step) => step.changes) : preview.changes;
    const placed = all.filter((change) => change.kind !== 'remove' && app.entity(change.entity)?.page);
    const made = placed.filter((change) => change.kind === 'create');
    const one = made.length === 1 ? made[0] : !made.length && placed.length === 1 ? placed[0] : undefined;
    if (!one) {
      /* Several of one kind that is listed somewhere: the way is to that list, showing only them. */
      const still = all.filter((change) => change.kind !== 'remove');
      const kinds = [...new Set(still.map((change) => change.entity))];
      const list = kinds.length === 1 ? app.entity(kinds[0])?.list : undefined;
      if (!list || still.length < 2) return {};
      const controls = list.show?.([...new Set(still.map((change) => change.id))]) ?? [];
      return { opens: { path: list.path, title: list.title, ...(controls.length ? { controls } : {}) } };
    }
    const entity = app.entity(one.entity)!;
    /* As it stands now: an edit holds only the fields it moved. */
    const [record] = await pick(person, one.entity, [one.id]);
    return record ? { opens: { path: entity.page!(record.id, record.values as never), title: nameOf(entity, record) } } : {};
  };

  /* Every record the store holds of a kind, for working a change out: an action can bring in one that is not there yet. */
  const reads = new Map<string, { at: number; kinds: Map<string, Promise<readonly ActionRecord[]>> }>();
  /* What a kind works out as it is read (`derive`), laid on its records: never kept, and worked out from the other kinds as the store holds them, so two kinds that read each other never go round. */
  const worked = async (person: AppPerson, entity: string, records: readonly ActionRecord[]): Promise<readonly ActionRecord[]> => {
    const derive = app.entity(entity)?.derive;
    if (!derive || !records.length) return records;
    /* The other kinds are read once for all that is worked out in the same moment (a change that reads four kinds works each one's figures out from the same reads), and again after anything is written. */
    const key = teamOf(person);
    const held = reads.get(key);
    /* By the real clock: an app's own clock may stand still or go round. */
    const seen = held && Date.now() - held.at < DERIVE_READS_MS ? held.kinds : new Map<string, Promise<readonly ActionRecord[]>>();
    if (seen !== held?.kinds) reads.set(key, { at: Date.now(), kinds: seen });
    const all = (kind: string) => seen.get(kind) ?? seen.set(kind, Promise.resolve(app.entity(kind) ? data.read(kind, person) : [])).get(kind)!;
    const facts = await derive.from(records, all, { today: today(person), person });
    return records.map((record) => (facts[record.id] ? { ...record, values: { ...record.values, ...facts[record.id] } } : record));
  };
  /* What is written never holds a worked-out field: it is dropped from a change on its way to the store. */
  const kept = (changes: readonly RecordChange[]): readonly RecordChange[] => {
    if (!app.entities.some((entity) => entity.derive)) return changes;
    const without = (entity: string, values: RecordValues) => {
      const fields = app.entity(entity)?.derive?.fields;
      return fields?.length ? Object.fromEntries(Object.entries(values).filter(([key]) => !fields.includes(key))) : values;
    };
    return changes.map((change) => (change.kind === 'edit' ? { ...change, before: without(change.entity, change.before), after: without(change.entity, change.after) } : change.kind === 'create' ? { ...change, values: without(change.entity, change.values) } : change));
  };
  const stored = async (person: AppPerson, entity: string) => (app.entity(entity) ? worked(person, entity, await data.read(entity, person)) : []);
  /* What a person, an assistant or an agent reads: the records that are there (`exists` on the kind), unless all are asked for. */
  const read: AppServer['read'] = async (person, entity, { all = false } = {}) => {
    const kind = app.entity(entity);
    const rows = await stored(person, entity);
    return all || !kind?.exists ? rows : rows.filter((record) => kind.exists!(record.values, record.id));
  };
  /* A few records by id: asked of the data layer where it can fetch them alone, so a change to three orders of twenty thousand never reads the table. */
  const pick = async (person: AppPerson, entity: string, ids: readonly string[]): Promise<readonly ActionRecord[]> => {
    if (!app.entity(entity) || !ids.length) return [];
    if (data.get) return worked(person, entity, await data.get(entity, ids, person));
    const wanted = new Set(ids);
    return worked(person, entity, (await data.read(entity, person)).filter((record) => wanted.has(record.id)));
  };

  const preview: AppServer['preview'] = async (person, input) => {
    const action = app.action(input.action);
    if (!action) throw new AppError('not-found', `There is no action "${input.action}". The actions are ${app.actions.map((row) => row.id).join(', ')}.`);
    if (input.source === 'agent') {
      if (!input.agent) throw new AppError('invalid', 'An agent has to say which connection it came through.');
      const by = actionBlockedBy(await permissions(person, input.agent.id), action);
      if (by) throw new AppError('blocked', by === action.id ? `${action.label} is blocked for ${input.agent.name}.` : `${action.label} includes ${app.action(by)!.label}, which is blocked for ${input.agent.name}.`);
    }
    const records = Object.fromEntries(await Promise.all(planReads(action).map(async (kind) => [kind, await stored(person, kind)] as const)));
    const planned = planChange(app, { action: action.id, ids: input.ids, params: input.params, records, today: today(person), locale, person });
    if (!planned.ok) throw new AppError('invalid', planned.problems.join(' '), planned.ask);
    const { plan } = planned;
    if (!plan.changes.length) return { nothing: true, skipped: plan.skipped };
    if (input.id !== undefined && (!UUID.test(input.id) || (await store.get([keys.preview(input.id)]))[0])) throw new AppError('invalid', 'That id cannot be used for a change.');
    const made: HeldPreview = {
      id: input.id ?? globalThis.crypto.randomUUID(),
      person: person.id,
      source: input.source,
      ...(input.agent ? { client: input.agent.name, agent: input.agent.id } : {}),
      action: action.id,
      ids: plan.ids,
      params: plan.params,
      skipped: plan.skipped,
      title: plan.title,
      done: plan.done,
      ...(plan.effect ? { effect: plan.effect } : {}),
      facts: plan.facts,
      changes: plan.changes,
      ...(plan.uses ? { uses: plan.uses } : {}),
      ...(plan.ask ? { ask: plan.ask } : {}),
      at: new Date(now()).toISOString(),
    };
    await save(made);
    return show(person, made);
  };

  /* The records as some changes leave them, for the next change of a sequence to be worked out over. */
  const after = (tables: Record<string, ActionRecord[]>, changes: readonly RecordChange[]) => {
    for (const change of changes) {
      const list = (tables[change.entity] ??= []);
      const at = list.findIndex((record) => record.id === change.id);
      if (change.kind === 'create') list.push({ id: change.id, values: structuredClone(change.values) });
      else if (change.kind === 'remove') {
        if (at >= 0) list.splice(at, 1);
      } else if (at >= 0) list[at] = { id: change.id, values: { ...list[at].values, ...structuredClone(change.after) } };
    }
  };
  /* What several changes come to: one change for each record, from how it stood before the first to how the last leaves it. */
  const together = (changes: readonly RecordChange[]): RecordChange[] => {
    const net = new Map<string, RecordChange>();
    for (const change of changes) {
      const key = `${change.entity}\u0000${change.id}`;
      const was = net.get(key);
      if (!was) net.set(key, structuredClone(change));
      else if (was.kind === 'create' && change.kind === 'edit') net.set(key, { ...was, values: { ...was.values, ...change.after } });
      else if (was.kind === 'create' && change.kind === 'remove') net.delete(key);
      else if (was.kind === 'edit' && change.kind === 'edit') net.set(key, { ...was, before: { ...change.before, ...was.before }, after: { ...was.after, ...change.after } });
      else if (was.kind === 'edit' && change.kind === 'remove') net.set(key, { ...change, values: { ...change.values, ...was.before } });
      else net.set(key, structuredClone(change));
    }
    return [...net.values()];
  };

  const previewSequence: AppServer['previewSequence'] = async (person, input) => {
    if (!input.steps.length) throw new AppError('invalid', 'Name at least one change.');
    if (input.steps.length === 1) return preview(person, { ...input.steps[0], source: input.source, ...(input.agent ? { agent: input.agent } : {}) });
    if (input.steps.length > SEQUENCE_MAX) throw new AppError('invalid', `At most ${SEQUENCE_MAX} changes can be made together.`);
    const actions = input.steps.map((step, index) => {
      const action = app.action(step.action);
      if (!action) throw new AppError('not-found', `Change ${index + 1}: there is no action "${step.action}". The actions are ${app.actions.map((row) => row.id).join(', ')}.`);
      return action;
    });
    if (input.source === 'agent') {
      if (!input.agent) throw new AppError('invalid', 'An agent has to say which connection it came through.');
      const settings = await permissions(person, input.agent.id);
      for (const action of actions) {
        const by = actionBlockedBy(settings, action);
        if (by) throw new AppError('blocked', by === action.id ? `${action.label} is blocked for ${input.agent.name}.` : `${action.label} includes ${app.action(by)!.label}, which is blocked for ${input.agent.name}.`);
      }
    }
    const kinds = [...new Set(actions.flatMap((action) => planReads(action)))];
    /* A list of its own for each kind, since each step is worked out over what the last leaves. The records themselves are shared and never written: a step puts a new one in a changed one's place (`after`), so a kind of twenty thousand is not copied to change three. */
    const tables: Record<string, ActionRecord[]> = Object.fromEntries(await Promise.all(kinds.map(async (kind) => [kind, [...(await stored(person, kind))] as ActionRecord[]] as const)));
    const steps: HeldStep[] = [];
    const skipped: Record<string, number> = {};
    for (const [index, step] of input.steps.entries()) {
      const planned = planChange(app, { action: step.action, ids: step.ids, params: step.params, records: tables, today: today(person), locale, person });
      /* What a step still needs is handed back with which step it is, so the person is asked for it and the rest is kept. */
      if (!planned.ok) throw new AppError('invalid', `Change ${index + 1} (${actions[index].label}): ${planned.problems.join(' ')}`, planned.ask ? { ...planned.ask, step: index } : undefined);
      const { plan } = planned;
      for (const [reason, count] of Object.entries(plan.skipped)) skipped[reason] = (skipped[reason] ?? 0) + count;
      /* One that changes nothing is left out, and the rest still stand. */
      if (!plan.changes.length) continue;
      steps.push({ action: plan.action, ids: plan.ids, params: plan.params, title: plan.title, done: plan.done, facts: plan.facts, changes: plan.changes, ...(plan.uses ? { uses: plan.uses } : {}) });
      after(tables, plan.changes);
    }
    if (!steps.length) return { nothing: true, skipped };
    if (steps.length === 1) return preview(person, { action: steps[0].action, ids: steps[0].ids, params: steps[0].params, source: input.source, ...(input.agent ? { agent: input.agent } : {}) });
    const made: HeldPreview = {
      id: globalThis.crypto.randomUUID(),
      person: person.id,
      source: input.source,
      ...(input.agent ? { client: input.agent.name, agent: input.agent.id } : {}),
      action: steps[0].action,
      ids: steps[0].ids,
      params: steps[0].params,
      skipped,
      title: `${steps.length} changes`,
      done: steps.map((step) => step.done).join(', '),
      facts: [],
      changes: together(steps.flatMap((step) => step.changes)),
      steps,
      at: new Date(now()).toISOString(),
    };
    await save(made);
    return show(person, made);
  };

  /* A spec without its functions, which cannot cross to a browser. */
  const sendable = (spec: ParamSpec): ParamSpec => JSON.parse(JSON.stringify(spec, (_key, value: unknown) => (typeof value === 'function' ? undefined : value))) as Record<string, ParamKind>;
  const form: AppServer['form'] = async (person, id, ids) => {
    const action = app.action(id);
    if (!action) throw new AppError('not-found', `There is no action "${id}".`);
    const records = action.standalone || !ids.length ? [] : await pick(person, action.entity, ids);
    return { action: id, label: action.label, ...(action.effect ? { effect: action.effect(Math.max(1, records.length)) } : {}), destructive: action.destructive, ...(action.standalone ? { standalone: true } : {}), params: sendable(action.params), values: startingParams(action, records, today(person)) };
  };

  const look: AppServer['look'] = async (person, id) => show(person, await held(person, id));

  const answer: AppServer['answer'] = async (person, id, said) => {
    const current = await held(person, id);
    /* One answer a question: pressed again, or from another tab, the first stands. */
    if (!current.answer && !current.dismissed) {
      const step = said === 'no' ? null : stepOf(await permissions(person, actorOf(current)), current);
      if (step?.step === 'refuse') throw new AppError('blocked', `${app.action(step.by)?.label ?? app.action(current.action)!.label} is blocked. It can be allowed on the Permissions page.`);
      const next = { ...current, answer: said, asked: false };
      /* Of several, every one that was asking: the rest are already allowed. */
      if (said === 'always') {
        const settings = await permissions(person, actorOf(current));
        for (const id of actionsOf(current)) if (!current.steps || permissionOf(settings, app.action(id)!) === 'ask') await setPermission(person, actorOf(current), id, 'always');
      }
      await save(next);
      /* Always allowed now, so the assistant's is made with this same press. */
      return settle(person, await carryOut(person, said, await show(person, next)));
    }
    return carryOut(person, said, await show(person, current));
  };
  /**
   * A yes makes the change it was said to. The assistant's waits for its own confirm
   * unless its action is always allowed; an agent's is made here, since the agent may
   * have stopped waiting long before the person looked. `confirm` makes it once, so an
   * agent still waiting, one that asks later and a second press are all handed the
   * same change, and a yes whose change could not be made says why each time.
   */
  const carryOut = (person: AppPerson, said: 'once' | 'always' | 'no', shown: AppPreview) =>
    said !== 'no' && shown.source === 'agent' && shown.status === 'open' && shown.step.step === 'apply' ? confirm(person, shown.id) : Promise.resolve(shown);

  const dismiss: AppServer['dismiss'] = async (person, id) => {
    const current = await held(person, id);
    if (current.started) return show(person, current);
    const next = { ...current, dismissed: true, asked: false };
    await save(next);
    return show(person, next);
  };

  const ask: AppServer['ask'] = async (person, id) => {
    const current = await held(person, id);
    if (current.asked || current.answer || current.dismissed) return show(person, current);
    const next = { ...current, asked: true };
    await save(next);
    await store.push(keys.asks(person), id, ASKS_MAX);
    return show(person, next);
  };

  /* ---- writing ---- */

  /** How the records stand against a change: as it expects them, already as it leaves them, or neither. */
  const standing = async (person: AppPerson, changes: readonly RecordChange[]): Promise<'before' | 'after' | 'moved'> => {
    const kinds = [...new Set(changes.map((change) => change.entity))];
    /* Only the records the change names, never their whole kind. */
    const tables = new Map(await Promise.all(kinds.map(async (kind) => [kind, new Map((await pick(person, kind, [...new Set(changes.filter((change) => change.entity === kind).map((change) => change.id))])).map((record) => [record.id, record.values]))] as const)));
    /* A record changed more than once in the one change (emptied, then closed) is held to how it stood before the first and after the last, never to a state in between that nothing ever kept. */
    const of = (change: RecordChange) => `${change.entity}\u0000${change.id}`;
    const first = new Map<string, RecordChange>();
    const last = new Map<string, RecordChange>();
    for (const change of changes) {
      if (!first.has(of(change))) first.set(of(change), change);
      last.set(of(change), change);
    }
    const is = (side: 'before' | 'after') =>
      [...(side === 'before' ? first : last).values()].every((change) => {
        const row = tables.get(change.entity)?.get(change.id);
        if (change.kind === 'edit') return row !== undefined && Object.entries(change[side]).every(([key, value]) => sameValue(row[key] ?? null, value));
        return (change.kind === 'create') === (side === 'after') ? row !== undefined : row === undefined;
      });
    return is('before') ? 'before' : is('after') ? 'after' : 'moved';
  };

  /** What of an undo can still be written, field by field: each field that stands as the change left it goes back, one changed again since is left (and counted), and one already back is passed over. A record the change made is taken away if it is still there; one it took away is put back if it is not. */
  const stillStanding = async (person: AppPerson, back: readonly RecordChange[]): Promise<{ changes: RecordChange[]; left: number }> => {
    const kinds = [...new Set(back.map((change) => change.entity))];
    const tables = new Map(await Promise.all(kinds.map(async (kind) => [kind, new Map((await pick(person, kind, [...new Set(back.filter((change) => change.entity === kind).map((change) => change.id))])).map((record) => [record.id, record.values]))] as const)));
    const changes: RecordChange[] = [];
    let left = 0;
    for (const change of back) {
      const row = tables.get(change.entity)?.get(change.id);
      if (change.kind === 'remove') {
        if (row) changes.push({ ...change, values: row });
      } else if (change.kind === 'create') {
        if (row) left += 1;
        else changes.push(change);
      } else if (!row) left += 1;
      else {
        const [before, after]: [RecordValues, RecordValues] = [{}, {}];
        for (const key of Object.keys(change.before)) {
          if (sameValue(row[key] ?? null, change.before[key] ?? null)) [before[key], after[key]] = [change.before[key], change.after[key]];
          else if (!sameValue(row[key] ?? null, change.after[key] ?? null)) left += 1;
        }
        if (Object.keys(before).length) changes.push({ ...change, before, after });
      }
    }
    return { changes, left };
  };

  const write = async (action: AppAction, changes: readonly RecordChange[], context: WriteContext) => {
    const own = handlers[action.id];
    reads.delete(teamOf(context.person));
    await (own ? own(kept(changes), context) : data.write(kept(changes), context));
    reads.delete(teamOf(context.person));
  };

  const confirm: AppServer['confirm'] = async (person, id) => {
    await once(`confirm:${id}`, async () => {
      const current = await held(person, id);
      const action = app.action(current.action)!;
      if ((await entriesOf(person)).some((entry) => entry.id === id)) return true;
      if (current.dismissed || current.answer === 'no') throw new AppError('closed', 'That change was turned down. Ask for it again.');
      const settings = await permissions(person, actorOf(current));
      const step = stepOf(settings, current);
      if (step.step === 'refuse') throw new AppError('blocked', `${app.action(step.by)?.label ?? action.label} is blocked.`);
      if (step.step === 'ask') throw new AppError('permission', `${current.steps ? 'These changes need' : `${action.label} needs`} the person's permission first.`);

      const now_ = await standing(person, current.changes);
      const written = Boolean(current.started) && now_ === 'after';
      if (!written) {
        const records = now_ === 'before' && !action.standalone && !current.steps ? await pick(person, action.entity, current.ids) : [];
        /* A record can move past an action without touching what it writes: a paid invoice is not reminded. */
        const passed = records.some((record) => {
          if (!current.ids.includes(record.id)) return false;
          const its = paramsFor(action, record, current.params, today(person));
          return !its.ok || action.skip(record.values, its.params) !== null;
        });
        if (now_ !== 'before' || passed) throw new AppError('stale', 'This has changed since it was shown, so nothing was written. Ask for it again to see it as it is now.');
        await save({ ...current, started: true, asked: false });
        /* Several are written in their order, each through its own action's handler, as it was worked out. */
        if (current.steps) for (const [index, each] of current.steps.entries()) await write(app.action(each.action)!, each.changes, { person, action: each.action, params: each.params, key: `${id}:${index}`, undo: false });
        else await write(action, current.changes, { person, action: action.id, params: current.params, key: id, undo: false });
      }
      const standingPermission = actionsOf(current).every((each) => permissionOf(settings, app.action(each)!) === 'always') ? 'always' : 'once';
      /* The line's records first, packed and apart from it, kept for as long as the line can be undone: a line without them could never be taken back. */
      await store.set(keys.changes(teamOf(person), id), packChanges(current.changes), undoFor === undefined ? {} : { ttlSeconds: Math.ceil(undoFor / 1000) + PREVIEW_SECONDS });
      await store.push(
        keys.log(teamOf(person)),
        {
          id,
          team: teamOf(person),
          action: action.id,
          title: current.done,
          at: new Date(now()).toISOString(),
          person: person.name,
          source: current.source,
          ...(current.source === 'page' ? {} : { client: current.client ?? app.assistant, permission: standingPermission }),
          facts: current.steps ? current.steps.flatMap((each) => each.facts) : current.facts,
          params: current.params,
          ...(current.steps ? { actions: actionsOf(current) } : {}),
          ...(await placeMade(person, current)),
        } satisfies HeldEntry,
        LOG_MAX
      );
      return true;
    });
    return look(person, id);
  };

  /* An outside agent's is made by its apply_change or by the person's yes (`carryOut`), never at the preview, so only the app's own assistant's are made here. */
  const settle: AppServer['settle'] = async (person, shown) => (shown.source === 'assistant' && shown.status === 'open' && shown.step.step === 'apply' ? confirm(person, shown.id) : shown);

  const undo: AppServer['undo'] = async (person, id, by = { source: 'page' }) => {
    const undoId = await once(`undo:${teamOf(person)}:${id}`, async () => {
      const entries = await entriesOf(person);
      const entry = entries.find((row) => row.id === id);
      const action = entry && app.action(entry.action);
      if (!entry || !action || entry.undoes) throw new AppError('not-found', 'There is no change by that id to undo.');
      const mine = `undo-${id}`;
      if (entries.some((row) => row.id === mine)) return mine;
      const all = (entry.actions ?? [entry.action]).map((each) => app.action(each)).filter((each): each is AppAction => Boolean(each));
      const never = all.map((each) => each.undo).find((each) => typeof each === 'object');
      if (typeof never === 'object') throw new AppError('irreversible', `This cannot be undone: ${never.irreversible}`);
      if (!young(entry.at)) throw new AppError('closed', 'This change was made too long ago to undo.');
      if (by.agent) {
        const settings = await permissions(person, by.agent.id);
        const stopped = all.find((each) => actionBlockedBy(settings, each));
        if (stopped) throw new AppError('blocked', `${stopped.label} is blocked for ${by.agent.name}, so its undo is too.`);
      }
      /* The line's records, from beside it (or from the line itself, for one kept before they were split). */
      const made = entry.changes ?? unpackChanges((await store.get([keys.changes(teamOf(person), id)]))[0] as PackedChanges | null);
      if (!made.length) throw new AppError('closed', 'This change was made too long ago to undo.');
      const back = reverseChanges(made);
      const now_ = await standing(person, back);
      /* Some of it has changed since. Where every action in it takes its fields back one by one, what still stands as the change left it is put back and the rest is left; otherwise it is all or nothing. */
      let kept = 0;
      if (now_ === 'moved') {
        if (!all.every((each) => each.undo === 'fields')) throw new AppError('stale', 'These records have changed since, so this can no longer be undone by itself.');
        const still = await stillStanding(person, back);
        if (!still.changes.length) throw new AppError('stale', 'Everything this changed has been changed again since, so there is nothing of it left to undo.');
        kept = still.left;
        await write(action, still.changes, { person, action: action.id, params: entry.params, key: mine, undo: true });
      } else if (now_ === 'before') await write(action, back, { person, action: action.id, params: entry.params, key: mine, undo: true });
      await store.push(
        keys.log(teamOf(person)),
        {
          id: mine,
          team: teamOf(person),
          action: entry.action,
          title: `Undid: ${entry.title}`,
          at: new Date(now()).toISOString(),
          person: person.name,
          source: by.source,
          ...(by.source === 'page' ? {} : { client: by.agent?.name ?? app.assistant }),
          /* An undo is never itself undone, so its records are not kept. */
          params: entry.params,
          ...(kept ? { kept } : {}),
          undoes: id,
        } satisfies HeldEntry,
        LOG_MAX
      );
      return mine;
    });
    const entries = await entriesOf(person);
    const entry = entries.find((row) => row.id === undoId);
    if (!entry) throw new AppError('not-found', 'That undo is no longer in the log.');
    return publicEntry(entry, undoneIn(entries));
  };

  /* ---- agents ---- */

  const connect: AppServer['connect'] = async (person, name, { kind = 'mcp', agent: again } = {}) => {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24));
    const key = `rift_${[...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
    const at = new Date(now()).toISOString();
    const listed = await agentsOf(person);
    const before = again ? listed.find((row) => row.id === again) : undefined;
    if (again && !before) throw new AppError('not-found', 'That agent is no longer on the list. Connect it as a new one.');
    const id = before?.id ?? globalThis.crypto.randomUUID();
    let unique = before?.name ?? (name.trim().slice(0, 60) || 'Agent');
    if (!before) {
      /* Two of one kind are told apart by number, since each has permissions of its own. */
      const taken = new Set(listed.map((row) => row.name));
      for (let count = 2, asked = unique; taken.has(unique); count += 1) unique = `${asked} ${count}`;
    }
    /* Kept as its digest: the store never holds a key that opens anything. The agent names its one live key, so an older one stays shut. */
    const held = await digest(key);
    await store.set(`key:${held}`, { person, agent: unique, id }, { ttlSeconds: KEY_SECONDS });
    await store.set(keys.agent(person.id, id), held, { ttlSeconds: KEY_SECONDS });
    if (before) await store.set(keys.listed(id), { at });
    else await store.push(keys.agents(person), { id, name: unique, kind: /^[a-z0-9-]{1,20}$/.test(kind) ? kind : 'mcp', at }, AGENTS_MAX);
    return { key, id };
  };
  const disconnect: AppServer['disconnect'] = async (person, agent) => {
    await store.remove(keys.agent(person.id, agent));
    /* Its permissions go with its access: connected again, it starts afresh. */
    await forgetSettings(person, agent);
  };
  const remove: AppServer['remove'] = async (person, agent) => {
    if (!(await agentsOf(person)).some((row) => row.id === agent)) throw new AppError('not-found', 'That agent is not on the list.');
    await disconnect(person, agent);
    await store.remove(keys.used(agent));
    await store.set(keys.listed(agent), { gone: true });
  };

  const whoseKey: AppServer['whoseKey'] = async (request) => {
    const key = /^Bearer\s+(rift_[0-9a-f]{48})$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!key) return null;
    const held = await digest(key);
    const found = (await store.get([`key:${held}`]))[0] as { person: AppPerson; agent: string; id: string } | null;
    if (!found || (await store.get([keys.agent(found.person.id, found.id)]))[0] !== held) return null;
    await store.set(keys.used(found.id), new Date(now()).toISOString(), { ttlSeconds: KEY_SECONDS });
    /* The zone they are in now, not the one they were in when it was connected. */
    const { timeZone: before, ...rest } = found.person;
    const person = await placed(rest);
    return { person: person.timeZone || !before ? person : { ...person, timeZone: before }, agent: { id: found.id, name: found.agent } };
  };

  /* The page's screen is believed for half a minute: a tab that closed stops reporting, and an agent is told nobody is there. */
  const screen: AppServer['screen'] = async (person) => {
    const [held] = (await store.get([keys.screen(person)])) as (AppScreen | null)[];
    return held && now() - Date.parse(held.at) <= SCREEN_SECONDS * 1000 ? held : null;
  };
  const reportScreen: AppServer['reportScreen'] = async (person, { path, controls }) => {
    await store.set(keys.screen(person), { path, controls, at: new Date(now()).toISOString() } satisfies AppScreen, { ttlSeconds: SCREEN_SECONDS });
  };
  const showOnPage: AppServer['show'] = async (person, agent, request) => {
    const made: AppShow = { id: crypto.randomUUID(), agent: agent.name, ...request, at: new Date(now()).toISOString() };
    /* One short-lived value, not a list: a list has no life of its own in a store, and nothing here is worth keeping past the minute a page has to act on it. */
    const [held] = (await store.get([keys.shows(person)])) as (AppShow[] | null)[];
    const fresh = (held ?? []).filter((row) => row?.id && now() - Date.parse(row.at) <= SHOW_SECONDS * 1000);
    await store.set(keys.shows(person), [...fresh, made].slice(-SHOWS_MAX), { ttlSeconds: SHOW_SECONDS * 2 });
    return made;
  };
  const shown: AppServer['shown'] = async (_person, id) => {
    await store.set(keys.shown(id), true, { ttlSeconds: SHOW_SECONDS * 2 });
  };
  /* What the page has still to do: asked in the last minute, and not yet done. */
  const showsFor = async (person: AppPerson): Promise<AppShow[]> => {
    const [held] = (await store.get([keys.shows(person)])) as (AppShow[] | null)[];
    const recent = (held ?? []).filter((row) => row?.id && now() - Date.parse(row.at) <= SHOW_SECONDS * 1000);
    if (!recent.length) return [];
    const done = await store.get(recent.map((row) => keys.shown(row.id)));
    return recent.filter((_row, index) => !done[index]);
  };

  const state: AppServer['state'] = async (person) => {
    const [entries, askIds, agents, shows] = await Promise.all([
      log(person),
      store.range(keys.asks(person), ASKS_MAX) as Promise<string[]>,
      agentsOf(person),
      showsFor(person),
    ]);
    const actors: AppActor[] = [HOST, ...agents.filter((agent) => agent.status === 'connected').map((agent) => agent.id)];
    const settings = await Promise.all(actors.map((actor) => permissions(person, actor)));
    const rows = (settings: ActionPermissions): AppPermissionRow[] =>
      app.actions.map((action) => {
        const by = actionBlockedBy(settings, action);
        return { id: action.id, label: action.label, icon: action.icon, feature: action.feature, category: action.category, ...(action.details ? { details: action.details } : {}), permission: permissionOf(settings, action), locked: by !== null && by !== action.id, changed: permissionOf({ ...settings, blocked: by === action.id ? [action.id] : [] }, action) !== startingPermission(action) };
      });
    const waiting = ((await store.get(askIds.map((id) => keys.preview(id)))) as (StoredPreview | null)[]).map(thawed);
    const open = await Promise.all(waiting.filter((row): row is HeldPreview => Boolean(row?.asked && !row.answer && !row.dismissed)).map((row) => show(person, row)));
    return {
      name: app.name,
      assistant: app.assistant,
      person: { id: person.id, name: person.name },
      ...(app.permissionsPath ? { permissionsPath: app.permissionsPath } : {}),
      features: app.features.map(({ id, label, icon, path, about }) => ({ id, label, ...(icon ? { icon } : {}), ...(path ? { path } : {}), ...(about ? { about } : {}) })),
      pages: app.pages.map(({ id, label, path, icon }) => ({ id, label, path, ...(icon ? { icon } : {}) })),
      permissions: { assistant: [], ...Object.fromEntries(actors.map((actor, index) => [actor, rows(settings[index])])) },
      log: entries,
      asks: open.filter((row) => row.step.step === 'ask'),
      shows,
      agents,
      timeZone: zoneOf(person),
      today: today(person),
    };
  };

  const server: AppServer = {
    app,
    chat: { tools: [], system: `You are ${/^assistant$/i.test(app.assistant) ? 'the assistant' : app.assistant} in ${app.name}.\n\n${appGuide(app)}\n\n${ASSISTANT_RULES}`, lines: (person, at) => requestLines(server, person, at) },
    form,
    locale,
    today,
    withTimeZone: (person) => placed(person),
    whoIs: async (request) => {
      const person = await options.person(request);
      return person && placed(person, request.headers.get(TIME_ZONE_HEADER));
    },
    whoseKey,
    used: async (agent) => void (await store.set(keys.used(agent), new Date(now()).toISOString(), { ttlSeconds: KEY_SECONDS })),
    read,
    pick,
    ...(data.changed ? { changed: async (person: AppPerson) => Object.fromEntries(await Promise.all(app.entities.map(async (entity) => [entity.id, await data.changed!(entity.id, person)] as const))) } : {}),
    state,
    log,
    setPermission,
    resetPermissions,
    permissions,
    preview,
    previewSequence,
    look,
    answer,
    dismiss,
    confirm,
    settle,
    ask,
    undo,
    screen,
    reportScreen,
    show: showOnPage,
    shown,
    connect,
    disconnect,
    remove,
  };
  server.chat.tools = appTools(server, 'assistant');
  return server;
}

/** A record as an assistant or an agent reads it: its id, its name and its named fields, as they are stored. */
export function readable(app: AppDefinition, kind: string, record: ActionRecord): Record<string, unknown> {
  const entity = app.entity(kind)!;
  const shown = Object.fromEntries(Object.entries(record.values).filter(([key, value]) => !entity.fields[key]?.hidden && value !== undefined && typeof value !== 'function'));
  const name = nameOf(entity, record);
  return { id: record.id, ...(name === record.id ? {} : { name }), ...shown };
}

