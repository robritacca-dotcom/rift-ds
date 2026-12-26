import { checkDemoCall } from "@/lib/demos/guardrails";
import { familyCodeFor } from "@/lib/demos/family/bridge";
import { FAMILY_ON } from "@/lib/demos/family/server";
import { keepVisitor, visitorOf, withVisitor } from "@/lib/demos/family/visitor";

/**
 * The code an agent joins this visitor's household by, through the site's shared demo tools (lib/demos/family/bridge.ts):
 * the one the household has, or a new one. Calls no model. Behind the demos' guardrails.
 */
export const dynamic = "force-dynamic";

export async function GET(incoming: Request): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind: "poll", demo: "family" });
  if (refused || !FAMILY_ON) return Response.json({ error: refused?.notice ?? "The Family demo is switched off right now." }, { status: refused?.status ?? 503 });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(Response.json({ code: await familyCodeFor(visitorOf(request)!) }), setCookie);
}
