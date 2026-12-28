import { createAppHandler } from "rift-ds/app/server";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { hospitalServer } from "@/lib/demos/hospital/server";
import { keepVisitor, newVisitor, withVisitor } from "@/lib/demos/hospital/visitor";

/**
 * What the hospital demo's pages and chat cards talk to: its records, its changes, permissions and the activity log.
 * Calls no model. Each visitor has a department of their own, named by a cookie this route gives them on their first
 * call (lib/demos/hospital/visitor.ts) and kept for a day after its last use (lib/demos/hospital/store.ts). It sits
 * behind the demos' guardrails (lib/demos/guardrails.ts): their switch, their pause, and a visitor's limits.
 */
const handler = createAppHandler(hospitalServer);

async function guarded(incoming: Request, kind: "poll" | "write"): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind, demo: "hospital" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(await handler(request), setCookie);
}

export const dynamic = "force-dynamic";
/** Reset demo: the visitor is given a new department, from the seed. The one they had is not read again, and is deleted a day after its last use. */
export async function DELETE(request: Request): Promise<Response> {
  const refused = await checkDemoCall(request, { kind: "write", demo: "hospital" });
  if (refused) return Response.json({ error: refused.notice, code: "unavailable" }, { status: refused.status });
  return keepVisitor(Response.json({ reset: true }), newVisitor());
}

export const GET = (request: Request) => guarded(request, "poll");
export const POST = (request: Request) => guarded(request, "write");
