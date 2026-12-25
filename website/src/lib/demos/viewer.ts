/**
 * What the reader of a demo lets its assistant do, for the length of one chat
 * request: their permissions, and what the message is. Fernwork Studio's comes with its records (studio/current.ts); this is
 * every other demo's. Nothing is set on the template, which has no permissions.
 * Server-only.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import type { ActorSettings } from "./engine/permissions";
import type { SaidMessage } from "./said-name";

export interface DemoViewer {
  assistant: ActorSettings;
  /** The message is a press on a change's card, so it asks for nothing new. */
  pressed?: boolean;
  /** What the page says it always allows, by key: a paired store may not have a setting made by this press yet. Only for the reply's words, never for what may be done. */
  said?: readonly string[];
  /** The conversation as the page sent it, to tell a name the reader gave from one the model chose. */
  messages?: readonly SaidMessage[];
}

const request = new AsyncLocalStorage<DemoViewer>();
export const withDemoViewer = <T,>(viewer: DemoViewer, run: () => T): T => request.run(viewer, run);
export const currentDemoViewer = (): DemoViewer | null => request.getStore() ?? null;
