/**
 * What a person may type into the Rift demo and have it kept: a saved report's
 * name; a customer's name, contact, email address and phone number; a product's
 * name and description; and, in place of picking one from the list, a product's
 * category, a customer's segment, region, owner and payment terms, an account's
 * use and owner, and what a plan is. That is everything the business decides
 * for itself. A storefront and a bank account are services the app connects to,
 * so those are only ever picked. Each is one short line, held to a shape here, because a store keeps it and an
 * assistant or an agent reads it back, as data and never as instructions
 * (agent-ready.md, rule 10). params.test.ts holds the list of them, and /privacy
 * names each one, so a new one is added in all three. Pure.
 */

/** A choice whose list is only where people start: it takes a short line of their own too. */
export const ownWords = { maxLength: 40, check: (text: string) => nameProblem(text) } as const;
/** The same for payment terms, which are counted in days wherever a due date is worked out. */
export const ownTerms = { maxLength: 8, check: (text: string) => (/^net [1-9]\d{0,2}$/i.test(text) ? null : 'must be "Due on receipt", or "Net" and a number of days up to 999, such as Net 75') } as const;

/** What is wrong with a name, completing "Name …": markup, or a link or an address where a name goes. Null when nothing is. */
export const nameProblem = (text: string): string | null =>
  /[<>[\]{}`|\\]/.test(text) ? "cannot hold < > [ ] { } ` | or \\" : /:\/\/|\bwww\.|\S@\S+\.\S/i.test(text) ? "cannot hold a link or an email address" : /[\p{L}\p{N}]/u.test(text) ? null : "needs a letter or a number";

/** The same for an email address: its shape alone, since the demo never writes to one. */
export const emailProblem = (text: string): string | null => (/^[\p{L}\p{N}.!#$%&'*+/=?^_~-]+@[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+$/u.test(text) ? null : "must be an email address, such as ada@bluebird.example");

/** The same for a phone number: digits as people write them, with an extension after them if there is one. */
export const phoneProblem = (text: string): string | null =>
  /^\+?[\d\s().-]+(\s?(x|ext\.?)\s?\d{1,6})?$/i.test(text) && (text.match(/\d/g)?.length ?? 0) >= 7 ? null : "must be a phone number, such as (212) 555-0123";
