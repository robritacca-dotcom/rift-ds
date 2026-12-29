import { MEMBERS } from "@/data/family-ledger";
import { FAMILY_PATH } from "@/lib/demos/family/features";

/**
 * The chat's starters, three a page, drawn as the Shop's are (a numbered
 * list) and written for the page the person is on. A starter never asks for
 * what the page already shows: it compares, totals, looks ahead or acts,
 * which is what the assistant adds. Each is a thing the app's own records and
 * actions answer, and each fits a chip (SUGGESTION_MAX_CHARS).
 * The first row that matches the path wins, so a page sits above its section.
 */
const PAGES: readonly (readonly [path: string, starters: readonly string[]])[] = [
  ["/accounts/transactions", ["What did we spend at Costco?", "Any charges that doubled up?", "File Costco under Shopping"]],
  ["/accounts/expenses", ["Groceries against last month?", "What is spending up on?", "Which bills can we drop?"]],
  ["/accounts/debts/mortgage", ["Interest left until paid off?", "How many payments are left?", "Set the house at $810,000"]],
  ["/accounts/debts", ["Total interest paid in 2026?", "When is the car paid off?", "Pay the Visa in full"]],
  ["/accounts/", ["What came out this month?", "Biggest payment from here?", "Lower its payment limit"]],
  ["/accounts", ["How much sits at each bank?", "Is any card near its limit?", "Open a savings for Mark"]],
  ["/calendar", ["Can cash cover this week?", "What leaves before payday?", "Pay the gas bill now"]],
  ["/move/scheduled", ["What does Mia get a month?", "Raise Mia\u2019s allowance to $20", "Pause Mia\u2019s allowance"]],
  ["/move/bills", ["What do bills cost a year?", "Which bills doubled up?", "Cancel the gym"]],
  ["/move/recipients", ["Who have we never paid?", "Send Priya $45", "Add a recipient"]],
  ["/move", ["How much moved to savings?", "Send Priya $45", "Pay the Visa in full"]],
  ["/cards", ["What did Mia\u2019s card spend?", "Lock Mia\u2019s card", "Set Mia\u2019s card to $25 a day"]],
  ["/reports", ["2026 income against 2025?", "Best month for saving?", "Which holding is down?"]],
  ["/documents", ["What is missing for taxes?", "When does the T4 arrive?", "Total RRSP contributions?"]],
  ["/activity", ["What did Kurt change?", "What can still be undone?", "What did Rift AI do lately?"]],
  ["/how-it-works", ["What do you need to ask for?", "Which agents are connected?", "What can still be undone?"]],
  ["/permissions", ["What do you need to ask for?", "What is blocked?", "Which agents are connected?"]],
];
/* The dashboard's: its figures are already on the page, so these ask what the page does not say. */
const HOME = ["Did we save more than in 2025?", "Which bills can we drop?", "Move $50 to Mia\u2019s savings"];

/** A member's own page: a child's is about their card and allowance, a parent's about their pay. */
function memberStarters(id: string): readonly string[] | null {
  const member = MEMBERS.find((row) => row.id === id);
  if (!member) return null;
  const first = member.name.split(" ")[0];
  return member.role === "child" ? [`What does ${first} spend most on?`, `How much has ${first} saved?`, `Make ${first}\u2019s avatar pixel art`] : [`How much has ${first} invested?`, `When is ${first} paid next?`, `What does ${first} owe?`];
}

/** The three starters for a path, and the key their reveal is held by: a new page replays it, the same page shows them standing. */
export function startersFor(pathname: string): { key: string; starters: { id: string; label: string }[] } {
  const at = pathname.startsWith(FAMILY_PATH) ? pathname.slice(FAMILY_PATH.length) : pathname;
  const member = at.startsWith("/people/") ? memberStarters(at.split("/")[2] ?? "") : null;
  const [key, labels] = member ? [at, member] : (PAGES.find(([path]) => (path.endsWith("/") ? at.startsWith(path) && at.length > path.length : at === path || at.startsWith(`${path}/`))) ?? ["/", HOME]);
  return { key, starters: labels.map((label, index) => ({ id: `${key}-${index}`, label })) };
}

/** Every path that has starters of its own, for the check that each fits a chip. */
export const STARTER_PATHS = [FAMILY_PATH, ...PAGES.map(([path]) => `${FAMILY_PATH}${path}${path.endsWith("/") ? "family" : ""}`), ...MEMBERS.map((member) => `${FAMILY_PATH}/people/${member.id}`)];
