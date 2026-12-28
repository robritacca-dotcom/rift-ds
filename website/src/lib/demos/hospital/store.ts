/**
 * Where a visitor's department is kept: what they changed, laid over the
 * seeded evening by the framework's overlay (createOverlayData, in server.ts),
 * and what the app remembers of them, in the demos' shared store
 * (lib/demos/app-store.ts) under the hospital's own keys.
 */
import type { AppStore } from "rift-ds/app/server";
import { DAY, demoAppStore } from "@/lib/demos/app-store";
import { withHistory } from "@/lib/demos/family/store";

export { DAY, withHistory };

/** The store for this deployment: Redis where it is configured, else memory kept under `keep` (or a memory of its own, for a test). */
export const hospitalStore = (keep?: string): AppStore => demoAppStore("hospital", keep);
