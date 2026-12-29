/**
 * The family demo's server half: the one path every change takes, whoever asks
 * (the page, Rift AI or an agent over MCP). Its records are in memory, started
 * from the seeded ledger, and read through the signed-in person's access: an
 * account they may not see does not exist for them, nor for an assistant
 * acting for them.
 *
 * Every visitor has a household of their own (visitor.ts), kept for a day
 * after its last use (store.ts): Redis on the live site, memory in a test.
 * It is on with the demos' own switch and behind their guardrails.
 */
import { createAppServer, createOverlayData, type AppPerson } from "rift-ds/app/server";
import { demosEnabled } from "@/lib/demos/guardrails";
import { DAY, familyStore, withHistory } from "./store";
import { visitorOf } from "./visitor";
import type { ActionRecord } from "rift-ds/app";
import { FAMILY_TODAY, accessOf, accountById, memberById, type MemberId } from "@/data/family-ledger";
import { DOCUMENT_SEED, RECIPIENT_SEED, SCHEDULE_SEED, FAMILY_SEED, MONEY_OUT_SEED, PEOPLE_SEED, REPORT_SEED, SIGNED_IN, HOUSEHOLD_MARK, familyApp, memberAsking, type AccountValues, type MemberValues, type TransactionValues } from "./features";

const KEEP = "family-demo";
const SEED = {
  ...FAMILY_SEED,
  ...REPORT_SEED,
  ...MONEY_OUT_SEED,
  ...PEOPLE_SEED,
  ...RECIPIENT_SEED,
  ...SCHEDULE_SEED,
  ...DOCUMENT_SEED,
} as unknown as Record<string, ActionRecord[]>;

/*
 * The app's clock: always the ledger's own day, at the time of day it really is in Toronto. Every server reads the
 * same time, so a change made on one and read on another is dated in order, and "today" never moves off the ledger's.
 */
const familyNow = () => {
  const [hours, minutes, seconds] = new Date().toLocaleTimeString("en-CA", { timeZone: "America/Toronto", hour12: false }).split(":").map(Number);
  /* Midnight in Toronto on that day is 05:00 UTC: the ledger's day is in winter. */
  return Date.parse(`${FAMILY_TODAY}T05:00:00Z`) + (((hours % 24) * 60 + minutes) * 60 + seconds) * 1000 + (Date.now() % 1000);
};

const accessTo = (id: string, values: AccountValues, viewer: MemberId) => {
  /* What a parent set for the account comes first: an admin controls it, a viewer sees it, and nobody else does. */
  if (values.admins) return values.admins.includes(viewer) ? "control" : (values.viewers ?? []).includes(viewer) ? "view" : "none";
  /* The household's rule, for an account in the seed and for one opened or connected since: its owners run it, a partner sees it, and a child sees only what is theirs. */
  return accessOf({ owners: values.ownerIds, beneficiary: accountById(id)?.beneficiary ?? values.beneficiary ?? undefined }, viewer);
};

const TEAM = "bennett";

/*
 * The months of activity a household has behind it, so Activity opens with a
 * history: what Vanessa, Kurt, Rift AI and a connected agent did before today.
 * Sample lines, dated back from now, each older than the day an Undo lasts, so
 * none offers one. They are written once, when the log is empty.
 */
