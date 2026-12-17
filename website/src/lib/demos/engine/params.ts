/**
 * What an action takes beyond the records it acts on: an amount, a date, a
 * template, a number of minutes, a list of line items. Declared once on the
 * action row as a spec of closed kinds, then read by every surface: one
 * validator for every caller (the page's form, Rift AI's card, an agent's
 * preview), and one JSON Schema for the chat's tool and the MCP input.
 *
 * The kinds are closed on purpose. A store keeps an action's params in its log,
 * so they are ids, numbers, decimal strings and dates only, never words a
 * visitor typed (ai-layer.md's security boundary): a message is a template
 * picked by id, a line item a service from a list. There is no free-text kind.
 *
 * Incubated here in the package's shape (`rift-ds/app/actions`): it imports
 * only the public `rift-ds/format`.
 */

import { compareDecimal } from "rift-ds/format";

type Values = Record<string, unknown>;
/** A bound worked out from the record an action is about to change ("up to the balance"), or a fixed one. */
type Bound<T> = T | ((values: Values) => T);

/** One choice of a `choice` param: the id the log keeps and what a person reads. */
export interface ParamOption {
  value: string;
  label: string;
}

interface ParamBase {
  /** How the form and the card name it: "Amount". */
  label: string;
  /** When to fill it, for a model and an agent, as the schema's description. */
  description: string;
  /** Leave it out to require it. */
  optional?: boolean;
}

/** A param's kind: closed, so every value is structured. */
export type ParamKind =
  | (ParamBase & { kind: "amount"; /** Inclusive bounds, as decimal strings. */ min?: Bound<string>; max?: Bound<string> })
  | (ParamBase & { kind: "date"; /** Inclusive bounds, as YYYY-MM-DD. */ min?: Bound<string>; max?: Bound<string> })
  | (ParamBase & { kind: "choice"; options: readonly ParamOption[] })
  | (ParamBase & { kind: "minutes"; min?: number; max?: number })
  | (ParamBase & {
      kind: "lines";
      /** The most lines a list may hold. */
      maxLines: number;
      /** Each line's own fields, of the scalar kinds. */
      fields: Readonly<Record<string, Exclude<ParamKind, { kind: "lines" }>>>;
    });

/** An action's params, by name. */
export type ParamSpec = Readonly<Record<string, ParamKind>>;

/** Validated params: decimal strings, dates, option ids, whole minutes, and lists of those. */
export type ParamValues = Record<string, unknown>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;
const NAME = /^[a-z][a-zA-Z0-9]*$/;

const bound = <T>(value: Bound<T> | undefined, record: Values): T | undefined =>
  typeof value === "function" ? (value as (values: Values) => T)(record) : value;

