/**
 * The Rift demo with agents connected, for the Demo page's pictures of Activity and
 * Permissions: a new visit has none, so a live preview of Permissions would be an
 * empty page. It is the demo's own server half over its seeded year of changes
 * (rift-history.ts) and the agents that made them, so every setting is drawn the
 * way a real one is.
 *
 * `DemoAppProvider` (components/demos/permissions.tsx) loads it only inside a
 * frame whose address asks with `?sample=1`; the demo itself never shows it, and
 * nothing here is stored or sent. Each picture is a read: a press changes nothing.
 */

import { connectApp, type AppConnection } from "rift-ds/app/client";
import { createMemoryStore, type AppAgent, type AppState } from "rift-ds/app/server";
import type { ActionPermission } from "rift-ds/chat/actions";
import { demoById } from "@/data/demos";
import { createDemoServer } from "./app";
import { HISTORY_AGENTS } from "./rift-history";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

interface SampleAgent {
  name: string;
  kind: string;
  status: AppAgent["status"];
  /** Hours ago it last called. */
  used: number;
  /** What it may do, by an action's place in the catalogue; the rest ask first. */
  permissions: readonly ActionPermission[];
}

const AGENTS: readonly SampleAgent[] = [
  { name: "Claude", kind: "mcp", status: "connected", used: 0.2, permissions: ["always", "ask", "always"] },
  { name: "ChatGPT", kind: "mcp", status: "connected", used: 3, permissions: ["always", "blocked", "ask"] },
  { name: "Cursor", kind: "mcp", status: "connected", used: 26, permissions: ["ask", "blocked", "blocked"] },
];

/* When each was connected: the history's own, so its lines never come before it. */
const joinedOf = (name: string) => HISTORY_AGENTS.find((agent) => agent.name === name)?.joined ?? 0;

/** An agent's place in the picture's address: `/demo/permissions?sample=1#claude` opens it. */
const slugOf = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

/** The demo's connection over the made-up year. */
export async function sampleVisit(demo: string): Promise<AppConnection> {
  const now = Date.now();
  const person = { id: "sample", name: demoById(demo)!.roles[0].person };
  const connection = connectApp({ person, server: createDemoServer(demo, { store: createMemoryStore(), person, events: () => [], undo: () => {} }) });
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
        return sample ? { ...agent, id: slugOf(sample.name), at: new Date(now - joinedOf(sample.name) * DAY).toISOString(), lastUsed: new Date(now - sample.used * HOUR).toISOString() } : agent;
      }),
    };
    return dated;
  };
  return { ...connection, getState };
}
