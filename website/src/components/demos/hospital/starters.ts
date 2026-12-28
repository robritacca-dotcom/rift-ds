import { HOSPITAL_PATH } from "@/lib/demos/hospital/features";

/**
 * The chat's starters, three a page, written for the page the person is on. A
 * starter never asks for what the page already shows: it finds, counts or
 * acts. Each is a thing the app's own records and actions answer, and each
 * fits a chip (SUGGESTION_MAX_CHARS). The first row that matches the path wins.
 */
const PAGES: readonly (readonly [path: string, starters: readonly string[]])[] = [
  ["/arrivals", ["Who has waited longest?", "How many came by ambulance?", "Who still needs an armband?"]],
  ["/check-in", ["Who is missing a contact?", "Check Tomasz Kowalczyk’s card", "Check in Olivia Bergström"]],
  ["/triage", ["Who was triaged most recently?", "Chart visits by triage level", "Move Fatima to fast track"]],
  ["/patients", ["Who has no family doctor?", "Which cards are not checked?", "Register a new patient"]],
  ["/activity", ["What did Rift AI change?", "What can still be undone?", "Who was triaged last?"]],
  ["/permissions", ["What do you need to ask for?", "What is blocked?", "Which agents are connected?"]],
];
const HOME = ["Whose reassessment is overdue?", "Chart visits by triage level", "Check in a patient"];

/** The three starters for a path, and the key their reveal is held by. */
export function startersFor(pathname: string): { key: string; starters: { id: string; label: string }[] } {
  const at = pathname.startsWith(HOSPITAL_PATH) ? pathname.slice(HOSPITAL_PATH.length) : pathname;
  const [key, labels] = PAGES.find(([path]) => at === path || at.startsWith(`${path}/`)) ?? ["/", HOME];
  return { key, starters: labels.map((label, index) => ({ id: `${key}-${index}`, label })) };
}

/** Every path that has starters of its own, for the check that each fits a chip. */
export const STARTER_PATHS = [HOSPITAL_PATH, ...PAGES.map(([path]) => `${HOSPITAL_PATH}${path}`)];
