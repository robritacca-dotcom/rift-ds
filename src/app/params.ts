/**
 * What an action takes beyond the records it acts on: an amount, a date, a
 * time of day, a choice, a list of lines. Declared once on the action as a spec of closed
 * kinds, then read by every surface: one validator for every caller (a page's
 * form, the assistant's card, an agent's preview) and one JSON Schema for the
 * chat's tool.
 *
 * `text` is the one kind that carries typed words. An app whose store or log
 * must never keep what a person typed leaves it out and offers a `choice`.
 *
 * `paramsSchema` describes and `validateParams` decides: the validator runs on
 * every call, whatever the schema promised. Pure, and it imports only the
 * money helpers.
 */

import { compareDecimal } from '../format';

type Values = Record<string, unknown>;
/** A bound worked out from the record an action is about to change ('up to the balance'), or a fixed one. */
type Bound<T> = T | ((values: Values) => T);

/** One choice of a `choice` param: the id the log keeps and what a person reads. */
export interface ParamOption {
  value: string;
  label: string;
  /** On a choice that takes several, the option that stands alone, such as "Every region". */
  exclusive?: boolean;
}

/** What a `choice` takes besides its options: one short line, held to a rule of its own. */
export interface ChoiceOther {
  /** The most characters it holds. 200 when left out. */
  maxLength?: number;
  /** What is wrong with the text, completing "Category …" ("cannot hold a link"), or null when nothing is. */
  check?: (text: string) => string | null;
  /** Words of the person's own: an assistant may pass it only when the person's own messages hold it. One it thought up is left out, and asked for if it is needed. */
  said?: boolean;
}

interface ParamBase {
  /** How the form and the card name it: 'Amount'. */
  label: string;
  /** When to fill it, for a model and an agent, as the schema's description. */
  description: string;
  /** Leave it out to require it. */
  optional?: boolean;
  /** True for a param that is said anew every time and never starts from the record's own field of the same name: a level a nurse states, where the level on file is not one they just stated. */
  fresh?: boolean;
  /** For a choice: the answer its question shows picked and marked as suggested, where the action's `defaults` give none. It is a suggestion on the card and is never set unasked. */
  usual?: string;
  /** The param this one is a part of, by name: a card's version code is part of its number. It is not asked for once that one was skipped or said to be none. */
  partOf?: string;
  /** False keeps an optional param off the question card when the rest of a form is asked for: one a person raises themself and is never prompted for (a reason for overriding, a level of their own). */
  ask?: boolean;
}

/** A param's kind: closed, so every value is structured. */
export type ParamKind =
  | (ParamBase & { kind: 'amount'; /** Inclusive bounds, as decimal strings. */ min?: Bound<string>; max?: Bound<string> })
  | (ParamBase & { kind: 'date'; /** Inclusive bounds, as YYYY-MM-DD. */ min?: Bound<string>; max?: Bound<string>; /** A date the person states and nobody works out, such as a date of birth: one an assistant passes whose year is not in the person's own messages is never set. Where it is asked for, its question shows it as a suggestion. */ said?: boolean })
  | (ParamBase & { kind: 'choice'; options: readonly ParamOption[]; /** Takes several of the options, as a list in their order. One value alone is read as a list of one. */ multiple?: boolean; /** Takes an answer that is not among the options too, as one line of the person's own words: for a list that is only where people start, such as product categories. Leave it out where the options are all there is. Not with `multiple`. */ other?: ChoiceOther })
  | (ParamBase & { kind: 'minutes'; min?: number; max?: number })
  | (ParamBase & { kind: 'time'; /** Inclusive bounds, as HH:MM on the 24-hour clock. */ min?: Bound<string>; max?: Bound<string> })
  | (ParamBase & { kind: 'number'; min?: Bound<number>; max?: Bound<number> })
  | (ParamBase & { kind: 'flag' })
  | (ParamBase & {
      kind: 'text';
      /** The most characters it holds. 200 when left out. */
      maxLength?: number;
      /** Holds it to one line, for a name or a title: breaks, tabs and characters that cannot be seen become single spaces. */
      singleLine?: boolean;
      /** A rule of its own: what is wrong with the text, completing "Title …" ("cannot hold a link"), or null when nothing is. */
      check?: (text: string) => string | null;
      /** Words of the person's own (a name, a note): an assistant may pass it only when the person's own messages hold it. One it thought up is left out, and asked for if it is needed. */
      said?: boolean;
    })
  | (ParamBase & { kind: 'record'; /** The kind of record it names, whose id is the value. */ entity: string; /** Other kinds of record it may name beside that one: what a plan is about, a customer or a product. A name is looked for in each in turn. */ also?: readonly string[]; /** A rule of its own: what is wrong with the id, completing "Customer …" ("is not a customer"), or null when nothing is. */ check?: (id: string) => string | null; /** Why a record cannot be the one, from what it holds, completing "Paid into …" ("is a credit card"), or null when it can. Only the records it takes are offered as answers. */ takes?: (values: Values, id: string) => string | null })
  | (ParamBase & {
      kind: 'lines';
      /** The most lines a list may hold. */
      maxLines: number;
      /** Each line's own fields, of the scalar kinds. */
      fields: Readonly<Record<string, Exclude<ParamKind, { kind: 'lines' }>>>;
    });

