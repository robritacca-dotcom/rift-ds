import { createAppHandler } from "rift-ds/app/server";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { shopServer } from "@/lib/demos/shop/server";
import { keepVisitor, newVisitor, withVisitor } from "@/lib/demos/shop/visitor";

/**
 * The Shop on the framework, as its pages will talk to it: its records as what
 * a visitor changed (`?changed`, laid by the page over the ledger it already
 * holds), its changes, permissions and the activity log. Calls no model. Each
 * visitor has a Shop of their own, named by a cookie this route gives them on
 * their first call (lib/demos/shop/visitor.ts); nothing is kept for one who
 * only looks, and what one changes is kept for a day after their last change
 * (lib/demos/shop/server.ts). It sits behind the demos' guardrails
 * (lib/demos/guardrails.ts): their switch, their pause, and a visitor's limits.
 *
 * No page calls it yet: the Shop's pages move onto it next (plans/master-plan.md).
 */
/* A change to every ticked row of a long table names thousands of orders, so its body runs past the handler's usual size. */
const handler = createAppHandler(shopServer, { maxBodyChars: 120_000 });

async function guarded(incoming: Request, kind: "poll" | "write"): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind, demo: "rift" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  const { request, setCookie } = withVisitor(incoming);
  /* One who only looks is given no cookie: a read with none is answered as a Shop nobody has changed, and the visitor is named at their first change. */
  return keepVisitor(await handler(request), kind === "write" ? setCookie : null);
}

export const dynamic = "force-dynamic";
/** Reset demo data: the visitor is given a new Shop, from the ledger. The one they had is not read again, and is deleted a day after its last use. */
export async function DELETE(request: Request): Promise<Response> {
  const refused = await checkDemoCall(request, { kind: "write", demo: "rift" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  return keepVisitor(Response.json({ reset: true }), newVisitor());
}

export const GET = (request: Request) => guarded(request, "poll");
/* Reading a change back (what a line of the log was made with) writes nothing, so it counts as a read. */
const READS = new Set(["look", "form"]);
export async function POST(request: Request): Promise<Response> {
  const op = await request.clone().json().then((body: { op?: unknown }) => body?.op, () => null);
  return guarded(request, typeof op === "string" && READS.has(op) ? "poll" : "write");
}
