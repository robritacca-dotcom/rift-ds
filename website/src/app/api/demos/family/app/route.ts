import { createAppHandler } from "rift-ds/app/server";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { familyServer } from "@/lib/demos/family/server";
import { keepVisitor, withVisitor } from "@/lib/demos/family/visitor";

/**
 * What the family demo's pages and chat cards talk to: its records, its changes, permissions and the activity log.
 * Calls no model. Each visitor has a household of their own, named by a cookie this route gives them on their first
 * call (lib/demos/family/visitor.ts) and kept for a day after its last use (lib/demos/family/store.ts). It sits
 * behind the demos' guardrails (lib/demos/guardrails.ts): their switch, their pause, and a visitor's limits.
 */
const handler = createAppHandler(familyServer);

async function guarded(incoming: Request, kind: "poll" | "write"): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind, demo: "family" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(await handler(request), setCookie);
}

export const dynamic = "force-dynamic";
export const GET = (request: Request) => guarded(request, "poll");
export const POST = (request: Request) => guarded(request, "write");
