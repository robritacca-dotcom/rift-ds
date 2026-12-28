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
const handler = createAppHandler(shopServer);

async function guarded(incoming: Request, kind: "poll" | "write"): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind, demo: "rift" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(await handler(request), setCookie);
}

export const dynamic = "force-dynamic";
/** Reset demo data: the visitor is given a new Shop, from the ledger. The one they had is not read again, and is deleted a day after its last use. */
export async function DELETE(request: Request): Promise<Response> {
  const refused = await checkDemoCall(request, { kind: "write", demo: "rift" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  return keepVisitor(Response.json({ reset: true }), newVisitor());
}

export const GET = (request: Request) => guarded(request, "poll");
export const POST = (request: Request) => guarded(request, "write");
