"use client";

/**
 * What stands between a change Rift AI proposes and its card in a demo: whether
 * the person lets it use that function (`nextActionStep`, rift-ds/chat/actions).
 * `useDemoPermissions` is what it may do, given by the demo
 * (components/demos/permissions.tsx), and `PermissionGate` draws the decision: the
 * first use asks for the function alone; allowed, the reply to that answer opens
 * with the change's own card. Asked for something the person blocked, it asks the
 * same way rather than refusing them.
 *
 * Outside a demo (the merchant sales template) there are no permissions, and a
 * card is shown as it always was.
 */

import React from "react";
import type { ActionPermissions, ActionStep } from "rift-ds/chat/actions";
import { useTurnAwaiting } from "rift-ds/chat";
import { InterruptCard, type InterruptCardOption } from "rift-ds/components/InterruptCard/InterruptCard";
import { approvalKey, type ActorSettings } from "@/lib/demos/engine/permissions";
import type { RecordEvent } from "@/lib/demos/engine/records";
import type { DemoStoreHandle } from "./agent";

/** The demo's own log and its undo, as its records provider holds them. */
export type DemoRecords = { events: () => readonly RecordEvent[]; undo: (change: string) => void };

export interface DemoPermissionsValue {
  /** An action's name, by its id. */
  labelOf: (action: string) => string;
  handle: DemoStoreHandle;
  /** What Rift AI may do. */
  assistant: ActorSettings;
  /** The same as the framework keeps it, for a store opened now. */
  permissions: () => ActionPermissions;
  /** What happens next when the person asks Rift AI for an action. */
  step: (action: string, allowedOnce?: boolean) => ActionStep;
  /** The person's answer on a permission card: always is kept, and either goes with the next message. */
  allow: (key: string, answer: "once" | "always") => void;
  takePasses: () => string[];
  /** What was answered on each permission card, by its id. */
  answers: Record<string, string>;
  setAnswer: (id: string, answer: string) => void;
  /** Hands over the demo's log, for the Activity page while there is no store. */
  holdRecords: (records: DemoRecords) => void;
  reset: () => void;
}

export const DemoPermissionsContext = React.createContext<DemoPermissionsValue | null>(null);

/** What Rift AI may do here, or null outside a demo. */
export const useDemoPermissions = () => React.useContext(DemoPermissionsContext);

/* ------------------------------------------------------------ the cards */

/* Answered, each wears its setting's colour on the Permissions page: one check for once, two for always, and the block its own sign. */
const PERMISSION_OPTIONS: InterruptCardOption[] = [
  { value: "once", label: "Allow once", variant: "primary", answeredIcon: "check", answeredLabel: "Allowed once", answeredVariant: "warning" },
  { value: "always", label: "Always allow", answeredIcon: "done_all", answeredLabel: "Always allowed", answeredVariant: "positive" },
  { value: "no", label: "Don't allow", answeredIcon: "close", answeredLabel: "Not allowed", answeredVariant: "neutral" },
];

/* Asked for something blocked: the same three answers, led by the one that leaves it as it is. */
const BLOCKED_OPTIONS: InterruptCardOption[] = [
  { value: "no", label: "Keep blocked", variant: "primary", answeredIcon: "block", answeredLabel: "Kept blocked", answeredVariant: "error" },
  { value: "once", label: "Allow once", answeredIcon: "check", answeredLabel: "Allowed once", answeredVariant: "warning" },
  { value: "always", label: "Always allow", answeredIcon: "done_all", answeredLabel: "Always allowed", answeredVariant: "positive" },
];

/** Rift AI asking whether it may do something at all, before anything about one change: the answer is the reader's own message. */
export function PermissionAsk({ id, title, description, words, options = PERMISSION_OPTIONS, onAllow, onRefuse, say }: { id: string; title: string; description: string; words: Record<string, string>; options?: InterruptCardOption[]; onAllow: (answer: "once" | "always") => void; onRefuse?: () => void; say: (text: string) => void }) {
  const { answers, setAnswer } = useDemoPermissions()!;
  const answer = answers[id];
  useTurnAwaiting(!answer, id);
  return (
    <InterruptCard
      title={title}
      description={description}
      icon="lock_open"
      options={options}
      value={answer}
      onValueChange={(next) => {
        setAnswer(id, next);
        if (next === "once" || next === "always") onAllow(next);
        else onRefuse?.();
        say(words[next]);
      }}
    />
  );
}

/**
 * A change's card, behind what its functions need. `allowed` are the functions
 * just allowed on a card of their own; the first that still has to be asked for is
 * asked for alone, and `onAllowed` stages the card again for the reply to that
 * answer. Blocked with another action, a change can only be let through once:
 * that block is lifted on the Permissions page, not from here.
 */
export function PermissionGate({ id, actions, allowed = [], settled, say, onAllowed, onRefused, children }: { id: string; actions: readonly string[]; allowed?: readonly string[]; /** The change was already confirmed or put away, so nothing is left to ask. */ settled: boolean; say: (text: string) => void; onAllowed: (allowed: string[]) => void; onRefused: () => void; children: React.ReactNode }) {
  const gate = useDemoPermissions();
  if (!gate) return children;
  const { answers, setAnswer, step, allow, labelOf } = gate;
  const held = answers[`${id}:for`];
  const waiting = held ?? actions.find((action) => step(action, allowed.includes(action)).step !== "confirm");
  if (!waiting || (settled && !held)) return children;
  const next = step(waiting);
  /* What blocked it when it was answered, so an answered card keeps its words once the block is lifted. */
  const by = held ? answers[`${id}:by`] || null : next.step === "ask" && next.because === "blocked" ? next.by : null;
  const withAnother = by !== null && by !== waiting;
  const label = labelOf(waiting);
  const answered = () => {
    setAnswer(`${id}:for`, waiting);
    if (by) setAnswer(`${id}:by`, by);
  };
  return (
    <PermissionAsk
      id={id}
      say={say}
      title={by ? `${label} is blocked. Keep it blocked?` : `Let Rift AI use ${label}?`}
      description={
        withAnother
          ? `It includes ${labelOf(by)}, which you blocked. Allow once leaves that blocked. You still confirm the change.`
          : by
            ? "Allow once leaves it blocked after this. Always allow unblocks it. You still confirm each change."
            : "Always allow stops it asking again. You still confirm each change."
      }
      words={{ once: `Yes, allow ${label} this once`, always: `Yes, always allow ${label}`, no: by ? `No, keep ${label} blocked` : `No, don't allow ${label}` }}
      options={withAnother ? BLOCKED_OPTIONS.filter((option) => option.value !== "always") : by ? BLOCKED_OPTIONS : undefined}
      onAllow={(answer) => {
        answered();
        allow(approvalKey.act(waiting), answer);
        onAllowed([...allowed, waiting]);
      }}
      onRefuse={() => {
        answered();
        onRefused();
      }}
    />
  );
}

