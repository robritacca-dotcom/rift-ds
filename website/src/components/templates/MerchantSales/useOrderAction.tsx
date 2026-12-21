"use client";

/**
 * An order action a person presses, from the Orders table's selection bar or an
 * order's own buttons: a press is their own instruction, so fulfilling applies
 * at once with the toast's Undo as the way back, and a change that takes
 * something away (a cancellation, a refund) confirms first.
 */

import { useCallback, useState } from "react";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import { ORDER_ACTIONS, skippedText, type ActionPlan, type OrderActionId } from "@/lib/order-actions";
import { useOrderEdits } from "./orderEdits";
import { useOrderChangeToast } from "./orderToast";

/** `act` runs an action on these orders, asking first when it must; `dialog` is the question, for the caller to draw. `onShow` gives the toast its Show, for a caller with somewhere to show them. */
export function useOrderAction(onShow?: (ids: string[]) => void) {
  const { plan, run } = useOrderEdits();
  const { toast } = useToast();
  const { show: showOrderToast } = useOrderChangeToast();
  const [pending, setPending] = useState<ActionPlan | null>(null);
  const apply = useCallback(
    (next: ActionPlan) => {
      const action = ORDER_ACTIONS[next.action];
      const skipped = skippedText(next.skipped);
      const undo = run(next, "bar");
      const count = next.ids.length.toLocaleString("en-US");
      /* The same toast Rift AI's and an agent's order changes land with: Show, then Undo. */
      showOrderToast({
        description: `${count} ${next.ids.length === 1 ? "order" : "orders"} ${action.done}${skipped ? `; ${skipped} left alone` : ""}.`,
        onShow: onShow && (() => onShow(next.ids)),
        onUndo: undo,
      });
    },
    [run, showOrderToast, onShow],
  );
  const act = useCallback(
    (id: OrderActionId, ids: string[]) => {
      const action = ORDER_ACTIONS[id];
      const next = plan(id, ids);
      if (!next.ids.length) {
        toast({ variant: "info", description: `None of these can be ${action.done}: ${skippedText(next.skipped)}.`, duration: MOTION_ACTION_DISMISS_MS });
        return;
      }
      if (action.destructive) setPending(next);
      else apply(next);
    },
    [plan, apply, toast],
  );
  /* The dialog asks the question the reader would, in the action's own words (its verb and effect, beside its label): "Cancel 3 orders?", with what it does and what it leaves alone. */
  const action = pending ? ORDER_ACTIONS[pending.action] : null;
  const verb = action ? (action.verb ?? action.label) : "";
  const noun = pending?.ids.length === 1 ? "order" : "orders";
  const skipped = pending ? skippedText(pending.skipped) : "";
  const dialog = (
    <AlertDialog
      open={pending !== null}
      onOpenChange={(open) => !open && setPending(null)}
      title={pending ? `${verb} ${pending.ids.length.toLocaleString("en-US")} ${noun}?` : ""}
      description={[pending && action?.effect?.(pending.ids.length), skipped ? `Left as they are: ${skipped}.` : "", "You can undo this from the notice that follows."].filter(Boolean).join(" ")}
      confirmLabel={pending ? `${verb} ${noun}` : undefined}
      cancelLabel={noun === "order" ? "Keep it" : "Keep them"}
      tone="destructive"
      onConfirm={() => {
        if (pending) apply(pending);
        setPending(null);
      }}
    />
  );
  return { act, dialog };
}
