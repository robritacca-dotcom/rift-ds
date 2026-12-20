/**
 * Fernwork Studio's kinds of record with a page of their own, one row each: the
 * page and table they live on, the word for one, and their ids' shape. The
 * route of each record's page, the chat's context, its tool and its card links,
 * the toast's Show, and an agent's record ids all read it, so a kind a visit
 * can add to (a new client) is known everywhere its ids can appear. Client-safe.
 */

export const STUDIO_RECORD_KINDS = {
  invoices: { noun: "invoice", prefix: "INV-", digits: 4, example: "INV-0142" },
  estimates: { noun: "estimate", prefix: "EST-", digits: 4, example: "EST-0028" },
  clients: { noun: "client", prefix: "CL-", digits: 2, example: "CL-01" },
  projects: { noun: "project", prefix: "PR-", digits: 2, example: "PR-01" },
  expenses: { noun: "expense", prefix: "EXP-", digits: 4, example: "EXP-0042" },
  timesheet: { noun: "time entry", prefix: "T-", digits: 5, example: "T-00042" },
} as const;
export type StudioRecordPage = keyof typeof STUDIO_RECORD_KINDS;

const PAGES = Object.keys(STUDIO_RECORD_KINDS) as StudioRecordPage[];

/** The page an id's record lives on, or undefined for an id of no such shape. An id of the right shape may name a record a visit made, which only the replayed ledger knows. */
export const studioPageOf = (id: unknown): StudioRecordPage | undefined =>
  typeof id === "string" ? PAGES.find((page) => id.startsWith(STUDIO_RECORD_KINDS[page].prefix) && new RegExp(`^\\d{${STUDIO_RECORD_KINDS[page].digits}}$`).test(id.slice(STUDIO_RECORD_KINDS[page].prefix.length))) : undefined;

/** Every kind's id by example, as a tool tells a model: "invoices as INV-0142". */
export const STUDIO_ID_EXAMPLES = PAGES.map((page) => `${page} as ${STUDIO_RECORD_KINDS[page].example}`).join(", ");
