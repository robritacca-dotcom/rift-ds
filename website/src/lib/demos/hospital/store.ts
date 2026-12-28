/**
 * Where a visitor's department is kept: the demos' shared store (lib/demos/visitorStore.ts)
 * under the hospital's own keys.
 */
import type { AppStore } from "rift-ds/app/server";
import { overlayData, visitorStore, withHistory } from "@/lib/demos/visitorStore";

export const hospitalStore = (keep?: string): AppStore => visitorStore("hospital", keep);
export { overlayData, withHistory };