const HISTORY: readonly {
  action: string;
  title: string;
  facts: { label: string; value: string }[];
}[] = [
  {
    action: "move-money",
    title: "Move money: Family Account",
    facts: [
      { label: "To", value: "Mia’s Youth Savings" },
      { label: "Amount", value: "$50.00" },
    ],
  },
  {
    action: "move-money",
    title: "Move money: Joint Chequing",
    facts: [
      { label: "To", value: "High-Interest Savings" },
      { label: "Amount", value: "$300.00" },
    ],
  },
  {
    action: "move-money",
    title: "Move money: Vanessa’s Everyday Chequing",
    facts: [
      { label: "To", value: "Vanessa’s Cash Back Visa" },
      { label: "Amount", value: "$612.40" },
    ],
  },
  {
    action: "send-money",
    title: "Send money: Family Account",
    facts: [
      { label: "To", value: "Guelph Minor Hockey" },
      { label: "Send by", value: "Interac e-Transfer" },
      { label: "Amount", value: "$385.00" },
    ],
  },
  {
    action: "send-money",
    title: "Send money: Family Account",
    facts: [
      { label: "To", value: "Mark Delaney" },
      { label: "Send by", value: "Interac e-Transfer" },
      { label: "Amount", value: "$260.00" },
    ],
  },
  {
    action: "set-card-limits",
    title: "Set card limits: Mia’s Youth Account",
    facts: [{ label: "Card daily limit", value: "$30.00 → $40.00" }],
  },
  {
    action: "set-card-limits",
    title: "Set card limits: Mia’s Youth Account",
    facts: [{ label: "Card monthly limit", value: "$150.00 → $200.00" }],
  },
  {
    action: "lock-card",
    title: "Lock card: Mia’s Youth Account",
    facts: [{ label: "Card locked", value: "No → Yes" }],
  },
  {
    action: "unlock-card",
    title: "Unlock card: Mia’s Youth Account",
    facts: [{ label: "Card locked", value: "Yes → No" }],
  },
  {
    action: "recategorize",
    title: "Change category: Costco Wholesale",
    facts: [{ label: "Category", value: "Shopping → Groceries" }],
  },
  {
    action: "recategorize",
    title: "Change category: Shoppers Drug Mart",
    facts: [{ label: "Category", value: "Shopping → Health" }],
  },
  {
    action: "recategorize",
    title: "Change category: 4 transactions",
    facts: [{ label: "Category", value: "Fun → Kids" }],
  },
  {
    action: "rename-account",
    title: "Rename account: Family Account",
    facts: [{ label: "Name", value: "Household Account → Family Account" }],
  },
  {
    action: "connect-account",
    title: "Connect an account",
    facts: [
      { label: "Held at", value: "Tangerine" },
      { label: "Name", value: "High-Interest Savings" },
    ],
  },
  {
    action: "keep-bill",
    title: "Keep bill: Disney+",
    facts: [{ label: "Worth a look", value: "Price went up → None" }],
  },
];
const WHO: readonly {
  person: string;
  source: "page" | "assistant" | "agent";
  client?: string;
  permission?: "once" | "always";
}[] = [
  { person: "Vanessa Bennett", source: "page" },
  { person: "Vanessa Bennett", source: "assistant", permission: "once" },
  { person: "Kurt Bennett", source: "page" },
  { person: "Vanessa Bennett", source: "assistant", permission: "always" },
  {
    person: "Vanessa Bennett",
    source: "agent",
    client: "Claude",
    permission: "once",
  },
  { person: "Kurt Bennett", source: "assistant", permission: "once" },
];

/** The household's history as log lines, newest first: read after whatever the household has done itself, never written. */
function historyLines(team: string): Record<string, unknown>[] {
  /* A fixed pattern, not chance, so every start draws the same history: a change every two or three days, more of them near month ends, back about five months. */
  const DAY = 86_400_000;
  const start = familyNow();
  const lines: Record<string, unknown>[] = [];
  for (let index = 0, days = 2; days < 150; index += 1, days += 1 + ((index * 7) % 4)) {
    const { action, title, facts } = HISTORY[(index * 5) % HISTORY.length];
    const who = WHO[(index * 3) % WHO.length];
    const at = new Date(start - days * DAY - ((index * 37) % 9) * 3_600_000).toISOString();
    lines.push({
      id: `history-${index}`,
      action,
      title,
      at,
      facts,
      team,
      changes: [],
      params: {},
      ...who,
    });
  }
  return lines;
}

/** On with the demos' own switch (DEMOS_ENABLED, lib/demos/guardrails.ts), and off by itself with FAMILY_DEMO=off. */
export const FAMILY_ON = demosEnabled() && process.env.FAMILY_DEMO !== "off";

/** The parent signed in, in one visitor's household: the id carries whose, so everything the app keeps by person or by team is that household's alone. */
const SEPARATOR = HOUSEHOLD_MARK;
export const personOf = (visitor: string): AppPerson => ({ id: `${SIGNED_IN.id}${SEPARATOR}${visitor}`, name: SIGNED_IN.name, team: `${TEAM}${SEPARATOR}${visitor}` });
/** Which member of the family a person is, whichever household they are in. */
const memberOf = (person: AppPerson) => memberAsking(person).id;

