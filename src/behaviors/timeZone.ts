/**
 * The person's time zone, from their browser to the app's server, so "today" is
 * their own date there. A page of an app (`rift-ds/app/client`) sends it with
 * each request to its own site, and once a page has an app its chat does too; a
 * chat with no app sends nothing. It is read as a request is made, never in a
 * render, so a prerendered page has no clock in it.
 */

export const TIME_ZONE_HEADER = 'x-time-zone';

let wanted = false;
/** Says this page has an app whose server reads the zone, so the chat's requests carry it too. */
export const wantTimeZone = () => {
  wanted = true;
};

/** A zone's name when it is one, or undefined: what a request says is checked before it is used or kept. */
export function knownTimeZone(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value || value.length > 64) return undefined;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** The zone this browser is in. */
export const browserTimeZone = () => knownTimeZone(new Intl.DateTimeFormat('en-US').resolvedOptions().timeZone);

/** The header for a request to `endpoint`. None to another site, which would have to allow it by name first. */
export function timeZoneHeader(endpoint: string): Record<string, string> {
  if (!wanted || typeof window === 'undefined') return {};
  try {
    if (new URL(endpoint, window.location.href).origin !== window.location.origin) return {};
  } catch {
    return {};
  }
  const zone = browserTimeZone();
  return zone ? { [TIME_ZONE_HEADER]: zone } : {};
}

/** The date in a zone at a moment, as YYYY-MM-DD. */
export const dayIn = (timeZone: string, at: number) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
