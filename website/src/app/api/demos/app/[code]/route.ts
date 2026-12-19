/**
 * /api/demos/app/CODE: the app framework's route (createAppHandler, rift-ds/app)
 * over one demo store: what the demo's Permissions and Activity pages read, and
 * where a permission is set and an agent disconnected or reconnected. The store's
 * code stands in for the sign-in a real app has (lib/demos/agents.ts).
 *
 * A demo makes its own changes through /api/demos/store, so the only calls taken
 * here are the ones about agents, permissions and undo. Behind the demo
 * guardrails, like every call on a store. It calls no model.
 */

import { createAppHandler } from "rift-ds/app/server";
import { demoByPrefix } from "@/data/demos";
import { demoServerFor, personOf } from "@/lib/demos/agents";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { DemoStoreError, codePrefix, normaliseCode, readVersion } from "@/lib/demos/store";

export const runtime = "nodejs";

const OPS = new Set(["permission", "connect", "disconnect", "remove", "undo"]);
const refuse = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

async function handle(request: Request, { params }: { params: Promise<{ code: string }> }): Promise<Response> {
  try {
    const code = normaliseCode((await params).code);
    if (!code || !demoByPrefix(codePrefix(code))) return refuse(404, "That is not a demo store code.");
    const gate = await checkDemoCall(request, { kind: request.method === "GET" ? "poll" : "write", code });
    if (gate) return refuse(gate.status, gate.notice);
    if ((await readVersion(code)) === null) return refuse(404, `No demo store ${code} is open. It may have expired after a day without changes.`);
    if (request.method !== "GET") {
      const { op } = (await request.clone().json().catch(() => ({}))) as { op?: unknown };
      if (!OPS.has(String(op))) return refuse(400, "A demo makes its changes on its own page.");
    }
    return await createAppHandler({ ...demoServerFor(code), whoIs: async () => personOf(code) })(request);
  } catch (error) {
    if (error instanceof DemoStoreError) return refuse(error.status, error.message);
    console.error("[demos] app call failed:", error);
    return refuse(500, "Something went wrong with the demo store. The page still works on its own.");
  }
}

export const GET = handle;
export const POST = handle;
