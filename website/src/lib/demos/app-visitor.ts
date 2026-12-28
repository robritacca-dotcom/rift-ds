/**
 * Whose records a request is for, in a demo built on rift-ds/app. Every
 * visitor has records of their own: a random id in a cookie, which names
 * nothing about the person and is the key their changes are kept under for a
 * day after their last use. An agent over MCP carries no cookie; its key was
 * made by a visitor, and the app keeps whose. One demo, one cookie: each
 * demo's visitor module is `demoVisitors` with its cookie's name.
 */

const VALID = /^[a-f0-9]{24}$/;
const MONTH = 60 * 60 * 24 * 30;
const newId = () => [...globalThis.crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

/** The visitors of one demo, named by its cookie. */
export function demoVisitors(COOKIE: string) {
  const cookieFor = (id: string) => `${COOKIE}=${id}; Path=/; Max-Age=${MONTH}; SameSite=Lax; HttpOnly${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

  /** The visitor a request's cookie names, or null. */
  function visitorOf(request: Request): string | null {
    const found = (request.headers.get("cookie") ?? "").split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    return found && VALID.test(found) ? found : null;
  }

  /** The header that gives a browser new records in place of the ones it had: what Reset demo does. */
  const newVisitor = () => cookieFor(newId());

  /** The request with a visitor of its own when it has none, and the header that tells the browser to keep it. */
  function withVisitor(request: Request): { request: Request; setCookie: string | null } {
    if (visitorOf(request)) return { request, setCookie: null };
    const id = newId();
    const headers = new Headers(request.headers);
    headers.set("cookie", [request.headers.get("cookie"), `${COOKIE}=${id}`].filter(Boolean).join("; "));
    /* Built from its parts, never from the request itself: the framework's own request cannot be copied whole. The body goes with it as a stream, read once by the handler the new request is for. */
    const carries = request.method !== "GET" && request.method !== "HEAD" && request.body !== null;
    const next = new Request(request.url, { method: request.method, headers, ...(carries ? { body: request.body, duplex: "half" } : {}) } as RequestInit);
    return { request: next, setCookie: cookieFor(id) };
  }

  /** A response with the visitor's cookie on it. */
  function keepVisitor(response: Response, setCookie: string | null): Response {
    if (!setCookie) return response;
    const headers = new Headers(response.headers);
    headers.append("set-cookie", setCookie);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  /** A request that only says whose records it is for, for a route that has already read the body: the same visitor, or a new one that has changed nothing. */
  function whoseRequest(request: Request): Request {
    const headers = new Headers({ cookie: request.headers.get("cookie") ?? "" });
    return withVisitor(new Request(request.url, { headers })).request;
  }

  /** The header that makes a browser a visitor that already exists: one handed the code to their records. */
  const visitorCookie = (id: string) => cookieFor(id);

  /** A visitor nobody is yet: one an agent opens records for, before any browser has them. */
  const freshVisitor = () => newId();

  return { visitorOf, newVisitor, freshVisitor, visitorCookie, withVisitor, keepVisitor, whoseRequest };
}
