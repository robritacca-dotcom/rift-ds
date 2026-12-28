/**
 * An app joined by a short code, for an agent that cannot send a key.
 *
 * The app's own MCP route wants a key in a header (`createAppMcpHandler`),
 * which some agents can send and others cannot: a connector added in a chat
 * app's settings often has no place for one. A code reaches any of them. The
 * person reads it off their page and gives it to their agent, and whatever
 * serves the agent (one shared connector for several apps, say) passes it
 * here with each call.
 *
 * A code names one person's records and nothing else. Each agent that joins
 * by it is connected in the app under the name it gives, exactly as one that
 * came with a key: it has permissions of its own, its changes are logged as
 * its, and a change on Ask first is put to the person on their page. Every
 * call here is one of the app's own agent tools (`appTools(server, 'agent')`),
 * run as that person and that agent, so nothing is read or written any other
 * way.
 */

import { AppError, appTools, type AgentIdentity, type AppServer } from './server';
import type { AppPerson, AppStore } from './store';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const DAY = 60 * 60 * 24;

export interface AppPairingOptions {
  server: AppServer;
  /** Where codes and the agents joined by them are kept: the app's own store will do. */
  store: AppStore;
  /** The person a code's holder is, from whatever names them in your app: a visitor's id, a session's user. */
  personOf: (holder: string) => AppPerson;
  /** What a code starts with, so one connector serving several apps can tell whose a code is: two to six letters. "APP" when left out. */
  prefix?: string;
  /** How long a code lasts after it was last asked for, in seconds. A day when left out. */
  ttlSeconds?: number;
  /** What an agent is told when a code opens nothing: say where the person finds the current one. */
  gone?: string;
}

export interface AppPairing {
  /** Whether a value is one of this app's codes, by its shape and prefix alone. It reads nothing. */
  isCode: (value: unknown) => boolean;
  /** The code a holder's records are joined by: the one they have, or a new one. Asking again keeps it alive. */
  codeFor: (holder: string) => Promise<string>;
  /** Whose records a code opens, as `codeFor` was given them, or null when it opens nothing: for a page that is handed a code and should show those records. It reads the code and keeps it alive no longer. */
  holderOf: (code: string) => Promise<string | null>;
  /** The person a code acts for and the agent of that name, connected once and found again after. */
  join: (code: string, name?: string) => Promise<{ person: AppPerson; agent: AgentIdentity }>;
  /** One of the app's agent tools, as that agent, for that person: what it returned, read from its JSON. An agent whose connection has run out is connected again, once, under the same name. A tool that fails throws its reason. */
  call: (code: string, name: string | undefined, tool: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

/** Joins agents to an app by a code. */
export function createAppPairing({ server, store, personOf, prefix = 'APP', ttlSeconds = DAY, gone = 'That code opens nothing: it may have expired. The person’s page shows the current one.' }: AppPairingOptions): AppPairing {
  if (!/^[A-Z]{2,6}$/.test(prefix)) throw new Error(`A pairing prefix is two to six capital letters, and "${prefix}" is not.`);
  const shape = new RegExp(`^${prefix}-[${ALPHABET}]{${CODE_LENGTH}}$`);
  const read = (value: unknown) => (typeof value === 'string' && shape.test(value.trim().toUpperCase()) ? value.trim().toUpperCase() : null);
  const tools = appTools(server, 'agent');
  const keys = { of: (holder: string) => `pairof:${holder}`, code: (code: string) => `paircode:${code}`, agent: (code: string, name: string) => `pairagent:${code}:${name.toLowerCase()}` };

  const join: AppPairing['join'] = async (value, name) => {
    const code = read(value);
    const held = code ? ((await store.get([keys.code(code)]))[0] as { holder: string } | null) : null;
    if (!code || !held) throw new AppError('not-found', gone);
    const person = personOf(held.holder);
    const called = name?.trim() || 'Agent';
    const known = (await store.get([keys.agent(code, called)]))[0] as AgentIdentity | null;
    if (known) return { person, agent: known };
    const { id } = await server.connect(person, called);
    /* The app tells two of one name apart by number, so the name it kept is the one to act under. */
    const kept = (await server.state(person)).agents.find((row) => row.id === id)?.name ?? called;
    const agent = { id, name: kept };
    await store.set(keys.agent(code, called), agent, { ttlSeconds });
    return { person, agent };
  };

  return {
    isCode: (value) => read(value) !== null,
    holderOf: async (value) => {
      const code = read(value);
      return code ? (((await store.get([keys.code(code)]))[0] as { holder: string } | null)?.holder ?? null) : null;
    },
    codeFor: async (holder) => {
      const held = (await store.get([keys.of(holder)]))[0] as string | null;
      const code = held ?? `${prefix}-${[...globalThis.crypto.getRandomValues(new Uint8Array(CODE_LENGTH))].map((byte) => ALPHABET[byte % ALPHABET.length]).join('')}`;
      await store.set(keys.of(holder), code, { ttlSeconds });
      await store.set(keys.code(code), { holder }, { ttlSeconds });
      return code;
    },
    join,
    call: async (value, name, tool, args) => {
      const one = tools.find((row) => row.name === tool);
      if (!one) throw new AppError('not-found', `There is no tool "${tool}". The tools are ${tools.map((row) => row.name).join(', ')}.`);
      const run = async () => {
        const at = await join(value, name);
        await server.used(at.agent.id);
        return { at, json: JSON.parse((await one.run(args, at)).text) as Record<string, unknown> };
      };
      const first = await run();
      let { json } = first;
      if (typeof json.error === 'string' && /not connected/i.test(json.error)) {
        await server.connect(first.at.person, first.at.agent.name, { agent: first.at.agent.id }).catch(() => undefined);
        ({ json } = await run());
      }
      if (typeof json.error === 'string') throw new AppError('invalid', json.error);
      return json;
    },
  };
}