/**
 * One household's server. The demo's own keeps its memory across the dev
 * server's reloads (`keep`); a test or an eval asks for one of its own, which
 * starts from the seed, with no history unless asked, and shares nothing.
 */
export function createFamilyServer({ keep, history = true, person }: { keep?: string; history?: boolean; person?: (request: Request) => AppPerson | null } = {}) {
  /* The demo's own is every visitor's: Redis on the live site, each household under its own keys. A test's is a memory of its own. */
  const kept = familyStore(keep);
  const store = history ? withHistory(kept, (key) => historyLines(key.slice("log:".length))) : kept;
  /* The household's records: the seeded ledger, apart from the framework, with what this visitor changed kept as a patch for a day. */
  const data = createOverlayData(familyApp, kept, { seed: SEED, ttlSeconds: DAY });
  return createAppServer({
    app: familyApp,
    /* Canadian dollars are written "$" here, as a Canadian bank writes them. */
    /* Undo is offered for a day (plans/master-plan.md, settled by the owner), so the history below it is a record and nothing more. */
    undoFor: 86_400_000,
    /* The app's clock is the ledger's: it is always the demo's own day, so a change made now is dated as the family's records are, and still counts as new. */
    now: familyNow,
    locale: "en-CA",
    timeZone: "America/Toronto",
    data: {
      /*
       * Who may see what, and nothing else: every figure that is worked out (an account's facts, a payday, a month's
       * spending, the month still running, a loan's schedule) is the kinds' own `derive` in features.ts, which reads
       * through this, so what it works out is from the records this person sees.
       */
      read: async (entity, person) => {
        const viewer = memberOf(person);
        const child = memberById(viewer)?.role === "child";
        /* `access` turns on who is reading, so it is laid on here; the framework keeps it out of what is written (the kind names it in `derive.fields`). */
        const accounts = ((await data.read("accounts", person)) as ActionRecord<AccountValues>[]).flatMap((record) => {
          const access = accessTo(record.id, record.values, viewer);
          return access === "none" ? [] : [{ ...record, values: { ...record.values, access } as AccountValues }];
        });
        if (entity === "accounts") return accounts as unknown as ActionRecord[];
        const seen = new Set<string | null>(accounts.map((record) => record.id));
        const rows = (await data.read(entity, person)) as ActionRecord<TransactionValues>[];
        /* A row that belongs to an account (a transaction, a holding, a bill) is seen with it. */
        if (entity === "transactions" || entity === "holdings" || entity === "bills") return rows.filter((record) => seen.has(record.values.account)) as unknown as ActionRecord[];
        if (entity === "schedules") return (rows as unknown as ActionRecord<{ from: string; to: string | null }>[]).filter((record) => seen.has(record.values.from) || seen.has(record.values.to)) as unknown as ActionRecord[];
        if (entity === "documents") return (rows as unknown as ActionRecord<{ account: string | null }>[]).filter((record) => (record.values.account ? seen.has(record.values.account) : !child)) as unknown as ActionRecord[];
        /* A parent's pay is theirs and their partner's to see. */
        if (entity === "members") return (rows as unknown as ActionRecord<MemberValues>[]).map((record) => (child && record.id !== viewer ? { ...record, values: { ...record.values, salary: null, netPay: null, employer: null, jobTitle: null, jobSince: null, paySchedule: null, note: null } } : record)) as unknown as ActionRecord[];
        /* The household's own books (its months, its home, its loans, who it pays) are the parents'. */
        return child ? [] : (rows as unknown as ActionRecord[]);
      },
      write: data.write,
    },
    store,
    /* Whose household: the visitor their cookie names. A request with none is nobody's; the app's own route gives every visitor one (visitor.ts). */
    person:
      person ??
      ((request: Request): AppPerson | null => {
        const visitor = FAMILY_ON ? visitorOf(request) : null;
        return visitor ? personOf(visitor) : null;
      }),
  });
}

export const familyServer = createFamilyServer({ keep: KEEP });
