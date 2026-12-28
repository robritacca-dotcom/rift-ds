/**
 * The Shop behind the site's shared demo tools (`demo_*`), on the framework:
 * an agent joins a visitor's Shop by a short code, and every call is one of
 * the app's own agent tools. It is the same bridge the Family demo uses
 * (../app-bridge.ts over `createAppPairing`), given the Shop's server.
 *
 * A Shop's code starts SHOP-, and the site's demo tools pass any such code
 * here (../mcp.ts). The Shop's page does not hand one out yet: its Connect
 * panel still opens the Shop's own store (a RIFT- code, ../rift.ts) and moves
 * here next (plans/master-plan.md).
 */

import { createAppPairing, type AppServer, type AppStore } from "rift-ds/app/server";
import { appDemoTools } from "../app-bridge";
import { demoApp } from "../apps";
import { demoManifest } from "../manifest";
import type { OrderEdits } from "@/lib/order-actions";
import { editsFrom } from "./chat-view";
import { shopKept, shopPerson, shopServer } from "./server";
import { freshVisitor } from "./visitor";

const DAY = 60 * 60 * 24;

/* What the Shop says of itself beyond its records and actions, from its app manifest (../manifest.ts), the one its own assistant reads: what each page shows, the parts on them, its controls, its actions with what each takes, its workflows and its rules. */
const shopOverview = (origin: string, code: string) => {
  const manifest = demoManifest("rift");
  const tables = demoApp("rift")?.tables.forAgents() ?? {};
  return {
    about: manifest.summary,
    parts: manifest.parts,
    pages: manifest.pages.map((page) => ({ id: page.id, title: page.title, about: page.description, url: `${origin}${page.path}?store=${code}`, ...(page.shows?.length ? { shows: page.shows } : {}) })),
    tables,
    controls: manifest.controls.map(({ label, where, does, actions }) => ({ label, where, does, ...(actions ? { actions } : {}) })),
    actions: manifest.actions,
    ...(manifest.workflows.length ? { workflows: manifest.workflows } : {}),
    rules: manifest.instructions,
  };
};

/** The Shop's pairing and demo tools, over its server and store. */
export function createShopBridge({ server, store, on = () => true }: { server: AppServer; store: AppStore; on?: () => boolean }) {
  const pairing = createAppPairing({
    server,
    store,
    personOf: shopPerson,
    prefix: "SHOP",
    ttlSeconds: DAY,
    gone: "That code does not open a Shop: it may have expired, or the demo was reset. The person's page shows the current one under MCP in its top bar.",
  });
  return {
    pairing,
    tools: appDemoTools({ label: "Shop", server, pairing, path: "/demo", on, more: shopOverview, joined: "This is the person's own shop, over sample records: their page shows every change you make, and asks them first for the ones that refund, delete or change prices." }),
  };
}

const served = createShopBridge({ server: shopServer, store: shopKept });

/** Whether a store code is a Shop's on the framework. */
export const isShopCode = (value: unknown): boolean => served.pairing.isCode(value);
/** The code a visitor's Shop is joined by: the one it has, or a new one. */
export const shopCodeFor = (visitor: string): Promise<string> => served.pairing.codeFor(visitor);
/** The visitor whose Shop a code opens, or null. */
export const shopVisitorOf = (code: string): Promise<string | null> => served.pairing.holderOf(code);
/** A Shop nobody has yet, for an agent that starts the demo itself: its code, which the link it hands the person joins their browser to. */
export const openShop = (): Promise<string> => served.pairing.codeFor(freshVisitor());
/** What the visitor behind a code has changed, as the edits the Shop's own reads lay over the ledger, for the agent of that name: joined, and noted as having called, as any of its calls is. */
export async function shopEditsFor(code: string, name: string | undefined): Promise<OrderEdits> {
  const { person, agent } = await served.pairing.join(code, name);
  await shopServer.used(agent.id);
  return editsFrom(await shopServer.changed!(person));
}
/** The demo tools, for a Shop's code. */
export const shopTools = served.tools;
