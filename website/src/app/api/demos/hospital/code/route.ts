import { checkDemoCall } from "@/lib/demos/guardrails";
import { hospitalCodeFor } from "@/lib/demos/hospital/bridge";
import { HOSPITAL_ON } from "@/lib/demos/hospital/server";
import { keepVisitor, visitorOf, withVisitor } from "@/lib/demos/hospital/visitor";

/**
 * The code an agent joins this visitor's department by, through the site's shared demo tools (lib/demos/hospital/bridge.ts):
 * the one the department has, or a new one. Calls no model. Behind the demos' guardrails.
 */
export const dynamic = "force-dynamic";

export async function GET(incoming: Request): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind: "poll", demo: "hospital" });
  if (refused || !HOSPITAL_ON) return Response.json({ error: refused?.notice ?? "The Hospital demo is switched off right now." }, { status: refused?.status ?? 503 });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(Response.json({ code: await hospitalCodeFor(visitorOf(request)!) }), setCookie);
}