/** An action's params, by name. */
export type ParamSpec = Readonly<Record<string, ParamKind>>;

/** Validated params: decimal strings, dates, times of day, option ids, whole minutes, and lists of those. */
export type ParamValues = Record<string, unknown>;

type ValueOf<K extends ParamKind> = K extends { kind: 'minutes' | 'number' }
  ? number
  : K extends { kind: 'flag' }
    ? boolean
    : K extends { kind: 'choice'; other: ChoiceOther }
      ? string
    : K extends { kind: 'choice'; multiple: true; options: readonly { value: infer V }[] }
      ? V[]
    : K extends { kind: 'choice'; options: readonly { value: infer V }[] }
      ? V
      : K extends { kind: 'lines'; fields: infer F extends Readonly<Record<string, ParamKind>> }
        ? { [N in keyof F]: ValueOf<F[N]> }[]
        : string;

/** A spec's validated values, typed: an amount or a date is a string, a choice one of its options. One that is optional may be left out, or null when it was cleared. */
export type ParamsOf<Spec extends ParamSpec> = {
  [N in keyof Spec as Spec[N] extends { optional: true } ? never : N]: ValueOf<Spec[N]>;
} & { [N in keyof Spec as Spec[N] extends { optional: true } ? N : never]?: ValueOf<Spec[N]> | null };

const DEFAULT_TEXT_LENGTH = 200;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;
const NAME = /^[a-z][a-zA-Z0-9]*$/;
/* Breaks and controls, and the marks that hide or reorder what is written. The joiners stay: emoji and several scripts are written with them. */
const UNSEEN = /[\p{Cc}\p{Zl}\p{Zp}\s\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]+/gu;

/* A bound worked out from the record says nothing until there is a record: a change asked for before its record is named is checked against it once it is. */
const bound = <T>(value: Bound<T> | undefined, record: Values): T | undefined =>
  typeof value === 'function' ? (Object.keys(record).length ? (value as (values: Values) => T)(record) : undefined) : value;

/** A line or a passage of typed words, checked. */
function checkText(label: string, raw: unknown, { singleLine, maxLength = DEFAULT_TEXT_LENGTH, check }: { singleLine?: boolean; maxLength?: number; check?: (text: string) => string | null }): { value: string } | { refusal: string } {
  const text = typeof raw === 'string' ? (singleLine ? raw.normalize('NFC').replace(UNSEEN, ' ') : raw).trim() : '';
  if (!text) return { refusal: `${label} must be text.` };
  if (text.length > maxLength) return { refusal: `${label} must be at most ${maxLength} characters.` };
  const wrong = check?.(text);
  return wrong ? { refusal: `${label} ${wrong}.` } : { value: text };
}

