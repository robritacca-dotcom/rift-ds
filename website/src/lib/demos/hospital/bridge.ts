/**
 * The hospital demo behind the site's shared demo tools (`demo_*`, lib/demos/mcp.ts),
 * so an agent joins a department by the short code the person reads off their page.
 *
 * It writes nothing of its own. Joining by a code is the framework's
 * (`createAppPairing`, rift-ds/app/server), and the wording between the demo
 * tools and the app's is the one bridge every demo on the framework shares
 * (../app-bridge.ts). This file says which app, under which prefix, and where
 * its page is.
 */

import { createAppPairing } from "rift-ds/app/server";
import { appDemoTools } from "../app-bridge";
import { HOSPITAL_CODE_PREFIX, HOSPITAL_PATH } from "./features";
import { HOSPITAL_ON, hospitalServer, personOf } from "./server";
import { DAY, hospitalStore } from "./store";

const PREFIX = HOSPITAL_CODE_PREFIX;

const pairing = createAppPairing({
  server: hospitalServer,
  /* The same memory the app's server keeps: Redis on the live site, the process's own in development. */
  store: hospitalStore("hospital-demo"),
  personOf,
  prefix: PREFIX,
  ttlSeconds: DAY,
  gone: "That code does not open a Hospital department: it may have expired, or the demo was reset. The person's page shows the current one under MCP in its top bar.",
});

/** Whether a store code is a hospital department's. */
export const isHospitalCode = (value: unknown): boolean => pairing.isCode(value);

/** The code a visitor's department is joined by: the one it has, or a new one. Kept as long as the department is used. */
export const hospitalCodeFor = (visitor: string): Promise<string> => pairing.codeFor(visitor);

/** The demo tools, for a hospital department's code. */
export const hospitalTools = appDemoTools({
  label: "Hospital",
  server: hospitalServer,
  pairing,
  path: HOSPITAL_PATH,
  on: () => HOSPITAL_ON,
  joined: "This is the person's own department: their page shows every change you make, and asks them first for a triage or a reassessment.",
});

/** What demo_list says of this demo: it is joined, never opened, by an agent. */
export const HOSPITAL_LISTING = { id: "hospital", label: "Hospital", pitch: "An emergency department's front desk: one fictional evening of patients checked in and triaged.", joins: `By a code only: the person opens ${HOSPITAL_PATH}, presses MCP in the top bar, and gives you the code it shows (it starts ${PREFIX}-). Pass it to demo_start as code.` };
