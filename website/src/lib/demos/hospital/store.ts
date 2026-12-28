/**
 * Where a visitor's department is kept: what they changed, over the seeded
 * evening, and what the app remembers of them (their permissions, their log,
 * their agents' keys). It is kept exactly as the Family demo keeps a household
 * (lib/demos/family/store.ts): Redis on the live site, every key ending a day
 * after its last use, and the process's own memory in development. Only the
 * keys' prefix is this demo's own.
 */
import { familyStore, overlayData } from "@/lib/demos/family/store";
import type { AppStore } from "rift-ds/app/server";

export const hospitalStore = (keep?: string): AppStore => familyStore(keep, "hospital");
export { overlayData };