/** One value of a scalar kind, checked: the clean value, or the problem in words a person or an agent can act on. */
function checkScalar(name: string, spec: Exclude<ParamKind, { kind: "lines" }>, raw: unknown, record: Values): { value: unknown } | { refusal: string } {
  switch (spec.kind) {
    case "amount": {
      /* One form only, as a log keeps it: a plain decimal string (or a finite number), never a locale's marks. */
      const text = typeof raw === "number" && Number.isFinite(raw) ? String(raw) : typeof raw === "string" ? raw.trim() : null;
      const amount = text !== null && DECIMAL.test(text) ? text : null;
      if (amount === null) return { refusal: `${spec.label} must be an amount, such as "250.00".` };
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && compareDecimal(amount, min) < 0) return { refusal: `${spec.label} must be at least ${min}.` };
      if (max !== undefined && compareDecimal(amount, max) > 0) return { refusal: `${spec.label} must be at most ${max}.` };
      return { value: amount };
    }
    case "date": {
      if (typeof raw !== "string" || !DATE.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`))) return { refusal: `${spec.label} must be a date as YYYY-MM-DD.` };
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && raw < min) return { refusal: `${spec.label} must be on or after ${min}.` };
      if (max !== undefined && raw > max) return { refusal: `${spec.label} must be on or before ${max}.` };
      return { value: raw };
    }
    case "choice": {
      const option = spec.options.find((entry) => entry.value === raw);
      if (!option) return { refusal: `${spec.label} must be one of ${spec.options.map((entry) => entry.value).join(", ")}.` };
      return { value: option.value };
    }
    case "minutes": {
      const minutes = typeof raw === "number" ? raw : typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : NaN;
      if (!Number.isInteger(minutes)) return { refusal: `${spec.label} must be a whole number of minutes.` };
      if (spec.min !== undefined && minutes < spec.min) return { refusal: `${spec.label} must be at least ${spec.min} minutes.` };
      if (spec.max !== undefined && minutes > spec.max) return { refusal: `${spec.label} must be at most ${spec.max} minutes.` };
      return { value: minutes };
    }
  }
  return { refusal: `${name} is not a param this action takes.` };
}

/**
 * Checks what a caller sent against an action's params, for the record it is
 * about to change (whose values set any bound written as a function): the
 * clean params, or every problem found. Fields the spec lacks are refused, so
 * nothing unasked for reaches a store.
 */
export function validateParams(spec: ParamSpec | undefined, raw: unknown, record: Values = {}): { ok: true; params: ParamValues } | { ok: false; problems: string[] } {
  const given = raw == null ? {} : raw;
  if (typeof given !== "object" || Array.isArray(given)) return { ok: false, problems: ["The params must be an object of named values."] };
  const entries = given as Record<string, unknown>;
  const problems: string[] = [];
  const params: ParamValues = {};
  for (const name of Object.keys(entries)) if (!spec?.[name]) problems.push(`${name} is not a param this action takes.`);
  for (const [name, kind] of Object.entries(spec ?? {})) {
    const value = entries[name];
    if (value === undefined || value === null || value === "") {
      if (!kind.optional) problems.push(`${kind.label} is required.`);
      continue;
    }
    if (kind.kind === "lines") {
      if (!Array.isArray(value)) {
        problems.push(`${kind.label} must be a list.`);
        continue;
      }
      if (value.length > kind.maxLines) problems.push(`${kind.label} holds at most ${kind.maxLines} lines.`);
      const lines = value.slice(0, kind.maxLines).map((line, index) => {
        if (typeof line !== "object" || line === null || Array.isArray(line)) {
          problems.push(`${kind.label}, line ${index + 1}, must be an object.`);
          return {};
        }
        const checked = validateParams(kind.fields, line, record);
        if (!checked.ok) problems.push(...checked.problems.map((problem) => `${kind.label}, line ${index + 1}: ${problem}`));
        return checked.ok ? checked.params : {};
      });
      params[name] = lines;
      continue;
    }
    const checked = checkScalar(name, kind, value, record);
    if ("refusal" in checked) problems.push(checked.refusal);
    else params[name] = checked.value;
  }
  return problems.length ? { ok: false, problems } : { ok: true, params };
}

/** Throws when a spec is malformed: a name that is not camelCase, a choice with no options or a repeated one, an empty description. */
export function checkParamSpec(actionId: string, spec: ParamSpec): void {
  for (const [name, kind] of Object.entries(spec)) {
    if (!NAME.test(name)) throw new Error(`The action "${actionId}" names a param "${name}", which is not camelCase.`);
    if (!kind.description.trim()) throw new Error(`The action "${actionId}"'s param "${name}" has no description.`);
    if (kind.kind === "choice" && (!kind.options.length || new Set(kind.options.map((option) => option.value)).size !== kind.options.length))
      throw new Error(`The action "${actionId}"'s param "${name}" needs distinct options.`);
    if (kind.kind === "lines") {
      if (!(kind.maxLines > 0)) throw new Error(`The action "${actionId}"'s param "${name}" needs a maxLines above zero.`);
      checkParamSpec(actionId, kind.fields);
    }
  }
}

/** One scalar kind as JSON Schema. A bound worked out from the record is the validator's alone. */
function scalarSchema(kind: Exclude<ParamKind, { kind: "lines" }>): Record<string, unknown> {
  const base = { description: `${kind.label}: ${kind.description}` };
  switch (kind.kind) {
    case "amount":
      return { ...base, type: "string", pattern: "^-?\\d+(\\.\\d+)?$" };
    case "date":
      return { ...base, type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
    case "choice":
      return { ...base, type: "string", enum: kind.options.map((option) => option.value) };
    case "minutes":
      return { ...base, type: "integer", ...(kind.min !== undefined ? { minimum: kind.min } : {}), ...(kind.max !== undefined ? { maximum: kind.max } : {}) };
  }
}

/**
 * An action's params as JSON Schema, for the chat's proposal tool and the MCP
 * input: the same names, kinds and choices the validator holds, so a model and
 * an agent are told what the page's form asks. The validator still runs on
 * every call; the schema only describes.
 */
export function paramsSchema(spec: ParamSpec | undefined): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [name, kind] of Object.entries(spec ?? {})) {
    properties[name] =
      kind.kind === "lines"
        ? {
            description: `${kind.label}: ${kind.description}`,
            type: "array",
            maxItems: kind.maxLines,
            items: paramsSchema(kind.fields),
          }
        : scalarSchema(kind);
    if (!kind.optional) required.push(name);
  }
  return { type: "object", additionalProperties: false, properties, ...(required.length ? { required } : {}) };
}
