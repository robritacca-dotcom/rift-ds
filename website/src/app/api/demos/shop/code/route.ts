import { checkDemoCall } from "@/lib/demos/guardrails";
import { shopCodeFor, shopVisitorOf } from "@/lib/demos/shop/bridge";
import { keepVisitor, visitorOf, visitorCookie, withVisitor } from "@/lib/demos/shop/visitor";

/**
 * The code an agent joins this visitor's Shop by, through the site's shared
 * demo tools (lib/demos/shop/bridge.ts). GET answers with the one the Shop
 * has, or a new one; asking is the visitor connecting, so it names them (a
 * cookie) where nothing had. POST with a code somebody was handed makes this
 * browser that Shop's: the code is the only key to it, as the page says where
 * it shows one. Calls no model. Behind the demos' guardrails.
 */
export const dynamic = "force-dynamic";

export async function GET(incoming: Request): Promise<Response> {
  const refused = await checkDemoCall(incoming, { kind: "poll", demo: "rift" });
  if (refused) return Response.json({ error: refused.notice }, { status: refused.status });
  const { request, setCookie } = withVisitor(incoming);
  return keepVisitor(Response.json({ code: await shopCodeFor(visitorOf(request)!) }), setCookie);
}

export async function POST(request: Request): Promise<Response> {
  const refused = await checkDemoCall(request, { kind: "write", demo: "rift" });
  if (refused) return Response.json({ error: refused.notice }, { status: refused.status });
  const { code } = (await request.json().catch(() => ({}))) as { code?: unknown };
  const visitor = typeof code === "string" ? await shopVisitorOf(code) : null;
  if (!visitor) return Response.json({ error: "That code does not open a Shop: it may have expired, or the demo was reset." }, { status: 404 });
  return keepVisitor(Response.json({ joined: true }), visitorCookie(visitor));
}
