/**
 * The proof that a feedback note was stored, for the chat to read.
 *
 * The site chat drafts a note on a card, and only the card's Send button
 * stores it, through /api/feedback, the route the /feedback page posts to.
 * Send then says so as the reader's own message, which they could also type,
 * so the words can never be what tells the chat the note went. Instead the
 * feedback route answers a stored note with a receipt signed with the
 * server's secret, the page sends that receipt with the one chat request its
 * Send makes, and the chat route checks it before telling the model the
 * note is stored. A typed "send it" carries no receipt, and a receipt cannot
 * be forged or reused after `RECEIPT_TTL_MS`.
 *
 * Server-only: it signs with node:crypto and the visitor salt.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import { isFeedbackKind, type FeedbackKind } from "@/lib/site-feedback";

/** How long a receipt stays good: long enough for the send that follows a slow reply. */
const RECEIPT_TTL_MS = 10 * 60 * 1000;

/** What a checked receipt says was stored. */
export interface FeedbackReceipt {
  kind: FeedbackKind;
  subjects: number;
}

const secret = () => `feedback-receipt:${process.env.CHAT_VISITOR_SALT ?? ""}`;
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

/** A receipt for a note just stored: `v1.<time>.<kind>.<subjects>.<signature>`. */
export function signFeedbackReceipt(kind: FeedbackKind, subjects: number, now = Date.now()): string {
  const body = `v1.${now}.${kind}.${subjects}`;
  return `${body}.${sign(body)}`;
}

/** The receipt's claim when it is genuine and fresh, or null. */
export function verifyFeedbackReceipt(value: unknown, now = Date.now()): FeedbackReceipt | null {
  if (typeof value !== "string" || value.length > 200) return null;
  const parts = value.split(".");
  if (parts.length !== 5 || parts[0] !== "v1") return null;
  const [, time, kind, subjects, signature] = parts;
  const expected = Buffer.from(sign(parts.slice(0, 4).join(".")));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const at = Number(time);
  if (!Number.isFinite(at) || now - at > RECEIPT_TTL_MS || at - now > 60_000) return null;
  const count = Number(subjects);
  if (!isFeedbackKind(kind) || !Number.isInteger(count) || count < 0) return null;
  return { kind, subjects: count };
}
