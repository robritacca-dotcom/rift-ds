/**
 * Whether a removal is of the one record the reader meant. A model asked to
 * "take the restock off" with two restocks on the calendar will sometimes pick
 * one and remove it, so the server reads their words against every record
 * there is: when another fits them just as well, they are asked which.
 *
 * It only stops a guess. Words that tell the records apart in a way the names
 * can't show ("the oldest one", "the one on Friday", "that restock"), a record
 * they have open or ticked, or one the reply before was about, are the
 * model's to read. Pure.
 */

import type { SaidMessage } from "./said-name";

/** What one question card holds: as many answers as this, each no longer than a chip. The chat's own limits, whose module a route can't load; which-record.test.ts holds the two together. */
export const MOST_ANSWERS = 5;
export const LONGEST_ANSWER = 30;

/** A record as a person might describe it: what it is called, and the words for what it is (its type, its category, who looks after it). */
export interface DescribedRecord {
  id: string;
  name: string;
  about?: string;
}

const STOP = new Set("a an and the of on in to for with from off my our your is it at by or".split(" "));
const wordsOf = (text: string) => text.toLowerCase().normalize("NFKD").replace(/(\d+)(?:st|nd|rd|th)\b/g, "$1").match(/[\p{L}\p{N}]+/gu) ?? [];
/* One word however many of it: "chairs" is a chair. */
const stem = (word: string) => (word.length > 3 && !word.endsWith("ss") ? word.replace(/s$/, "") : word);
const plain = (text: string) => ` ${wordsOf(text).join(" ")} `;

/* Words that point at one in a way its name can't show. */
const POINTED = /\b(this|that|which|whose|who|first|second|third|last|next|previous|earlier|later|latest|older|newer|other|most|least|today|tomorrow|tonight|week|month|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:old|new|bigg?|small|larg|cheap|pric|long|short|low|high|slow|bus|near|soon|earli|quiet|weak)i?est|worst)\b/i;
const SEVERAL = /\b(all|both|every|everything|each|any|either|them|these|those|ones|two|three|four|five)\b/i;
const ONE_OF = /\bone of\b/i;
const ANY_ONE = /\b(one of|an?|some|someone|somebody|something)\b/i;

/**
 * The records the reader's words fit equally well, when that is more than one
 * and they asked for one: those to choose from. Empty when the choice is theirs.
 * `many` is the plural of the kind ("plans").
 */
export function fitsAsWell<R extends DescribedRecord>(chosen: readonly string[], all: readonly R[], many: string, messages: readonly SaidMessage[]): R[] {
  const last = messages.filter(({ role }) => role === "user").at(-1)?.content ?? "";
  const before = messages.filter(({ role }) => role === "assistant").at(-1)?.content;
  const picked = all.filter(({ id }) => chosen.includes(id));
  if (!last || !picked.length || POINTED.test(last)) return [];

  const raw = wordsOf(last).filter((word) => !STOP.has(word));
  const said = new Set(raw.map(stem));
  const shared = new Map(all.map(({ id, name, about = "" }) => [id, new Set(wordsOf(`${name} ${about}`).map(stem).filter((word) => said.has(word)))]));
  const own = (record: R) => shared.get(record.id)!;
  const rivals = (record: R) => all.filter((other) => other.id !== record.id && [...own(record)].every((word) => own(other).has(word)));

  /* "The restocks" and "our Wayne customers" are several; "remove Wayne from our customers" is one. */
  const names = new Set(all.flatMap(({ name }) => wordsOf(name)));
  const matched = new Set(picked.flatMap((record) => [...own(record)]));
  const plural = raw.some((word) => word !== stem(word) && matched.has(stem(word)) && !names.has(word)) || new RegExp(`\\b${many}\\b`, "i").test(last.replace(new RegExp(`\\b(?:from|off|in|on|of)\\s+(?:\\w+\\s+){0,2}${many}\\b`, "gi"), ""));
  if (!ONE_OF.test(last) && (SEVERAL.test(last) || plural)) return [];

  if (picked.some((record) => !own(record).size)) return picked.length === 1 && !before && ANY_ONE.test(last) && all.length > 1 ? [...picked, ...rivals(picked[0])] : [];
  if (picked.length > 1) {
    const alike = picked.every((record) => picked.every((other) => other === record || rivals(record).includes(other)));
    return alike ? [...picked, ...rivals(picked[0]).filter((other) => !picked.includes(other))] : [];
  }

  const [one] = picked;
  if (plain(last).includes(plain(one.name))) return [];
  /* "TikTok or Instagram" names both. */
  const others = /\bor\b/i.test(last) ? all.filter((other) => other !== one && own(other).size) : rivals(one);
  /* The reply before was about this one alone, so "the restock" is that one. */
  const told = (record: R) => Boolean(before) && plain(before!).includes(plain(record.name.replace(/, [^,]+$/, "")));
  if (told(one) && !others.some(told)) return [];
  return others.length ? [one, ...others] : [];
}
