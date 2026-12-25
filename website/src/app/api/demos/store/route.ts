/**
 * /api/demos/store: the demo page's half of a demo store (lib/demos/store.ts).
 *
 * GET ?code=…&since=N answers the poll: the version alone while it is still N,
 * and the change log, the page's last report and any view an agent asked for once
 * it has moved. POST does one thing per call, named by `op`:
 * - `open`: a new store for the demo, seeded with the changes the page already made
 * - `change` / `undo`: a change made, or undone, on the page, planned again by the demo the code names (lib/demos/apps.ts)
 * - `page`: what the page shows now (path, ticked orders, filters)
 * - `shown`: the page applied an agent's view request
 * - `reply`: the page's assistant answered a message an agent sent it, kept on that message for the agent to read
 * - `answer`: the person's answer to something an agent asked to do or read (lib/demos/approvals.ts)
 * - `invite`: the person pressed Connect an agent, so one they removed may join again
 * - `reset`: start the store over
 *
 * Calls no model and stores no visitor's words: ids, action names and picked or checked values, and the assistant's reply to an agent's message. The
 * guardrails (lib/demos/guardrails.ts) run before every call, and a paused or
 * switched-off demo answers 503 with a notice, so the page carries on by itself.
 */

import { DEMOS, demoById, demoByPrefix } from "@/data/demos";
import { checkDemoCall } from "@/lib/demos/guardrails";
import { pageReply, pageReport, pageShown, resetStore } from "@/lib/demos/rift";
import { demoApp } from "@/lib/demos/apps";
import { carryPermissions, resetPermissions, welcomeAgents } from "@/lib/demos/agents";
import { answerAsk } from "@/lib/demos/approvals";
import { DemoStoreError, PLAN_TTL_MS, codePrefix, createStore, keepAsks, normaliseCode, readStore, readVersion, type DemoStoreRecord } from "@/lib/demos/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_CHARS = 400_000;

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const failure = (error: unknown) => {
  if (error instanceof DemoStoreError) return json(error.status, { error: error.message });
  console.error("[demos] store call failed:", error);
  return json(500, { error: "Something went wrong with the demo store. The page still works on its own." });
};

/** A code from the request, for a demo that exists. */
function codeOf(value: unknown) {
  const code = normaliseCode(value);
  if (!code || !demoByPrefix(codePrefix(code))) throw new DemoStoreError("That is not a demo store code.", 404);
  return code;
}

/** The working parts of the demo a code names (lib/demos/apps.ts): its log, and how its page's changes are planned. */
function appOf(code: string) {
  const app = demoApp(demoByPrefix(codePrefix(code))!.id);
  if (!app) throw new DemoStoreError("That demo has nothing to run.", 404);
  return app;
}

/** What a held plan would do with one of its actions: a sequence's own step, not the whole of it. */
function actOf(plan: Pick<DemoStoreRecord["plans"][string], "action" | "ids" | "params" | "steps">, action: string) {
  const step = plan.steps?.find((one) => one.action === action) ?? plan;
  return { ids: step.ids, params: step.params ?? {} };
}

/**
 * What the page is sent of its store: the changes, the log, what it last
 * reported, a view an agent asked for, and how many of an agent's previews are
 * waiting to be applied and the name of the agent behind the newest, and how
 * long ago an agent last called and whether that call failed, so the MCP button
 * can show who is waiting on the person, working or stuck. Never what the
 * previews say or what the agent asked. The age, not the time, so the page's
 * clock never has to agree with the server's.
 */
function pageSnapshot(record: DemoStoreRecord) {
  const log = appOf(record.code).store.log(record);
  const live = Object.values(record.plans ?? {}).filter((plan) => Date.now() - plan.at <= PLAN_TTL_MS).sort((a, b) => b.at - a.at);
  /* What an agent is waiting for the person to allow, as ids and closed values: the page words the change from its own records. */
  const asks = Object.values(keepAsks(record)).filter((ask) => ask.ended || !ask.answer).map(({ id, at, kind, action, actions, feature, client, plan, ended, held }) => {
    const what = held ?? (plan ? record.plans[plan] : undefined);
    return { id, at, kind, client: client ?? null, ...(ended ? { ended } : {}), ...(feature ? { feature } : {}), ...(action && what ? { action, ...actOf(what, action), actions: actions ?? [action], ...(what.steps ? { steps: what.steps } : {}) } : {}) };
  });
  return { asks, version: record.version, events: record.events, log, page: record.page, show: record.show, waiting: live.length, waitingClient: live.find((plan) => plan.client)?.client ?? null, agent: record.agent ? { client: record.agent.client ?? null, ago: Date.now() - record.agent.at, failed: Boolean(record.agent.failed) } : null };
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const code = codeOf(url.searchParams.get("code"));
    const gate = await checkDemoCall(request, { kind: "poll", code });
    if (gate) return json(gate.status, { error: gate.notice, paused: gate.paused });
    const since = Number(url.searchParams.get("since") ?? -1);
    const version = await readVersion(code);
    if (version === null) return json(404, { error: `No demo store ${code} is open. It may have expired after a day without changes.` });
    if (version === since) return json(200, { version });
    return json(200, pageSnapshot(await readStore(code)));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return json(413, { error: "That request is too large." });
    const body = JSON.parse(text) as Record<string, unknown>;
    const op = body.op;

    if (op === "open") {
      const demo = demoById(String(body.demo));
      if (!demo || !DEMOS.includes(demo)) return json(404, { error: "No such demo." });
      const gate = await checkDemoCall(request, { kind: "open" });
      if (gate) return json(gate.status, { error: gate.notice, paused: gate.paused });
      const app = demoApp(demo.id);
      if (!app) return json(404, { error: "No such demo." });
      const record = await createStore(demo.id, demo.codePrefix, app.store.sanitiseEvents(body.events));
      /* What the person had let Rift AI do before the store opened goes with it. */
      await carryPermissions(record.code, body.permissions);
      return json(200, { code: record.code, version: record.version });
    }

    const code = codeOf(body.code);
    const gate = await checkDemoCall(request, { kind: op === "page" || op === "shown" || op === "reply" ? "report" : "write", code });
    if (gate) return json(gate.status, { error: gate.notice, paused: gate.paused });

    if (op === "change") await appOf(code).store.pageChange(code, { id: body.id, action: body.action, ids: body.ids, params: body.params, source: body.source, once: body.once, group: body.group });
    else if (op === "undo") await appOf(code).store.pageUndo(code, { id: body.id, source: body.source });
    else if (op === "page") await pageReport(code, (body.page ?? {}) as Record<string, unknown>);
    else if (op === "shown") await pageShown(code, body.id);
    else if (op === "reply") await pageReply(code, body.id, body.text);
    else if (op === "answer") await answerAsk(code, body.id, body.answer);
    else if (op === "invite") await welcomeAgents(code);
    else if (op === "reset") {
      await resetStore(code);
      await resetPermissions(code);
    } else return json(400, { error: "Unknown operation." });

    return json(200, pageSnapshot(await readStore(code)));
  } catch (error) {
    if (error instanceof SyntaxError) return json(400, { error: "That request is not JSON." });
    return failure(error);
  }
}
