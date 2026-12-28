/**
 * The family demo behind the site's shared demo tools (`demo_*`, lib/demos/mcp.ts):
 * the shared bridge (lib/demos/appBridge.ts) over its own app, its store and its words.
 */

import { createAppBridge } from "@/lib/demos/appBridge";
import { FAMILY_PATH } from "./features";
import { FAMILY_ON, familyServer, personOf } from "./server";
import { familyStore } from "./store";

const bridge = createAppBridge({
  id: "family",
  label: "Family",
  pitch: "A family's bank: one fictional household's accounts across their banks, with the parents' controls over the children's.",
  prefix: "FAM",
  place: "household",
  asksFor: "the ones that move money",
  kinds: "accounts, transactions, bills and the rest",
  defaultKind: "accounts",
  exampleTable: "transactions",
  path: FAMILY_PATH,
  on: () => FAMILY_ON,
  server: familyServer,
  /* The same memory the app's server keeps: Redis on the live site, the process's own in development. */
  store: familyStore("family-demo"),
  personOf,
});

export const isFamilyCode = bridge.isCode;
export const familyCodeFor = bridge.codeFor;
export const familyTools = bridge.tools;
export const FAMILY_LISTING = bridge.listing;
