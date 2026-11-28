/**
 * POST /api/feedback: the /feedback page's form. Stores each submission in
 * the site's Upstash Redis, beside the chat's exchange log, for the
 * `feedback-review` skill to read and analyse; `scripts/site-feedback.mjs`
 * is the reader and restates the key shape below.
 *
 * One Redis list per UTC month, `feedback:entries:<YYYY-MM>`, one JSON line
 * per submission: when, the kind, the subjects, the message, the rating,
 * the name and
 * email if given, and the visitor hash the chat uses (salted, one-way, never
 * an address). A month's list expires a year after its first line, so no
 * note outlives a year, which /privacy states; the two change together.
 *
 * Unlike the chat, this route fails closed: with Redis unset or unreachable
 * it answers 503 and the page says so, because telling someone their note
 * was kept when it was not is worse than asking them to try again. Every
 * field is checked against `website/src/lib/site-feedback.ts`, an email's
 * domain must publish somewhere to deliver mail (a null MX, ".", means it
 * takes none), the same
 * lists and limits the form is built from. Three limits keep it cheap to
 * run: a few submissions per visitor per ten minutes, a daily cap per
 * visitor, and a site-wide daily ceiling. A filled honeypot field is
 * answered as a success and stored nowhere.
 *
 * The site chat can draft a note on a card; the card's Send posts here like
 * the page does, marked `source: "chat"`, and the signed receipt this route
 * answers with is how the chat learns the note was stored.
 *
 * Nothing here calls a model, and nothing a visitor writes enters the chat
 * corpus: the words stay in Redis until the owner reads them.
 */
import { resolve4, resolve6, resolveMx } from "node:dns/promises";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import {
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_NAME_MAX,
  FEEDBACK_SUBJECTS_MAX,
  isFeedbackKind,
  isFeedbackRating,
  isFeedbackSubject,
  isPlausibleEmail,
  emailDomain,
} from "@/lib/site-feedback";
import { signFeedbackReceipt } from "@/lib/feedback-receipt";
import { guardrails } from "../chat/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENTRY_TTL_SECONDS = 60 * 60 * 24 * 365;
const SITE_DAILY_CAP = Number(process.env.FEEDBACK_DAILY_CAP ?? 200);
const MAX_BODY_BYTES = 16_000;

const redis =
  process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
    ? new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN })
    : null;

const limiter = (name: string, limit: number, window: "10 m" | "24 h") =>
  redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, window),
        prefix: `feedback:rl:${name}`,
        analytics: false,
      })
    : null;

const burstLimit = limiter("burst", 5, "10 m");
const dailyLimit = limiter("day", 20, "24 h");

const monthKey = (now: Date) => `feedback:entries:${now.toISOString().slice(0, 7)}`;
const dayCountKey = (now: Date) => `feedback:day:${now.toISOString().slice(0, 10)}`;

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const invalid = (error: string, field?: string) => json(400, { error, ...(field ? { field } : {}) });

const DNS_TIMEOUT_MS = 3000;
const NO_SUCH_DOMAIN = new Set(["ENOTFOUND", "ENODATA", "ENODOMAIN", "NXDOMAIN"]);

/* Whether a domain can receive mail: it publishes a mail server, or (the
   fallback the mail standard allows) an address record. Only a definite "no
   such record" refuses an address; a slow or failing lookup lets it through,
   because a resolver hiccup must never cost someone their note. */
async function domainTakesMail(domain: string): Promise<boolean> {
  const lookup = async () => {
    const answers = await Promise.allSettled([resolveMx(domain), resolve4(domain), resolve6(domain)]);
    const [mx] = answers;
    if (mx.status === "fulfilled") return mx.value.some((record) => record.exchange && record.exchange !== ".");
    if (answers.some((answer) => answer.status === "fulfilled" && answer.value.length > 0)) return true;
    return !answers.every(
      (answer) => answer.status === "rejected" && NO_SUCH_DOMAIN.has((answer.reason as { code?: string })?.code ?? ""),
    );
  };
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), DNS_TIMEOUT_MS));
  return Promise.race([lookup().catch(() => true), timeout]);
}

/** The trimmed string, or "" for anything that is not a string. */
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/* A form on this site posts from this site. A browser always sends Origin
   on a cross-site POST, so a mismatch is another page trying to post here. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json(403, { error: "forbidden" });
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return invalid("Send the form as JSON.");
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return invalid("That message is too long.");
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return invalid("The form could not be read.");
  }

  // The honeypot: answered as a success so a bot learns nothing.
  if (text(body.website)) return json(200, { ok: true });

  if (!isFeedbackKind(body.kind)) return invalid("Choose feedback or a request.");
  const subjects = Array.isArray(body.subjects) ? body.subjects : [];
  if (subjects.length > FEEDBACK_SUBJECTS_MAX || !subjects.every(isFeedbackSubject)) {
    return invalid("Pick components and templates from the list.");
  }
  const message = text(body.message);
  if (!message) return invalid("Write a message.");
  if (message.length > FEEDBACK_MESSAGE_MAX) return invalid("That message is too long.");
  const rating = body.rating ?? null;
  if (rating !== null && !isFeedbackRating(rating)) return invalid("Rate from one to five stars.");
  const name = text(body.name);
  if (name.length > FEEDBACK_NAME_MAX) return invalid("That name is too long.");
  const email = text(body.email);
  if (email && !isPlausibleEmail(email)) return invalid("Check the email address.", "email");
  if (email && !(await domainTakesMail(emailDomain(email)))) {
    return invalid(`${emailDomain(email)} doesn't receive email. Check the address.`, "email");
  }

  if (!redis || !burstLimit || !dailyLimit) {
    console.error("[feedback] Upstash url/token unset: submissions cannot be stored.");
    return json(503, { error: "unavailable" });
  }

  try {
    // The site's guardrails always define it; "unknown" only guards the type.
    const visitor = (await guardrails.visitorKey?.(request)) ?? "unknown";
    const [burst, daily] = await Promise.all([burstLimit.limit(visitor), dailyLimit.limit(visitor)]);
    if (!burst.success || !daily.success) return json(429, { error: "rate-limited" });

    const now = new Date();
    const count = await redis.incr(dayCountKey(now));
    if (count === 1) await redis.expire(dayCountKey(now), 60 * 60 * 48);
    if (count > SITE_DAILY_CAP) return json(429, { error: "rate-limited" });

    const unique = [...new Set(subjects as string[])];
    const entry = {
      at: now.toISOString(),
      // Where it was written: the /feedback page, or a draft the site chat made and the visitor sent.
      source: body.source === "chat" ? "chat" : "page",
      kind: body.kind,
      subjects: unique,
      message,
      ...(rating !== null ? { rating } : {}),
      ...(name ? { name } : {}),
      ...(email ? { email } : {}),
      visitor,
    };
    const length = await redis.rpush(monthKey(now), JSON.stringify(entry));
    if (length === 1) await redis.expire(monthKey(now), ENTRY_TTL_SECONDS);
    // The chat's card sends this receipt with the message its Send makes (lib/feedback-receipt.ts).
    return json(200, { ok: true, receipt: signFeedbackReceipt(body.kind, unique.length) });
  } catch (error) {
    console.error("[feedback] storing a submission failed:", error);
    return json(503, { error: "unavailable" });
  }
}
