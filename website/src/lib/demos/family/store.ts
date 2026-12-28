/**
 * Where a visitor's household is kept: the demos' shared store (lib/demos/visitorStore.ts)
 * under the family's own keys.
 */
import type { AppStore } from "rift-ds/app/server";
import { overlayData, visitorStore, withHistory } from "@/lib/demos/visitorStore";

export const familyStore = (keep?: string): AppStore => visitorStore("family", keep);
export { overlayData, withHistory };
