import { createAppMcpHandler } from "rift-ds/app/server";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { hospitalServer } from "@/lib/demos/hospital/server";

/**
 * The hospital demo for outside agents, over MCP. Each needs a key, made on the demo's Permissions page, which acts in
 * the department of the visitor who made it. Calls no model. Behind the demos' guardrails, by the caller's address.
 */
const handler = createAppMcpHandler(hospitalServer);

async function guarded(request: Request): Promise<Response> {
  const refused = await checkDemoCall(request, { kind: "agent", demo: "hospital" });
  return refused ? Response.json({ error: refused.notice }, { status: refused.status }) : handler(request);
}

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const GET = guarded;
export const POST = guarded;
