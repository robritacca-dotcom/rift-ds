/**
 * What the reader of a demo lets its assistant do, for the length of one chat
 * request: their permissions and anything they allowed on the card this message
 * answers. Fernwork Studio's comes with its records (studio/current.ts); this is
 * every other demo's. Nothing is set on the template, which has no permissions.
 * Server-only.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import type { ActorSettings } from "./engine/permissions";

export interface DemoViewer {
  assistant: ActorSettings;
  /** What the reader has just allowed, by key (`approvalKey`). */
  passes: readonly string[];
}

const request = new AsyncLocalStorage<DemoViewer>();
export const withDemoViewer = <T,>(viewer: DemoViewer, run: () => T): T => request.run(viewer, run);
export const currentDemoViewer = (): DemoViewer | null => request.getStore() ?? null;