/** One value of a scalar kind, checked: the clean value, or the problem in words a person or an agent can act on. */
function checkScalar(name: string, spec: Exclude<ParamKind, { kind: 'lines' }>, raw: unknown, record: Values): { value: unknown } | { refusal: string } {
  switch (spec.kind) {
    case 'amount': {
      /* One form only, as a log keeps it: a plain decimal string (or a finite number), never a locale's marks. */
      /* Kept in one form, and taken as a person writes one only where that can mean nothing else: a currency sign in front, and commas between every three digits when cents follow a point ("1,200.00"). "1,500" alone is fifteen hundred in one locale and one and a half in another, so it is still refused. */
      const typed = typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : typeof raw === 'string' ? raw.trim().replace(/^[$€£¥]\s*/, '') : null;
      const text = typed !== null && /^-?\d{1,3}(,\d{3})+\.\d{2}$/.test(typed) ? typed.replace(/,/g, '') : typed;
      const amount = text !== null && DECIMAL.test(text) ? text : null;
      if (amount === null) return { refusal: `${spec.label} must be an amount, such as "250.00".` };
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && compareDecimal(amount, min) < 0) return { refusal: `${spec.label} must be at least ${min}.` };
      if (max !== undefined && compareDecimal(amount, max) > 0) return { refusal: `${spec.label} must be at most ${max}.` };
      return { value: amount };
    }
    case 'date': {
      if (typeof raw !== 'string' || !DATE.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`))) return { refusal: `${spec.label} must be a date as YYYY-MM-DD.` };
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && raw < min) return { refusal: `${spec.label} must be on or after ${min}.` };
      if (max !== undefined && raw > max) return { refusal: `${spec.label} must be on or before ${max}.` };
      return { value: raw };
    }
    case 'time': {
      /* A time of day on the 24-hour clock, kept as HH:MM; 9:30 is read as 09:30. */
      const match = typeof raw === 'string' ? CLOCK.exec(raw.trim()) : null;
      if (!match) return { refusal: `${spec.label} must be a time of day as HH:MM, such as "09:30".` };
      const time = `${match[1].padStart(2, '0')}:${match[2]}`;
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && time < min) return { refusal: `${spec.label} must be at ${min} or later.` };
      if (max !== undefined && time > max) return { refusal: `${spec.label} must be at ${max} or earlier.` };
      return { value: time };
    }
    case 'choice': {
      /* A choice that reads as a number (60 days) is often sent as one: the same choice, not a wrong one. */
      if (spec.multiple) {
        const given = (Array.isArray(raw) ? raw : [raw]).map((each) => (typeof each === 'number' ? String(each) : each));
        const picks = spec.options.filter((entry) => given.includes(entry.value));
        if (!given.length || given.some((each) => !picks.some((entry) => entry.value === each))) return { refusal: `${spec.label} must be one or more of ${spec.options.map((entry) => entry.value).join(', ')}.` };
        const alone = picks.length > 1 && picks.find((entry) => entry.exclusive);
        if (alone) return { refusal: `${spec.label} cannot be ${alone.value} with anything else.` };
        return { value: picks.map((entry) => entry.value) };
      }
      const picked = typeof raw === 'number' ? String(raw) : raw;
      /* As it is written, then as a person types it: an option's value or its label in any case ("xeqt", "Emergent"), or the one option that holds what was typed ("resus" for Resuscitation). Several that hold it is not a pick. */
      const typed = typeof picked === 'string' ? picked.trim().toLowerCase() : '';
      const reads = (entry: { value: string; label: string }) => [entry.value, entry.label].map((text) => text.toLowerCase());
      const holding = typed ? spec.options.filter((entry) => reads(entry).some((text) => text.includes(typed))) : [];
      const option = spec.options.find((entry) => entry.value === picked) ?? (typed ? spec.options.find((entry) => reads(entry).includes(typed)) : undefined) ?? (!spec.other && holding.length === 1 ? holding[0] : undefined);
      if (!option && spec.other) {
        const own = checkText(spec.label, picked, { ...spec.other, singleLine: true });
        if ('refusal' in own) return own;
        /* Typed as an option reads, in any case, it is that option and not a second one like it. */
        const same = spec.options.find((entry) => [entry.value, entry.label].some((text) => text.toLowerCase() === own.value.toLowerCase()));
        return { value: same?.value ?? own.value };
      }
      /* Said by what a person reads, since a value can be an id nobody sees. */
      if (!option && holding.length > 1) return { refusal: `${spec.label}: "${String(picked)}" could be ${holding.map((entry) => entry.label).join(', ')}. Ask which.` };
      if (!option) return { refusal: `${spec.label} must be one of ${spec.options.map((entry) => entry.label).join(', ')}.` };
      return { value: option.value };
    }
    case 'minutes': {
      const minutes = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
      if (!Number.isInteger(minutes)) return { refusal: `${spec.label} must be a whole number of minutes.` };
      if (spec.min !== undefined && minutes < spec.min) return { refusal: `${spec.label} must be at least ${spec.min} minutes.` };
      if (spec.max !== undefined && minutes > spec.max) return { refusal: `${spec.label} must be at most ${spec.max} minutes.` };
      return { value: minutes };
    }
    case 'number': {
      const number = typeof raw === 'number' ? raw : typeof raw === 'string' && DECIMAL.test(raw.trim()) ? Number(raw) : NaN;
      if (!Number.isFinite(number)) return { refusal: `${spec.label} must be a number.` };
      const [min, max] = [bound(spec.min, record), bound(spec.max, record)];
      if (min !== undefined && number < min) return { refusal: `${spec.label} must be at least ${min}.` };
      if (max !== undefined && number > max) return { refusal: `${spec.label} must be at most ${max}.` };
      return { value: number };
    }
    case 'flag': {
      if (raw === true || raw === 'true') return { value: true };
      if (raw === false || raw === 'false') return { value: false };
      return { refusal: `${spec.label} must be true or false.` };
    }
    case 'text':
      return checkText(spec.label, raw, spec);
    case 'record': {
      const id = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
      if (!id) return { refusal: `${spec.label} must be a record's id.` };
      const wrong = spec.check?.(id);
      if (wrong) return { refusal: `${spec.label} ${wrong}.` };
      return { value: id };
    }
  }
  return { refusal: `${name} is not a param this action takes.` };
}

