/**
 * How sure Rift AI can be of a request to add something, and what is still
 * asked because of it. The server decides, never the model's judgement, and
 * from the action's own questions (`asks` on its row), so it holds for every
 * kind of record alike:
 *
 *   - low: they gave nothing beyond what it is called, or not even that.
 *     Every question is asked, which is the help they need to say it well;
 *   - medium: some of it is there. What is clear is kept and said back, and
 *     the rest is asked: all of it when they gave little, or only what they
 *     were vague about ("a long pay horizon", half an email address) when
 *     they gave most of it;
 *   - high: nothing is vague and most of what would be left blank is there.
 *     It is acted on at once, and the reply says what is not set.
 *
 * "Don't know" is an answer: it leaves a detail blank, is never saved as its
 * value and is never asked again. Pure.
 */

import type { ActionQuestion } from "./engine/actions";
import { validateParams, type ParamKind, type ParamSpec, type ParamValues } from "./engine/params";
import { daysSaid, termsWereSaid, wasSaid, type SaidMessage } from "./said-name";

const lastSaid = (messages: readonly SaidMessage[]) => messages.filter(({ role }) => role === "user").at(-1)?.content ?? "";

/* Whole answers that give nothing. Only a whole one counts: "None Such Records" is a name. */
const NOTHING = new RegExp(
  `^(${[
    "(i |we )?(really |honestly |just )?(dont|do not|didnt|did not|cant|cannot) (know|have|remember|recall)( (it|one|that|this|them|any|yet|his|hers|theirs|sorry|now|right now|off hand|offhand))*",
    "(i |we )?(havent|have not) got( (it|one|that|any|yet))*",
    "i ?dk|dunno|no (idea|clue|answer)( (sorry|yet))*",
    "(im |i am )?(not sure|unsure)( (yet|sorry))*",
    "n ?/ ?a|n\\. ?a\\.?|not (applicable|available|known)|none( (yet|given))?|nothing|nil|null|unknown|undefined|no|nope|tb[adc]",
    "(ill |i will )?(skip|pass)( (it|this|that|this one|that one|for now))?|(leave (it |this |that )?)?blank|[-_.?\\u2013\\u2014\\s]+",
  ].join("|")})$`,
  "i",
);

