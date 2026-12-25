"use client";

/**
 * What stands between a change Rift AI proposes and its card in a demo: whether
 * the person lets it (`nextActionStep`, rift-ds/chat/actions).
 * `useDemoPermissions` is what it may do, given by the demo
 * (components/demos/permissions.tsx). An action on Ask first shows its change and
 * asks to be allowed it (`useAllowCard`), one on Always allow makes it as its card arrives (`useMadeAtOnce`), and
 * `PermissionGate` draws what is left: asked for something the person blocked, a
 * card that says so and leads to the Permissions page.
 *
 * Outside a demo (the merchant sales template) there are no permissions, and a
 * card is shown as it always was.
 */

import React from "react";
import type { ActionPermissions, ActionStep } from "rift-ds/chat/actions";
import { useTurnAwaiting } from "rift-ds/chat";
import { CardAction, type Pressed } from "@/components/templates/MerchantSales/cardPress";
import { ActionCard, type ActionCardProps, type ActionCardStep } from "rift-ds/components/ActionCard/ActionCard";
import { InterruptCard, type InterruptCardOption } from "rift-ds/components/InterruptCard/InterruptCard";
import { allowQuestion, namesOf, type ActorSettings } from "@/lib/demos/engine/permissions";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { openView } from "../../../../src/cli/templates/blocks/components/blocks/inPage";
import type { DemoStoreHandle } from "./agent";

/** Rift AI's own view on the Permissions page. */
const ASSISTANT_VIEW = "assistant";
const RIFT_AI = "Rift AI";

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
  step: (action: string) => ActionStep;
  /** The demo's Permissions page. */
  permissionsPath: string;
  /** What the demo calls that page. */
  permissionsTitle: string;
  /** The person's answer on a permission card: always is kept, and either goes with the next message. */
  allow: (key: string, answer: "once" | "always") => void;
  /** Kept from a change's own card, pressed as Always allow: nothing goes with the next message, since the change itself does. */
  alwaysAllow: (actions: readonly string[]) => void;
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

/* Answered, each wears its setting's colour on the Permissions page: one check for once, two for always. */
const PERMISSION_OPTIONS: InterruptCardOption[] = [
  { value: "once", label: "Allow once", variant: "primary", answeredIcon: "check", answeredLabel: "Allowed once", answeredVariant: "warning" },
  { value: "always", label: "Always allow", answeredIcon: "done_all", answeredLabel: "Always allowed", answeredVariant: "positive" },
  { value: "no", label: "Don't allow", answeredIcon: "close", answeredLabel: "Not allowed", answeredVariant: "neutral" },
];

/** Rift AI asking whether it may read something the person holds close: the answer is the reader's own message. */
export function PermissionAsk({ id, title, description, words, onAllow, say }: { id: string; title: string; description: string; words: Record<string, string>; onAllow: (answer: "once" | "always") => void; say: (text: string) => void }) {
  const { answers, setAnswer } = useDemoPermissions()!;
  const answer = answers[id];
  useTurnAwaiting(!answer, id);
  return (
    <InterruptCard /* person only: an assistant never gives itself permission */
      title={title}
      description={description}
      icon="lock_open"
      options={PERMISSION_OPTIONS}
      value={answer}
      onValueChange={(next) => {
        setAnswer(id, next);
        if (next === "once" || next === "always") onAllow(next);
        say(words[next]);
      }}
    />
  );
}

/**
 * A change's card, unless the person blocked what it does: then a card that says so
 * stands in its place, with the way to the Permissions page, the one place a block is
 * lifted. Read from the settings as they are, so once lifted there the card becomes the
 * change, to confirm.
 */