/** Whether a value says nothing was given: none, an empty box, or no option left picked in a choice that takes several. */
export const isCleared = (kind: ParamSpec[string], value: unknown): boolean => value === undefined || value === null || value === '' || (kind.kind === 'choice' && Boolean(kind.multiple) && Array.isArray(value) && value.length === 0);

/** The required params nothing was given for, by name: what a caller can ask a person for. */
export const missingParams = (spec: ParamSpec | undefined, raw: Record<string, unknown>): string[] =>
  Object.entries(spec ?? {})
    .filter(([name, kind]) => !kind.optional && isCleared(kind, raw[name]))
    .map(([name]) => name);

/**
 * Checks what a caller sent against an action's params, for the record it is
 * about to change (whose values set any bound written as a function): the
 * clean params, or every problem found. Fields the spec lacks are refused, so
 * nothing unasked for reaches a store.
 */
export function validateParams(spec: ParamSpec | undefined, raw: unknown, record: Values = {}): { ok: true; params: ParamValues } | { ok: false; problems: string[] } {
  const given = raw == null ? {} : raw;
  if (typeof given !== 'object' || Array.isArray(given)) return { ok: false, problems: ['The params must be an object of named values.'] };
  const entries = given as Record<string, unknown>;
  const problems: string[] = [];
  const params: ParamValues = {};
  for (const name of Object.keys(entries)) if (!spec?.[name]) problems.push(`${name} is not a param this action takes.`);
  for (const [name, kind] of Object.entries(spec ?? {})) {
    const value = entries[name];
    if (isCleared(kind, value)) {
      if (!kind.optional) problems.push(`${kind.label} is required.`);
      continue;
    }
    if (kind.kind === 'lines') {
      if (!Array.isArray(value)) {
        problems.push(`${kind.label} must be a list.`);
        continue;
      }
      if (value.length > kind.maxLines) problems.push(`${kind.label} holds at most ${kind.maxLines} lines.`);
      const lines = value.slice(0, kind.maxLines).map((line, index) => {
        if (typeof line !== 'object' || line === null || Array.isArray(line)) {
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
    if ('refusal' in checked) problems.push(checked.refusal);
    else params[name] = checked.value;
  }
  return problems.length ? { ok: false, problems } : { ok: true, params };
}

/** Throws when a spec is malformed: a name that is not camelCase, a choice with no options or a repeated one, an empty description. */
export function checkParamSpec(actionId: string, spec: ParamSpec): void {
  for (const [name, kind] of Object.entries(spec)) {
    if (!NAME.test(name)) throw new Error(`The action '${actionId}' names a param '${name}', which is not camelCase.`);
    if (!kind.description.trim()) throw new Error(`The action '${actionId}''s param '${name}' has no description.`);
    if (kind.kind === 'choice' && (!kind.options.length || new Set(kind.options.map((option) => option.value)).size !== kind.options.length))
      throw new Error(`The action '${actionId}''s param '${name}' needs distinct options.`);
    if (kind.kind === 'choice' && kind.multiple && kind.other) throw new Error(`The action '${actionId}''s param '${name}' takes several options, so it cannot take another.`);
    if (kind.kind === 'lines') {
      if (!(kind.maxLines > 0)) throw new Error(`The action '${actionId}''s param '${name}' needs a maxLines above zero.`);
      checkParamSpec(actionId, kind.fields);
    }
  }
}

/** One scalar kind as JSON Schema. A bound worked out from the record is the validator's alone. */
function scalarSchema(kind: Exclude<ParamKind, { kind: 'lines' }>): Record<string, unknown> {
  const base = { description: `${kind.label}: ${kind.description}` };
  switch (kind.kind) {
    case 'amount':
      return { ...base, type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' };
    case 'date':
      return { ...base, type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
    case 'time':
      return { ...base, type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' };
    case 'choice': {
      if (kind.other) return { type: 'string', maxLength: kind.other.maxLength ?? DEFAULT_TEXT_LENGTH, description: `${base.description} One of ${kind.options.map((option) => option.value).join(', ')}, or another in the person's own words.` };
      const one = { type: 'string', enum: kind.options.map((option) => option.value) };
      return kind.multiple ? { ...base, type: 'array', minItems: 1, items: one } : { ...base, ...one };
    }
    case 'number':
      return { ...base, type: 'number', ...(typeof kind.min === 'number' ? { minimum: kind.min } : {}), ...(typeof kind.max === 'number' ? { maximum: kind.max } : {}) };
    case 'flag':
      return { ...base, type: 'boolean' };
    case 'text':
      return { ...base, type: 'string', maxLength: kind.maxLength ?? DEFAULT_TEXT_LENGTH };
    case 'record':
      return { ...base, type: 'string' };
    case 'minutes':
      return { ...base, type: 'integer', ...(kind.min !== undefined ? { minimum: kind.min } : {}), ...(kind.max !== undefined ? { maximum: kind.max } : {}) };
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
      kind.kind === 'lines'
        ? {
            description: `${kind.label}: ${kind.description}`,
            type: 'array',
            maxItems: kind.maxLines,
            items: paramsSchema(kind.fields),
          }
        : scalarSchema(kind);
    if (!kind.optional) required.push(name);
  }
  return { type: 'object', additionalProperties: false, properties, ...(required.length ? { required } : {}) };
}
