/**
 * The hospital demo behind the site's shared demo tools (`demo_*`, lib/demos/mcp.ts):
 * the shared bridge (lib/demos/appBridge.ts) over its own app, its store and its words.
 */

import { createAppBridge } from "@/lib/demos/appBridge";
import { HOSPITAL_PATH } from "./features";
import { HOSPITAL_ON, hospitalServer, personOf } from "./server";
import { hospitalStore } from "./store";

const bridge = createAppBridge({
  id: "hospital",
  label: "Hospital",
  pitch: "An emergency department's front desk: one fictional evening of patients checked in and triaged.",
  prefix: "HSP",
  place: "department",
  asksFor: "a triage or a reassessment",
  kinds: "visits and patients",
  defaultKind: "visits",
  exampleTable: "arrivals",
  path: HOSPITAL_PATH,
  on: () => HOSPITAL_ON,
  server: hospitalServer,
  /* The same memory the app's server keeps: Redis on the live site, the process's own in development. */
  store: hospitalStore("hospital-demo"),
  personOf,
});

export const isHospitalCode = bridge.isCode;
export const hospitalCodeFor = bridge.codeFor;
export const hospitalTools = bridge.tools;
export const HOSPITAL_LISTING = bridge.listing;
