/**
 * What the page did with each control the assistant asked it to set, by the
 * id the action and its card share: ChatProvider writes it when it runs the
 * action, and the receipt card reads it, so the card says from and to in the
 * control's own words, or why the page would not take the value. A card read
 * back from a saved thread finds nothing here and shows what the server sent.
 */

import type { AppControlResult } from '../behaviors/AppControls';

const results = new Map<string, AppControlResult>();
const listeners = new Set<() => void>();
/* A page keeps a handful at most; the oldest go first. */
const MOST = 200;

/** What the page did with each control the assistant asked it to set, by the id the action and its card share. A host that runs `SET_CONTROL_ACTION` itself (`pageActions`) calls `set` with the action's id and the result, so the card says what happened. Several set together share an id as `<id>:<index>`. */
export const controlReceipts = {
  set(id: string, result: AppControlResult) {
    results.set(id, result);
    if (results.size > MOST) results.delete(results.keys().next().value as string);
    for (const listener of listeners) listener();
  },
  get: (id: string) => results.get(id),
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
