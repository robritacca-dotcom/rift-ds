/**
 * The feedback form's shared contract: what kind of note a submission is,
 * what it may be about, the optional rating's scale and how long each field
 * may run. The page builds its picker from these lists
 * and `/api/feedback` checks every submission against the same lists, so a
 * caller cannot store a subject the form does not offer or a field longer
 * than the form allows.
 *
 * A submission is `feedback` on what exists or a `request` for something
 * that does not, and names any number of subjects up to
 * `FEEDBACK_SUBJECTS_MAX`, or none: a request for a new component has no
 * page to name. A subject is one of three shapes: `component:<slug>` for a component page
 * (the library's and the chat widget's, from the same list the docs pages
 * use), `template:<slug>` for a template screen, or `site` for anything else.
 * Safe to import from client and server alike.
 */
import { componentPages } from "@/data/component-pages";
import { templatesSidebarLinks } from "@/config/navigation";

/** The subject that means "nothing in particular": the site, the docs, the package. */
export const GENERAL_SUBJECT = "site";

/** What a submission is: a note on what exists, or an ask for something new. */
export const FEEDBACK_KINDS = ["feedback", "request"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

/** Whether a kind is one the form offers. */
export function isFeedbackKind(value: unknown): value is FeedbackKind {
  return typeof value === "string" && (FEEDBACK_KINDS as readonly string[]).includes(value);
}

/** The most subjects one submission may name. */
export const FEEDBACK_SUBJECTS_MAX = 12;

/** The rating scale: an optional 1 to this many stars for the experience so far. */
export const FEEDBACK_RATING_MAX = 5;

/** Whether a rating is a whole number of stars on the scale. */
export function isFeedbackRating(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= FEEDBACK_RATING_MAX;
}

/** The longest a message may run, in characters. */
export const FEEDBACK_MESSAGE_MAX = 4000;
/** The longest a name may run, in characters. */
export const FEEDBACK_NAME_MAX = 100;
/** The longest an email address may run, in characters (the RFC ceiling). */
export const FEEDBACK_EMAIL_MAX = 254;

export interface FeedbackSubject {
  value: string;
  label: string;
}

const TEMPLATE_PREFIX = "/templates/";

/** Every component page, alphabetical by label. */
export const COMPONENT_SUBJECTS: FeedbackSubject[] = componentPages
  .map((page) => ({ value: `component:${page.slug}`, label: page.label }))
  .sort((a, b) => a.label.localeCompare(b.label));

/** Every template screen in the order the templates index lists them. */
export const TEMPLATE_SUBJECTS: FeedbackSubject[] = templatesSidebarLinks
  .filter((link) => link.href.startsWith(TEMPLATE_PREFIX))
  .map((link) => ({
    value: `template:${link.href.slice(TEMPLATE_PREFIX.length)}`,
    label: link.label,
  }));

const SUBJECT_VALUES: ReadonlySet<string> = new Set([
  GENERAL_SUBJECT,
  ...COMPONENT_SUBJECTS.map((subject) => subject.value),
  ...TEMPLATE_SUBJECTS.map((subject) => subject.value),
]);

/** Whether a subject is one the form offers. */
export function isFeedbackSubject(value: unknown): value is string {
  return typeof value === "string" && SUBJECT_VALUES.has(value);
}

/* The everyday address shape: a local part of the usual characters with no
   leading, trailing or doubled dot, then a domain of letter-digit-hyphen
   labels ending in a top-level domain of two or more letters. Quoted local
   parts and bare IP domains are legal and refused: nobody leaves one here. */
const EMAIL_SHAPE =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

/** Whether an email address has the shape of a real one. The server also checks its domain takes mail. */
export function isPlausibleEmail(value: string): boolean {
  return value.length <= FEEDBACK_EMAIL_MAX && EMAIL_SHAPE.test(value);
}

/** The part after the at sign, lower-cased. */
export const emailDomain = (value: string) => value.slice(value.lastIndexOf("@") + 1).toLowerCase();

/** What the page sends. Name and email are optional and may be empty. */
export interface FeedbackSubmission {
  kind: FeedbackKind;
  subjects: string[];
  message: string;
  /** Stars for the experience so far, 1 to FEEDBACK_RATING_MAX; absent when not given. */
  rating?: number;
  name?: string;
  email?: string;
  /** A field no person fills: the form hides it, so a value means a bot. */
  website?: string;
}
