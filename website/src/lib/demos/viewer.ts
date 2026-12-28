/**
 * What the reader of a demo lets its assistant do, for the length of one chat
 * request: their permissions, and what the message is. Server-only.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import type { ActorSettings } from "./engine/permissions";
import type { AppPerson } from "rift-ds/app/server";
import type { SaidMessage } from "./said-name";

export interface DemoViewer {
  assistant: ActorSettings;
  /** The message is a press on a change's card, so it asks for nothing new. */
  pressed?: boolean;
  /** What the page says it always allows, by key: a paired store may not have a setting made by this press yet. Only for the reply's words, never for what may be done. */
  said?: readonly string[];
  /** The conversation as the page sent it, to tell a name the reader gave from one the model chose. */
  messages?: readonly SaidMessage[];
  /** The visitor, where the demo's own server knows them (the Shop on rift-ds/app): a change the assistant proposes is held there, and its card is the engine's. */
  person?: AppPerson;
}

const request = new AsyncLocalStorage<DemoViewer>();
export const withDemoViewer = <T,>(viewer: DemoViewer, run: () => T): T => request.run(viewer, run);
export const currentDemoViewer = (): DemoViewer | null => request.getStore() ?? null;
