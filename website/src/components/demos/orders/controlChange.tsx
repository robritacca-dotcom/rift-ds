"use client";

/**
 * A control set by an assistant, whoever asked: Rift AI's use_control or an
 * agent's demo_show controls. One path for both (agent-ready.md rule 5): the
 * control is set through its own registration (rift-ds/behaviors/AppControls),
 * checked against its values, and lands with the same toast an order change
 * does: what moved, from and to, and Undo, which sets the value back the same
 * way. A control marked `confirm` only opens its confirmation, which the
 * person presses, so it lands with no toast and no Undo of its own.
 */

import { useCallback, useMemo } from "react";
import { useAppControls, type AppControlResult, type AppControlSnapshot } from "rift-ds/behaviors/AppControls";
import { useOrderChangeToast } from "./orderToast";

/** Whether a control holds a value Undo can go back to: not a press, and not a message sent. */
export const isSetting = (values: AppControlSnapshot["values"]) =>
  Array.isArray(values) ? !(values.length === 1 && values[0] === "press") : (values as { kind: string }).kind !== "text";

/** What a control change says, before → after, by the control's own labels. */
export const controlFact = (result: Extract<AppControlResult, { ok: true }>) => ({
  label: result.control.label,
  value: result.beforeLabel && result.beforeLabel !== result.afterLabel ? `${result.beforeLabel} → ${result.afterLabel}` : result.afterLabel || "Pressed",
});

/** Sets a control and lands its toast; returns what happened, for a receipt. `key` lets a receipt's own Undo withdraw the toast. */
export function useControlChange() {
  const controls = useAppControls();
  const { show, withdraw } = useOrderChangeToast();
  const apply = useCallback(
    (id: string, value: string, options: { who?: string; key?: string; holdWhileAway?: boolean; /** No toast: the card it lands on already says it. */ quiet?: boolean } = {}): AppControlResult => {
      if (!controls) return { ok: false, problem: "This page has no controls to set." };
      const result = controls.set(id, value);
      if (!result.ok || result.confirm || options.quiet) return result;
      const fact = controlFact(result);
      /* A press has nothing to go back to; a setting does. */
      const reversible = isSetting(result.control.values) && result.before !== value;
      show({
        key: options.key,
        description: `${options.who ? `${options.who} set ` : ""}${fact.label}: ${fact.value}.`,
        holdWhileAway: options.holdWhileAway,
        onUndo: reversible ? () => controls.set(id, result.before) : undefined,
      });
      return result;
    },
    [controls, show],
  );
  const undo = useCallback(
    (id: string, before: string, key?: string) => {
      if (key) withdraw(key);
      return controls?.set(id, before) ?? ({ ok: false, problem: "This page has no controls to set." } as AppControlResult);
    },
    [controls, withdraw],
  );
  return useMemo(() => ({ apply, undo, list: () => controls?.list() ?? [] }), [apply, undo, controls]);
}
