/**
 * The family demo behind the site's shared demo tools (`demo_*`, lib/demos/mcp.ts),
 * so an agent joins a household the way it joins the Shop: by a short code the
 * person reads off their page, through the one connector they already have.
 *
 * It writes nothing of its own. Joining by a code is the framework's
 * (`createAppPairing`, rift-ds/app/server), and the wording between the demo
 * tools and the app's is the one bridge every demo on the framework shares
 * (../app-bridge.ts). This file says which app, under which prefix, and where
 * its page is.
 */

import { createAppPairing } from "rift-ds/app/server";
import { appDemoTools } from "../app-bridge";
import { FAMILY_CODE_PREFIX, FAMILY_PATH } from "./features";
import { FAMILY_ON, familyServer, personOf } from "./server";
import { DAY, familyStore } from "./store";

const PREFIX = FAMILY_CODE_PREFIX;

const pairing = createAppPairing({
  server: familyServer,
  /* The same memory the app's server keeps: Redis on the live site, the process's own in development. */
  store: familyStore("family-demo"),
  personOf,
  prefix: PREFIX,
  ttlSeconds: DAY,
  gone: "That code does not open a Family household: it may have expired, or the demo was reset. The person's page shows the current one under MCP in its top bar.",
});

/** Whether a store code is a family household's. */
export const isFamilyCode = (value: unknown): boolean => pairing.isCode(value);

/** The code a visitor's household is joined by: the one it has, or a new one. Kept as long as the household is used. */
export const familyCodeFor = (visitor: string): Promise<string> => pairing.codeFor(visitor);

/** The demo tools, for a family household's code. */
export const familyTools = appDemoTools({
  label: "Family",
  server: familyServer,
  pairing,
  path: FAMILY_PATH,
  on: () => FAMILY_ON,
  joined: "This is the person's own household: their page shows every change you make, and asks them first for the ones that move money.",
});

/** What demo_list says of this demo: it is joined, never opened, by an agent. */
export const FAMILY_LISTING = { id: "family", label: "Family", pitch: "A family's bank: one fictional household's accounts across their banks, with the parents' controls over the children's.", joins: `By a code only: the person opens ${FAMILY_PATH}, presses MCP in the top bar, and gives you the code it shows (it starts ${PREFIX}-). Pass it to demo_start as code.` };