export function PermissionGate({ actions, steps, settled, goTo, children }: { /** What each change does: an action, or every action whose permission it takes. */ actions: readonly (string | readonly string[])[]; /** Several changes asked for together, one for each of `actions`: the card stacks them, and marks which is blocked. */ steps?: ActionCardStep[]; /** The change was already made or put away, so no block bears on it. */ settled: boolean; /** Takes the reader to a page of the demo, as a card's press does. */ goTo: ((to: { title: string; path: string }, go?: () => boolean | void) => Promise<Pressed>) | null | undefined; children: React.ReactNode }) {
  const gate = useDemoPermissions();
  if (!gate || settled) return children;
  const { step, labelOf, permissionsPath, permissionsTitle } = gate;
  /* For each action, the one that is blocked: itself, or one it includes. */
  const each = actions.map((action) => [action].flat() as string[]);
  const held = each.map((all) => all.find((one) => step(one).step === "refuse"));
  const by = held.map((one) => {
    const next = one === undefined ? null : step(one);
    return next?.step === "refuse" ? next.by : null;
  });
  const count = by.filter(Boolean).length;
  if (!count) return children;
  const at = by.findIndex(Boolean);
  const several = steps && actions.length > 1;
  const included = by[at] === held[at] || several ? "" : `It includes ${labelOf(by[at]!)}, which you blocked. `;
  /* Already on that page, only the view moves: a router does not tell the page about a hash. */
  const open = async (): Promise<Pressed> => {
    const to = { title: permissionsTitle, path: `${permissionsPath}#${ASSISTANT_VIEW}` };
    return (await goTo?.(to, window.location.pathname === permissionsPath ? () => openView(ASSISTANT_VIEW) : undefined)) ?? { did: "" };
  };
  return (
    <ActionCard
      status="blocked"
      icon="shield_person"
      title={!several ? `${labelOf(held[at]!)} is blocked` : count === actions.length ? `These ${count} changes are blocked` : `${count} of these ${actions.length} changes ${count === 1 ? "is" : "are"} blocked`}
      detail={`${included}Nothing has changed. You can allow ${several ? namesOf(by.filter((action) => action !== null), labelOf) : "it"} on the ${permissionsTitle} page.`}
      steps={several ? steps.map((one, index) => (by[index] ? { title: one.title, blocked: true } : one)) : undefined}
      actions={<CardAction label={`Open ${permissionsTitle}`} says={`Open ${permissionsTitle}`} press={open} />}
    />
  );
}

/** How a change was let through, for the foot of its card. */
export type Answered = "once" | "always";

/**
 * What makes a change's card the question of whether to allow it, about the change
 * itself: allowing it is the confirm, so nothing is asked twice. Spread on the
 * ActionCard, over its title and detail. Outside a demo there are no permissions, so
 * it is empty and the card asks to be confirmed.
 */
export function useAllowCard() {
  const gate = useDemoPermissions();
  return ({ yes, waiting, detail, action, answered, onAlways }: { /** The catalogue's words for a yes, naming what it touches: "Yes, refund ORD-1019956". */ yes: string; waiting: boolean; detail?: string; /** What it does, by id: Always allow keeps each one that is on Ask first. With `onAlways`, what its press does. */ action?: string | readonly string[]; answered?: Answered; onAlways?: () => void }): Partial<ActionCardProps> => {
    if (!gate) return {};
    const asked = waiting && action && onAlways ? [...new Set([action].flat() as string[])].filter((one) => gate.step(one).step === "confirm") : [];
    const always = asked.length > 0;
    return {
      ...(waiting ? { title: allowQuestion(RIFT_AI, yes) } : {}),
      ...(always ? { detail: [detail, `Always allow stops it asking for ${namesOf(asked, gate.labelOf)}.`].filter(Boolean).join(" ") } : {}),
      confirmLabel: "Allow once",
      dismissLabel: "Don't allow",
      confirmedLabel: answered === "always" ? "Always allowed" : "Allowed once",
      dismissedLabel: "Not allowed",
      onAlwaysAllow: always
        ? () => {
            /* First, so the message the press sends carries it. */
            gate.alwaysAllow(asked);
            onAlways?.();
          }
        : undefined,
    };
  };
}

/* The cards that have made their change, so one drawn twice (a remount, a development double effect) makes it once. */
const madeCards = new Set<string>();

/** Takes a card's change to make, true the first time only: by the card as it is drawn, or by the page when the chat is closed and none is. */
export function claimCard(id: string) {
  if (madeCards.has(id)) return false;
  madeCards.add(id);
  return true;
}

/** Makes a card's change as the card arrives, for an action the person always allows (`atOnce`), once. */
export function useMadeAtOnce(id: string, atOnce: boolean, make: () => void) {
  const latest = React.useRef(make);
  React.useLayoutEffect(() => {
    latest.current = make;
  });
  /* Before the first paint, so it never shows as waiting. */
  React.useLayoutEffect(() => {
    if (atOnce && claimCard(id)) latest.current();
  }, [id, atOnce]);
}
