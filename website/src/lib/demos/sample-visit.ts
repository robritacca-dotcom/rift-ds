/**
 * A year in the Rift demo, made up, for the Demo page's pictures of Activity and
 * Permissions: a new visit has neither, so a live preview of either would be an
 * empty page. It is the demo's own server half over a made-up log and made-up
 * agents, so every line is worded, and every setting drawn, the way a real one is.
 *
 * `DemoAppProvider` (components/demos/permissions.tsx) loads it only inside a
 * frame whose address asks with `?sample=1`; the demo itself never shows it, and
 * nothing here is stored or sent. Each picture is a read: a press changes nothing.
 */

import { connectApp, type AppConnection } from "rift-ds/app/client";
import { createMemoryStore, type AppAgent, type AppState } from "rift-ds/app/server";
import type { ActionPermission } from "rift-ds/chat/actions";
import { demoById } from "@/data/demos";
import { ledgerRows } from "@/data/order-ledger";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type ChangeEvent } from "@/lib/order-actions";
import { createDemoServer } from "./app";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** As many lines as the log lists. */
const CHANGES = 190;

/** The same draw every time, so the picture does not change between two looks. */
function draws(seed: number) {
  let at = seed;
  return () => {
    at = (at * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return at / 4_294_967_296;
  };
}

interface SampleAgent {
  name: string;
  kind: string;
  status: AppAgent["status"];
  /** Days ago it was connected, and hours ago it last called. */
  joined: number;
  used: number;
  /** What it may do, by an action's place in the catalogue; the rest ask first. */
  permissions: readonly ActionPermission[];
}

const AGENTS: readonly SampleAgent[] = [
  { name: "Claude", kind: "mcp", status: "connected", joined: 312, used: 0.2, permissions: ["always", "ask", "always"] },
  { name: "ChatGPT", kind: "mcp", status: "connected", joined: 204, used: 3, permissions: ["always", "blocked", "ask"] },
  { name: "Cursor", kind: "mcp", status: "connected", joined: 96, used: 26, permissions: ["ask", "blocked", "blocked"] },
  { name: "Returns bot", kind: "api", status: "connected", joined: 58, used: 1, permissions: ["blocked", "ask", "always"] },
  { name: "Nightly fulfilment", kind: "cli", status: "disconnected", joined: 280, used: 24 * 41, permissions: [] },
];

/** An agent's place in the picture's address: `/demo/permissions?sample=1#claude` opens it. */
const slugOf = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

function sampleEvents(now: number): ChangeEvent[] {
  const draw = draws(7);
  const orders = ledgerRows();
  const events: ChangeEvent[] = [];
  const taken = new Set<string>();
  const times = Array.from({ length: CHANGES }, () => {
    /* Busier lately, quiet at weekends, inside a working day. */
    let at = now - Math.pow(draw(), 1.35) * 360 * DAY - HOUR;
    const weekday = new Date(at).getUTCDay();
    if ((weekday === 0 || weekday === 6) && draw() < 0.75) at -= 2 * DAY;
    return at;
  }).sort((a, b) => a - b);
  times.forEach((at, index) => {
    const action = ORDER_ACTION_IDS[Math.floor(draw() * ORDER_ACTION_IDS.length)];
    const count = draw() < 0.6 ? 1 : 2 + Math.floor(draw() * 4);
    const from = Math.floor(draw() * orders.length);
    const ids: string[] = [];
    for (let i = 0; i < orders.length && ids.length < count; i += 1) {
      const row = orders[(from + i) % orders.length];
      if (taken.has(row.id) || ORDER_ACTIONS[action].skip(row.values)) continue;
      taken.add(row.id);
      ids.push(row.id);
    }
    if (ids.length === 0) return;
    const who = draw();
    const agents = AGENTS.filter((agent) => agent.joined * DAY > now - at);
    const agent = agents[Math.floor(draw() * agents.length)];
    const approved = draw() < 0.5 ? ("always" as const) : ("once" as const);
    const id = `sample-${index}`;
    if (who < 0.3 || (who >= 0.62 && !agent)) events.push({ kind: "change", id, action, ids, source: "bar", at });
    else if (who < 0.62) events.push({ kind: "change", id, action, ids, source: "chat", at, approved });
    else events.push({ kind: "change", id, action, ids, source: "mcp", client: agent.name, at, approved });
    if (draw() < 0.06) events.push({ kind: "undo", id: `${id}-undo`, change: id, source: "bar", at: at + HOUR / 6 });
  });
  return events.sort((a, b) => a.at - b.at);
}

/** The demo's connection over the made-up year. */
export async function sampleVisit(demo: string): Promise<AppConnection> {
  const now = Date.now();
  const person = { id: "sample", name: demoById(demo)!.roles[0].person };
  const events = sampleEvents(now);
  const connection = connectApp({ person, server: createDemoServer(demo, { store: createMemoryStore(), person, events: () => events, undo: () => {} }) });
  await connection.refresh();
  const actions = connection.getState()?.permissions.assistant.map((row) => row.id) ?? [];
  const drawn = new Map<string, SampleAgent>();
  for (const agent of AGENTS) {
    const { id } = await connection.connectAgent(agent.name, { kind: agent.kind });
    drawn.set(id, agent);
    for (const [index, permission] of agent.permissions.entries()) {
      if (permission !== "ask" && actions[index]) await connection.setPermission(actions[index], permission, id);
    }
    if (agent.status === "disconnected") await connection.disconnectAgent(id);
  }
  /* The dates are the sample's: the store dates everything today. One object for one read, as a store subscription needs. */
  let read: AppState | null = null;
  let dated: AppState | null = null;
  const getState = () => {
    const state = connection.getState();
    if (state === read) return dated;
    read = state;
    dated = state && {
      ...state,
      permissions: { ...state.permissions, ...Object.fromEntries([...drawn].flatMap(([id, sample]) => (state.permissions[id] ? [[slugOf(sample.name), state.permissions[id]]] : []))) },
      agents: state.agents.map((agent) => {
        const sample = drawn.get(agent.id);
        return sample ? { ...agent, id: slugOf(sample.name), at: new Date(now - sample.joined * DAY).toISOString(), lastUsed: new Date(now - sample.used * HOUR).toISOString() } : agent;
      }),
    };
    return dated;
  };
  return { ...connection, getState };
}
