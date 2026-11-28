/**
 * A feedback note the site chat drafts and the visitor sends: the card's
 * data, shared by the chat route's `draft_feedback` tool, which builds it,
 * and the card in website/src/components/SiteChat/FeedbackDraftCard.tsx,
 * which draws it and posts it to /api/feedback on Send.
 *
 * The draft is checked here with the same lists and limits the /feedback
 * page and its route use (`website/src/lib/site-feedback.ts`), so a card can
 * only ever hold a note that route would accept: subjects the model names
 * loosely ("the button", "Merchant sales") are matched to the list, and any
 * it cannot match are left in the message rather than invented.
 */
import {
  COMPONENT_SUBJECTS,
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_NAME_MAX,
  FEEDBACK_SUBJECTS_MAX,
  GENERAL_SUBJECT,
  TEMPLATE_SUBJECTS,
  isFeedbackKind,
  isFeedbackRating,
  isPlausibleEmail,
  type FeedbackKind,
  type FeedbackSubject,
} from "@/lib/site-feedback";

export { FEEDBACK_DRAFT_CARD } from "@/lib/feedback-draft-kind";

/** What the card draws and sends. */
export interface FeedbackDraft {
  /** Unique per draft, so a sent card stays sent if the thread redraws it. */
  id: string;
  kind: FeedbackKind;
  subjects: FeedbackSubject[];
  message: string;
  rating?: number;
  name?: string;
  email?: string;
}

const GENERAL: FeedbackSubject = { value: GENERAL_SUBJECT, label: "The site and docs" };
const ALL_SUBJECTS: FeedbackSubject[] = [GENERAL, ...COMPONENT_SUBJECTS, ...TEMPLATE_SUBJECTS];

const loose = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** A subject the list holds, matched by value, slug or label in any case and spacing. */
export function matchSubject(name: string): FeedbackSubject | null {
  const wanted = loose(name.replace(/^(component|template):/i, ""));
  if (!wanted) return null;
  return (
    ALL_SUBJECTS.find((subject) => subject.value === name) ??
    ALL_SUBJECTS.find(
      (subject) => loose(subject.label) === wanted || loose(subject.value.split(":").pop() ?? "") === wanted,
    ) ??
    null
  );
}

/**
 * The draft for the tool's input, or the reason there is none, in words the
 * model can act on. Unknown subjects are reported, never kept.
 */
export function buildFeedbackDraft(
  input: Record<string, unknown>,
  id: string,
): { draft: FeedbackDraft; unmatched: string[] } | { error: string } {
  const kind = input.kind;
  if (!isFeedbackKind(kind)) return { error: 'kind must be "feedback" or "request".' };
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (!message) return { error: "message is empty: write the visitor's note before drafting it." };
  if (message.length > FEEDBACK_MESSAGE_MAX) return { error: `message is over ${FEEDBACK_MESSAGE_MAX} characters: shorten it.` };

  const names = Array.isArray(input.subjects) ? input.subjects.filter((item): item is string => typeof item === "string") : [];
  const subjects: FeedbackSubject[] = [];
  const unmatched: string[] = [];
  for (const name of names) {
    const subject = matchSubject(name);
    if (!subject) unmatched.push(name);
    else if (!subjects.some((kept) => kept.value === subject.value)) subjects.push(subject);
  }

  const draft: FeedbackDraft = { id, kind, subjects: subjects.slice(0, FEEDBACK_SUBJECTS_MAX), message };
  if (isFeedbackRating(input.rating)) draft.rating = input.rating;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name && name.length <= FEEDBACK_NAME_MAX) draft.name = name;
  const email = typeof input.email === "string" ? input.email.trim() : "";
  if (email && isPlausibleEmail(email)) draft.email = email;
  return { draft, unmatched };
}
