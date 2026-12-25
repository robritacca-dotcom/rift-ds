/**
 * An app's action row: the library's action (rift-ds/chat/actions: which
 * records it applies to, why it skips the rest, what it writes, the words
 * around it) with the fields an assistant and an agent need made required, so
 * an action cannot land half described. The type refuses a row without them:
 *
 * - `description`: when to use it, written for a model; the chat's tools, the
 *   manifest and an agent's overview read it.
 * - `entity`: the kind of record it acts on, as the manifest names it.
 * - `risk`: `safe` or `destructive`. Drives the card's tone, the bar's confirm
 *   and what an agent is told before it applies.
 * - `undo`: `revert` when the change can be taken back by undoing its edit, or
 *   `{ irreversible }` with the reason a preview states first.
 *
 * Incubated here with the package's shape (the plan's `rift-ds/app/actions`):
 * it builds on the library's public `defineAction` and nothing from the
 * website.
 */

import { defineAction, type ActionImpact, type ChatAction } from "rift-ds/chat/actions";
import type { AccessNeeds } from "./permissions";
import { checkParamSpec, type ParamSpec, type ParamValues } from "./params";

export type ActionRisk = "safe" | "destructive";

/** How a change is taken back: by undoing its edit, or not at all, for the reason given. */
export type ActionUndo = "revert" | { irreversible: string };

/** A question about one thing an action needs. */
export type ActionQuestion = { /** The param its answer fills, or none for which records, or which field, it is about. */ param?: string; ask: string; /** Answers to offer, each one the action takes; none at all for what only the person can write, with `other`. */ options?: readonly string[]; /** Where the answers are when they depend on the records as they are now. */ from?: string; /** Whether an answer of their own is taken. */ other: boolean; /** Whether they can pass over it, which leaves it blank. */ optional?: boolean; /** Whether several of its answers can be picked. */ multi?: boolean; /** The answer on offer that is already picked, for a genuine usual value. */ usual?: string };

/** An action's questions in a line, for a tool that lists it. `spec` is what it takes as things stand, so a question whose answers depend on the records names the ones there are. */
export const questionsText = (asks: readonly ActionQuestion[] = [], spec: ParamSpec = {}) =>
  asks
    .map(({ param, ask, options, from, other, multi, optional, usual }) => {
      const now = param ? spec[param] : undefined;
      const answers = options ? (options.length ? options.join(" | ") : "no options, they type it") : `offer ${from}${now?.kind === "choice" ? `, of ${now.options.map(({ label }) => label).join(" | ")}` : ""}`;
      return `"${ask}"${param ? ` (${param})` : ""} ${answers}${other ? ", other true" : ""}${multi ? ", mode multi" : ""}${optional ? ", optional true" : ""}${usual ? `, defaultValue "${usual}"` : ""}`;
    })
    .join("; ");

export interface AppActionInput<Values, Edit> extends Omit<ChatAction<Values, Edit>, "description" | "destructive" | "apply"> {
  /** The edit, given the record's values and the action's validated params (none for an action that takes none). */
  apply: (values: Values, params?: ParamValues) => Edit;
  /** What the action takes beyond its targets (lib/demos/engine/params.ts): closed kinds, validated the same way for every caller. Leave it out for an action that takes nothing. */
  params?: ParamSpec;
  /** What to ask when a request leaves it out, in order: which record, then each input it needs. Rift AI's tool and an agent's list both read it from here. */
  asks?: readonly ActionQuestion[];
  /** When to use it, written for a model or an agent choosing among actions. */
  description: string;
  /** The kind of record it acts on, as the app's manifest names it ("orders"). */
  entity: string;
  risk: ActionRisk;
  undo: ActionUndo;
  /** The permission it takes (engine/permissions.ts): `write` on every feature it changes, `read` on any other whose data it shows. Required, so an action cannot exist without one. */
  needs: AccessNeeds;
  /** The most harm one use of it can do, which sets whether an assistant's change asks to be allowed until the person says otherwise (engine/permissions.ts). Required, so no action goes unrated. */
  impact: ActionImpact;
  /** `app`: only the person's answer in the app lets an agent make it, never one their agent's own client took. For whoever declares the action to decide, as a payroll app might for money that moves. Left out, either will do. */
  approveIn?: "app";
  /** Other actions whose work this one also does (a workflow that sends an invoice uses `send`), so blocking one of them blocks this. */
  uses?: readonly string[];
  /** Other actions this change also is, by what its params say (an edit that sets a price is also a price change), so it takes each one's permission too and a setting is never got round by another action. Read by the Rift demo (`permissionsFor` in lib/order-actions.ts). */
  also?: (params: ParamValues) => readonly string[];
}

/** The row as the library's action, with its required fields kept. */
export type AppActionRow<Values, Edit> = ChatAction<Values, Edit> & AppActionInput<Values, Edit> & { destructive: boolean };

/** Declares an app action, typed by the records it acts on. Throws on an empty description, which the type alone cannot catch. */
export function defineAppAction<Values, Edit = Partial<Values>>(input: AppActionInput<Values, Edit>): AppActionRow<Values, Edit> {
  if (!input.description.trim()) throw new Error(`The action "${input.id}" has no description.`);
  if (typeof input.undo === "object" && !input.undo.irreversible.trim()) throw new Error(`The action "${input.id}" cannot be undone but gives no reason.`);
  if (!Object.values(input.needs).includes("write")) throw new Error(`The action "${input.id}" changes something, so it needs write on a feature.`);
  if (input.params) checkParamSpec(input.id, input.params);
  return { ...defineAction<Values, Edit>({ ...input, destructive: input.risk === "destructive" }), entity: input.entity, risk: input.risk, undo: input.undo, needs: input.needs, impact: input.impact, description: input.description, destructive: input.risk === "destructive", apply: input.apply, ...(input.params ? { params: input.params } : {}), ...(input.asks ? { asks: input.asks } : {}), ...(input.approveIn ? { approveIn: input.approveIn } : {}), ...(input.uses ? { uses: input.uses } : {}), ...(input.also ? { also: input.also } : {}) };
}

/** Whether a row's change can be taken back. */
export const undoable = (row: { undo: ActionUndo }) => row.undo === "revert";