/** Whether an answer says there is none to give: "dont know", "n/a", "skip", "-". */
export const saysNothing = (value: unknown): boolean =>
  typeof value === "string" && NOTHING.test(value.trim().replace(/^\((.*)\)$/, "$1").replace(/['\u2018\u2019]/g, "").replace(/(?<=\p{L})[.!,\s]+$/u, "").replace(/, /g, " ")) && value.trim() !== "Na";

/* Whether a name that reads like no answer is one all the same, since the reader said it is what the thing is called. */
const calledThat = (value: unknown, messages: readonly SaidMessage[]) =>
  messages.some(({ role, content }) => role === "user" && new RegExp(`\\b(called|named|call (it|them)|name is)\\s+["\\u201c']?${String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(content));

/* An option of a list may be worded like no answer ("None" for no alerts), and is still that option. */
const isOption = (kind: ParamKind | undefined, value: unknown) => kind?.kind === "choice" && kind.options.some((option) => [option.value, option.label].some((text) => text.toLowerCase() === String(value).toLowerCase()));

/** The params without the answers that give nothing, and which those were. */
export function withoutBlanks(spec: ParamSpec, params: unknown, messages: readonly SaidMessage[] = []): { params: Record<string, unknown>; blank: string[] } {
  const kept: Record<string, unknown> = {};
  const blank: string[] = [];
  const none = (name: string, value: unknown) => saysNothing(value) && !isOption(spec[name], value) && !(name === "name" && calledThat(value, messages));
  for (const [name, given] of Object.entries(typeof params === "object" && params !== null ? params : {})) {
    const value = Array.isArray(given) ? given.filter((one) => !none(name, one)) : given;
    if (none(name, value) || (Array.isArray(value) && Array.isArray(given) && given.length > 0 && !value.length)) blank.push(name);
    else kept[name] = value;
  }
  return { params: kept, blank };
}

/* The answers a message carries, each with its question (serializeReply in the chat widget). */
const ANSWER = /^(.{3,60}?\?) (.+)$/;
const answersIn = (text: string) => text.split("\n").flatMap((line) => {
  const [, prompt, answer] = ANSWER.exec(line) ?? [];
  return prompt ? [{ prompt, answer }] : [];
});

/** Whether the message being answered carries answers to questions. */
export const answersQuestions = (messages: readonly SaidMessage[]): boolean => answersIn(lastSaid(messages)).length > 0;

/** Whether a question was just put to them and they gave nothing for it: it is not asked again. */
export const leftOpen = (messages: readonly SaidMessage[], asked: string): boolean => answersIn(lastSaid(messages)).some(({ prompt, answer }) => prompt.toLowerCase() === asked.trim().toLowerCase() && saysNothing(answer));

/** Whether the message being answered is about one of something, and not several: "cancel their order", never "their orders" or "both". */
export const asksForOne = (messages: readonly SaidMessage[], noun: string): boolean =>
  new RegExp(`\\b${noun}\\b(?! (?:ids?|numbers?)\\b)`, "i").test(lastSaid(messages)) && !new RegExp(`\\b(${noun}s|all|every|each|both|any)\\b|\\bORD-\\d+\\b[^]*\\bORD-\\d+\\b`, "i").test(lastSaid(messages));

/** Whether it asks to add one of these: "add a product", "new customer pls". */
export const asksToAdd = (messages: readonly SaidMessage[], noun: string): boolean => new RegExp(`\\b(add|new|create)\\b[^.?\\n]{0,20}\\b${noun}\\b`, "i").test(lastSaid(messages)) && !/\?/.test(lastSaid(messages));

const RECORD_WORDS = "customer|product|storefront|shop|account|card|plan|report";
/** The kind of thing a request changes without saying which: "account" for "edit an account". Null when it names one. */
export const changesAnyOne = (messages: readonly SaidMessage[]): string | null => {
  const [, noun] = new RegExp(`^\\W*(?:(?:please|can you|could you|i (?:want|need) to|id like to|i'd like to) )?(?:edit|change|update|move|rename|adjust) (?:an?|one of (?:my|our|the)|some) (?:saved )?(${RECORD_WORDS}|budget)s?\\b`, "i").exec(lastSaid(messages)) ?? [];
  return noun ? (noun.toLowerCase() === "budget" ? "account" : noun.toLowerCase()) : null;
};

/** Whether they said to add it with no more than they gave; `name` is left out of the reading, since a customer may be called Blank Space. */
export const leavesTheRest = (messages: readonly SaidMessage[], name = ""): boolean =>
  /\b(leave|skip|blank|nothing else|that's all|that is all|no (?:other|more|further) details?|no extras?|just the name|only the name)\b/i.test(name ? lastSaid(messages).replaceAll(name, " ") : lastSaid(messages));

/* The words a detail goes by when a person mentions it: its own name for any not here. */
const MENTIONS: Readonly<Record<string, string>> = {
  email: "e-?mails?",
  phone: "phones?|mobiles?|cells?|telephone",
  contact: "contacts?|ask for|talk to|speak to",
  terms: "terms|pay|pays|paying|payments?|horizon",
  price: "price[ds]?|sells? for|charge",
  cost: "costs?",
  storefronts: "sells?|storefronts?",
  spendLimit: "budget|limit",
  creditLimit: "credit|limit",
  into: "accounts?|bank|paid|pay|money",
};
/* Words that describe a value and give none. */
const VAGUE = "not sure|unsure|another|other|different|somewhere|some|one of|long(er)?|short(er)?|late(r)?|slow(ly)?|extra|extended|flexible|generous|usual|normal|standard|quick(ly)?|fast|low(er)?|high(er)?|small(er)?|big(ger)?|large(r)?|tight|decent|reasonable|cheap(er|ly)?|little|modest";
/* The edges are any character but a letter or a digit, in any alphabet. */
const word = (words: string) => `(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`;
const mentioned = (name: string) => (name === "email" ? `(?:${word(MENTIONS.email)}|@)` : word(MENTIONS[name] ?? name));
/* An email address said and not written: "dave at mail", "dave@", "ann at acme dot com". "Bob at Acme" is where Bob works. */
const HALF_EMAIL = /[^\s@]@|\bat (?:g|hot|proton)?mail\b|\bat (?:outlook|yahoo|icloud)\b|\bat \S+ dot \w+/i;
/* A detail described and not given: "a long pay horizon", "keep the budget low". */
const vagueAbout = (name: string, last: string) => !answersIn(last).length && ((name === "email" && HALF_EMAIL.test(last)) || new RegExp(`${word(VAGUE)}[^.,;\\n]{0,25}${mentioned(name)}|${mentioned(name)}[^.,;\\n]{0,25}${word(VAGUE)}`, "iu").test(last));

/* The details they described with no value to take, among those not given: each is asked about, never picked for them. */
const describedOnly = (spec: ParamSpec, given: Record<string, unknown>, messages: readonly SaidMessage[]): string[] =>
  Object.keys(spec).filter((name) => name !== "name" && given[name] === undefined && vagueAbout(name, lastSaid(messages)));

/* The question for one detail of an action: its own, or the form's label where it asks none. */
const questionAbout = (asks: readonly ActionQuestion[], spec: ParamSpec, param: string): ActionQuestion => {
  const kind = spec[param];
  return { ...(asks.find((asked) => asked.param === param) ?? { param, ask: `${kind.label}?`, ...(kind.kind === "choice" ? { from: "its choices", other: Boolean(kind.other) } : { options: [], other: true }), optional: true }), usual: undefined };
};

/* Whether the message being answered touches on a detail: an answer given to its question, or the word for it. */
function touchedOn(name: string, spec: ParamSpec, last: string): boolean {
  const answers = answersIn(last);
  if (answers.length) return answers.some(({ prompt, answer }) => prompt.startsWith(spec[name].label) && !saysNothing(answer));
  return name === "terms" ? vagueAbout(name, last) : new RegExp(mentioned(name), "iu").test(last);
}
/* Whether they said outright that they have none: "dont know his email", "no phone". */
const saidNone = (name: string, last: string) => !answersIn(last).length && new RegExp(`${word("don['\\u2019]?t (?:know|have)|do not (?:know|have)|no|not sure(?! (?:which|what|where|how))|without|idk")}[^.,;\\n]{0,20}${mentioned(name)}`, "iu").test(last);

export interface NewRecord {
  /** What the record is given. */
  given: ParamValues;
  /** What they hinted at and the app can't take as said, with why when there is a rule it breaks: asked about. */
  unclear: { name: string; why?: string }[];
  /** What they said they don't have: blank, and not asked. */
  blank: string[];
  /** What was sent and has no place, or that nobody said: left out, with why. */
  left: { label: string; why: string }[];
}

/**
 * What a new record is given, from what the model sent: each detail is checked
 * on its own, so one that can't be taken never holds up the rest. `isTheirs`
 * says whether a value is one the reader gave. Only a name that can't be used
 * stops it, since nothing can be added without one.
 */
export function readNewRecord(spec: ParamSpec, sent: unknown, messages: readonly SaidMessage[], isTheirs: (name: string, value: unknown) => boolean): NewRecord | { problem: string } {
  const last = lastSaid(messages);
  const { params, blank } = withoutBlanks(spec, sent, messages);
  const read: NewRecord = { given: {}, unclear: [], blank: [...blank, ...Object.keys(spec).filter((name) => name !== "name" && params[name] === undefined && !blank.includes(name) && saidNone(name, last))], left: [] };
  for (const [name, value] of Object.entries(params)) {
    if (!spec[name]) {
      read.left.push({ label: name, why: "there is no place for it on this record" });
      continue;
    }
    const checked = validateParams({ [name]: { ...spec[name], optional: true } as ParamKind }, { [name]: value });
    if (checked.ok) {
      if (checked.params[name] === undefined) continue;
      if (isTheirs(name, checked.params[name]) && (name !== "terms" || termsGiven(String(checked.params[name]), messages))) read.given[name] = checked.params[name];
      else if (name !== "name" && touchedOn(name, spec, last)) read.unclear.push({ name });
      else read.left.push({ label: spec[name].label, why: "the reader never gave it" });
      continue;
    }
    if (name === "name") return { problem: checked.problems.join(" ") };
    /* What they said just now and can't be used is asked about; one from before that was already asked, or never said, is only left out. */
    const now = [value].flat().some((one) => wasSaid(one, [{ role: "user", content: last }]));
    if (now || touchedOn(name, spec, last)) read.unclear.push({ name, ...(name === "terms" ? {} : { why: checked.problems.join(" ") }) });
    else read.left.push({ label: spec[name].label, why: checked.problems.join(" ") });
  }
  /* Terms typed in answer to the question about them are taken as typed, whatever the model sent, so it is never asked twice. */
  const days = spec.terms && read.given.terms === undefined && !answersIn(last).length && aboutTerms(messages) ? daysSaid(last) : null;
  const typed = days === null ? null : validateParams({ terms: { ...spec.terms, optional: true } as ParamKind }, { terms: `Net ${days}` });
  if (typed?.ok && typed.params.terms !== undefined) {
    read.given.terms = typed.params.terms;
    read.unclear = read.unclear.filter(({ name }) => name !== "terms");
    read.left = read.left.filter(({ label }) => label !== spec.terms.label);
    read.blank = read.blank.filter((name) => name !== "terms");
  }
  for (const name of describedOnly(spec, read.given, messages)) if (!read.blank.includes(name) && !read.unclear.some((one) => one.name === name)) read.unclear.push({ name });
  return read;
}

/* Whether the message being answered is about payment terms: by its own words, or since the last reply asked for them. */
const aboutTerms = (messages: readonly SaidMessage[]) =>
  new RegExp(mentioned("terms"), "iu").test(lastSaid(messages)) || /payment terms[^?\n]*\?/i.test(messages.filter(({ role }) => role === "assistant").at(-1)?.content ?? "");

/* Terms are the reader's when they gave a length of time, or named somebody whose terms they share. */
const termsGiven = (terms: string, messages: readonly SaidMessage[]) =>
  termsWereSaid(terms, messages) || messages.some(({ role, content }) => role === "user" && /\bsame\b[^.\n]{0,30}\bterms\b|\bterms\b[^.\n]{0,30}\b(same|like|match(es|ing)?)\b/i.test(content));

export type Confidence = "low" | "medium" | "high";

/**
 * How sure a request is, from the action's own questions: what of them would be
 * left blank (the ones it can do without and has no value of its own for), and
 * how much of that they gave. A service that comes with its own values leaves
 * nothing blank, so naming it is all it needs.
 */
export function confidenceIn(asks: readonly ActionQuestion[], { given, unclear }: Pick<NewRecord, "given" | "unclear">): Confidence {
  const missing = asks.some(({ param, optional }) => param && !optional && given[param] === undefined);
  const blanks = asks.filter(({ param, optional }) => param && optional).length;
  const details = Object.keys(given).filter((name) => name !== "name").length;
  if (!unclear.length && !missing && details >= Math.floor(blanks / 2)) return "high";
  return details || unclear.length ? "medium" : "low";
}

/** The questions a request still needs, in the action's own order: as many as it is unsure of. `named` when the record itself is already known, as a service being connected is. */
export function questionsLeft(asks: readonly ActionQuestion[], spec: ParamSpec, read: Pick<NewRecord, "given" | "unclear" | "blank">, messages: readonly SaidMessage[], { several = false, named = false } = {}): ActionQuestion[] {
  const { given, unclear, blank } = read;
  const own = named ? [] : asks.filter(({ param }) => param && given[param] === undefined);
  const needed = own.filter(({ optional }) => !optional);
  /* A card of questions could not say which of several it is about. */
  if (several || leavesTheRest(messages, typeof given.name === "string" ? given.name : "")) return needed;
  if (confidenceIn(named ? [] : asks, read) === "high") return [];
  const isUnclear = (param?: string) => unclear.some(({ name }) => name === param);
  /* Most of it is there, or they have been asked once already: only what is needed or was vague. */
  const most = given.name !== undefined && Object.keys(given).length - 1 >= Math.floor(asks.filter(({ param, optional }) => param && optional).length / 2);
  const left = most || answersQuestions(messages) ? own.filter(({ param, optional }) => !optional || isUnclear(param)) : own.filter(({ param, optional }) => !optional || !blank.includes(param!));
  /* The usual answer is no suggestion for one they described another way. */
  return [...left.map((asked) => (isUnclear(asked.param) ? questionAbout(asks, spec, asked.param!) : asked)), ...unclear.filter(({ name }) => !left.some(({ param }) => param === name)).map(({ name }) => questionAbout(asks, spec, name))];
}
