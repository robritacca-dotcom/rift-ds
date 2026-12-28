/**
 * Where a visitor's household is kept: what they changed, laid over the
 * seeded ledger by the framework's overlay (createOverlayData, in server.ts),
 * and what the app remembers of them (their permissions, their log,
 * their agents' keys). On the live site that is Redis, since a serverless
 * function keeps no memory from one request to the next, and every key ends a
 * day after its last use, as the Shop's stores do. In development with no
 * Redis it is the process's own memory.
 */
import type { AppStore } from "rift-ds/app/server";
import { DAY, demoAppStore } from "@/lib/demos/app-store";

export { DAY };

/** The store for this deployment: Redis where it is configured, else memory kept under `keep` (or a memory of its own, for a test). */
export const familyStore = (keep?: string): AppStore => demoAppStore("family", keep);

/** A store whose activity log ends in lines that were never written: the months of history every household starts with, at no cost to keep. */
export function withHistory(store: AppStore, history: (key: string) => readonly unknown[]): AppStore {
  return {
    ...store,
    range: async (key, count) => {
      const kept = await store.range(key, count);
      return key.startsWith("log:") && kept.length < count ? [...kept, ...history(key).slice(0, count - kept.length)] : kept;
    },
  };
}
