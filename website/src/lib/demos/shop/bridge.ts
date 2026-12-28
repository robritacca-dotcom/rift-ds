/**
 * The Shop behind the site's shared demo tools (`demo_*`), on the framework:
 * an agent joins a visitor's Shop by a short code, and every call is one of
 * the app's own agent tools. It is the same bridge the Family demo uses
 * (../app-bridge.ts over `createAppPairing`), given the Shop's server.
 *
 * Nothing serves it yet. An agent on the Shop still goes through the Shop's
 * own engine (../rift.ts), which the page shares, and moves here with the
 * page (plans/master-plan.md, stage 7): until then the two would not show the
 * same records.
 */

import { createAppPairing, type AppServer, type AppStore } from "rift-ds/app/server";
import { appDemoTools } from "../app-bridge";
import { shopPerson } from "./server";

const DAY = 60 * 60 * 24;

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
    tools: appDemoTools({ label: "Shop", server, pairing, path: "/demo", on, joined: "This is the person's own shop, over sample records: their page shows every change you make, and asks them first for the ones that refund, delete or change prices." }),
  };
}
