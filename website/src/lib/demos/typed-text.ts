/**
 * What a person may type into the Rift demo and have it kept: a saved report's
 * name, and a customer's name, contact, email address and phone number. Each is
 * one short line, held to a shape here, because a store keeps it and an
 * assistant or an agent reads it back, as data and never as instructions
 * (agent-ready.md, rule 10). params.test.ts holds the list of them, and /privacy
 * names each one, so a new one is added in all three. Pure.
 */

/** What is wrong with a name, completing "Name …": markup, or a link or an address where a name goes. Null when nothing is. */
export const nameProblem = (text: string): string | null =>
  /[<>[\]{}`|\\]/.test(text) ? "cannot hold < > [ ] { } ` | or \\" : /:\/\/|\bwww\.|\S@\S+\.\S/i.test(text) ? "cannot hold a link or an email address" : /[\p{L}\p{N}]/u.test(text) ? null : "needs a letter or a number";

/** The same for an email address: its shape alone, since the demo never writes to one. */
export const emailProblem = (text: string): string | null => (/^[\p{L}\p{N}.!#$%&'*+/=?^_~-]+@[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+$/u.test(text) ? null : "must be an email address, such as ada@bluebird.example");

/** The same for a phone number: digits as people write them, with an extension after them if there is one. */
export const phoneProblem = (text: string): string | null =>
  /^\+?[\d\s().-]+(\s?(x|ext\.?)\s?\d{1,6})?$/i.test(text) && (text.match(/\d/g)?.length ?? 0) >= 7 ? null : "must be a phone number, such as (212) 555-0123";
