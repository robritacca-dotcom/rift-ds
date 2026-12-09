/**
 * The scheduling lab's calendar feed fetch: POST `{ url }`, answered with
 * `{ text }` (the feed's iCalendar text) or `{ error }`.
 *
 * Why a route at all: Google, Outlook and iCloud serve their feeds without
 * CORS headers, so a page cannot read one itself. The browser hands the
 * address here and parses what comes back (engine/ical.ts); nothing is
 * parsed, stored or logged on the server.
 *
 * Development only. A route that fetches whatever address a visitor sends
 * is an open proxy on a public site, and it would carry a reader's private
 * feed address (a secret iCal link is a password to the calendar) through
 * the server, which /privacy would have to disclose. In production it
 * answers 404 until that is decided. The address travels in the body, not
 * the query string, so it never lands in an access log.
 *
 * Even in development it fetches only https on a named host, re-checks
 * every redirect, gives up after ten seconds, and reads at most 5 MB.
 */

import { NextResponse } from "next/server";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;

/** https on a named public host: no IP literals, no localhost, no single-label names. */
function allowed(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (/^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return false;
  return host.includes(".");
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new NextResponse(null, { status: 404 });

  let address: unknown;
  try {
    address = ((await request.json()) as { url?: unknown }).url;
  } catch {
    return fail("Send the calendar link as JSON.");
  }
  if (typeof address !== "string") return fail("Send the calendar link as JSON.");
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return fail("That isn't a link.");
  }

  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response | null = null;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!allowed(url)) return fail("Only https links to a calendar service can be loaded.");
    try {
      response = await fetch(url, {
        redirect: "manual",
        signal,
        headers: { accept: "text/calendar, text/plain;q=0.9, */*;q=0.1" },
        cache: "no-store",
      });
    } catch {
      return fail("The calendar service didn't answer.", 502);
    }
    const next = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (!next) break;
    url = new URL(next, url);
    response = null;
  }
  if (!response) return fail("The link redirected too many times.", 502);
  if (response.status === 404 || response.status === 403 || response.status === 401) {
    return fail("The calendar isn't shared at that link. For a private calendar, paste its secret iCal address.", 404);
  }
  if (!response.ok || !response.body) return fail(`The calendar service answered ${response.status}.`, 502);

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return fail("That calendar is larger than 5 MB.", 413);
    }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks));
  if (!text.includes("BEGIN:VCALENDAR")) {
    return fail(
      "That link didn't return a calendar. A Google calendar that isn't public answers with a sign-in page: paste its secret iCal address instead.",
      422,
    );
  }
  return NextResponse.json({ text }, { headers: { "cache-control": "no-store" } });
}
