import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { FAMILY_TABLES } from "./demos/family/tables";
import { MODEL_TABLE_IDS } from "./model-tables";
import { SET_TABLE_SCHEMA } from "./demos/table-capabilities";

const FAMILY_TABLE_IDS = Object.keys(FAMILY_TABLES);

/*
 * What the model API refuses, checked without calling it. A strict tool is
 * compiled into a grammar, and a request whose strict tools ask too much of it
 * is turned away whole: on 2026-12-15 two new tools took Rift AI down for every
 * message, behind a green build. So each route is run here with the network
 * replaced, and the request it was about to send is held to the limits.
 *
 * The first three are the API's own, for Claude 5.5 and earlier, which is every
 * model the site serves (platform.claude.com, "Structured outputs on Claude 5.5
 * and earlier"). It also caps the compiled size, with no number published, so
 * that one was measured with real calls on 2026-12-25. What fills it is mostly
 * how many parameters the strict tools have between them, nested ones counted;
 * a long list of choices adds little. No set of 35 or fewer was refused. One of
 * 36 was, though plainer sets passed at up to 40, so 32 keeps clear of the edge
 * and may turn away a set the API would take. It is a measure, not a promise:
 * scripts/smoke-assistants.mjs, which makes real calls, still runs before a ship.
 */
const LIMITS = { strictTools: 20, optional: 24, unions: 16, parameters: 32 };

/** Keywords a strict schema may not use (the same page's schema rules). */
const REFUSED = ["oneOf", "not", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "maxItems", "uniqueItems", "minProperties", "maxProperties", "patternProperties", "nullable"];

type Schema = { [key: string]: unknown };
type Tool = { name: string; strict?: boolean; input_schema: Schema };
type Sent = { model: string; tools?: Tool[]; output_config?: { format?: { schema: Schema } } };

/** Every strict schema a request carries: its strict tools', and the shape its answer is held to. */
const strictSchemas = ({ tools = [], output_config }: Sent) => [
  ...tools.filter((tool) => tool.strict).map((tool) => ({ name: tool.name, schema: tool.input_schema })),
  ...(output_config?.format ? [{ name: "the answer", schema: output_config.format.schema }] : []),
];

/** What a request asks of the grammar, and what in it the API would refuse outright. */
function measure(sent: Sent) {
  const count = { strictTools: (sent.tools ?? []).filter((tool) => tool.strict).length, optional: 0, unions: 0, parameters: 0 };
  const refused: string[] = [];
  const walk = (node: unknown, at: string) => {
    if (Array.isArray(node)) return node.forEach((entry) => walk(entry, at));
    if (!node || typeof node !== "object") return;
    const schema = node as Schema;
    for (const key of REFUSED) if (key in schema) refused.push(`${at} uses ${key}`);
    if (typeof schema.minItems === "number" && schema.minItems > 1) refused.push(`${at} uses minItems over 1`);
    if (schema.anyOf && (schema.type || schema.properties)) refused.push(`${at} puts anyOf beside type or properties`);
    if (schema.type === "object" && schema.additionalProperties !== false) refused.push(`${at} needs additionalProperties: false`);
    /* The names under `properties` are the tool's own, never keywords. */
    const { properties, ...rest } = schema;
    for (const [name, value] of Object.entries((properties ?? {}) as Record<string, Schema>)) {
      count.parameters += 1;
      if (!((schema.required ?? []) as string[]).includes(name)) count.optional += 1;
      if (value.anyOf || Array.isArray(value.type)) count.unions += 1;
      walk(value, `${at}.${name}`);
    }
    for (const value of Object.values(rest)) walk(value, at);
  };
  for (const { name, schema } of strictSchemas(sent)) walk(schema, name);
  return { count, refused };
}

/** What is over, in words; empty when the API would take the request. */
const problems = (sent: Sent) => {
  const { count, refused } = measure(sent);
  return [...(Object.keys(LIMITS) as (keyof typeof LIMITS)[]).filter((key) => count[key] > LIMITS[key]).map((key) => `${count[key]} ${key} of ${LIMITS[key]}`), ...refused];
};

const messages = [{ role: "user", content: "Hi" }];
type Route = { POST: (request: Request) => Promise<Response> };
/* Every request the site makes of a model with tools or a held answer, by the route that makes it. */
const REQUESTS: { name: string; route: string; load: () => Promise<Route>; body: unknown }[] = [
  { name: "Rift AI", route: "merchant-chat", load: () => import("@/app/api/merchant-chat/route"), body: { messages, path: JSON.stringify({ demo: "rift" }) } },
  { name: "the site chat", route: "chat", load: () => import("@/app/api/chat/route"), body: { messages, path: "/" } },
  { name: "the family demo", route: "demos/family/chat", load: () => import("@/app/api/demos/family/chat/route"), body: { messages } },
  { name: "the hospital demo", route: "demos/hospital/chat", load: () => import("@/app/api/demos/hospital/chat/route"), body: { messages } },
  { name: "the raceway lab", route: "raceway-chat", load: () => import("@/app/api/raceway-chat/route"), body: { messages } },
  ...MODEL_TABLE_IDS.flatMap((table) =>
    [true, false].map((storefronts) => ({
      name: `Describe over the ${table} table${storefronts ? ", with storefronts" : ""}`,
      route: "table-command",
      load: () => import("@/app/api/table-command/route"),
      body: { text: "sort by the largest", view: { version: 1 }, table, storefronts },
    })),
  ),
  ...FAMILY_TABLE_IDS.map((table) => ({
    name: `Describe over the family demo's ${table} table`,
    route: "demos/family/table-command",
    load: () => import("@/app/api/demos/family/table-command/route"),
    body: { text: "sort by the largest", view: { version: 1 }, table },
  })),
];
/* Routes with no strict schema to send: two ask for one plain answer, and feedback calls no model. */
const PLAIN = ["chat/feedback", "chat/followups", "merchant-chat/starters"];

const sent = new Map<string, Sent>();
beforeAll(async () => {
  vi.stubEnv("CHAT_ENABLED", "true");
  vi.stubEnv("ANTHROPIC_API_KEY", "not-a-key");
  let latest: Sent | null = null;
  /* Before any route is loaded, since the SDK keeps the fetch it finds. Nothing leaves this process. */
  vi.stubGlobal("fetch", async (url: unknown, init?: { body?: string }) => {
    if (String(url).startsWith("https://api.anthropic.com/")) latest = JSON.parse(init!.body!) as Sent;
    return new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "Not sent" } }), { status: 400, headers: { "content-type": "application/json" } });
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const { name, load, body } of REQUESTS) {
    latest = null;
    const { POST } = await load();
    await (await POST(new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }))).text();
    if (latest) sent.set(name, latest);
  }
  /* Seconds alone; the whole suite beside it can hold up loading the routes for over a minute. */
}, 240_000);
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("a request the model API would take", () => {
  it.each(REQUESTS.map(({ name }) => name))("%s", (name) => {
    expect(sent.get(name), `${name} sent the model nothing`).toBeDefined();
    expect(problems(sent.get(name)!)).toEqual([]);
  });

  it("is on a model these limits are for", () => {
    /* A later model has other limits: read them, and give it its own here. */
    for (const { model } of sent.values()) expect(model).toMatch(/^claude-(haiku|sonnet|opus|fable)-(4-\d|5(-[0-5])?)(-\d{8})?$/);
  });

  it("is checked for every route built on the chat or the SDK", () => {
    const api = join(dirname(fileURLToPath(import.meta.url)), "../app/api");
    const callers = (readdirSync(api, { recursive: true }) as string[])
      .filter((file) => file.endsWith("route.ts") && /from ["'](rift-ds\/chat\/server|@anthropic-ai\/sdk|@\/lib\/table-command)["']/.test(readFileSync(join(api, file), "utf8")))
      /* Forward slashes, whatever the machine writes. */
      .map((file) => file.replaceAll("\\", "/").replace(/\/route\.ts$/, ""));
    expect(callers.sort()).toEqual([...new Set([...REQUESTS.map(({ route }) => route), ...PLAIN])].sort());
  });
});

/* The breaks that happened, made again: each was refused by the API when it was sent. */
describe("a request it would refuse", () => {
  const riftAI = (change: (tools: Tool[]) => Tool[]) => {
    const request = structuredClone(sent.get("Rift AI")!);
    return problems({ ...request, tools: change(request.tools!) });
  };
  const strict = (name: string) => (tools: Tool[]) => {
    expect(tools.map((tool) => tool.name)).toContain(name);
    return tools.map((tool) => (tool.name === name ? { ...tool, strict: true } : tool));
  };

  /* Rift AI sends no strict tool of its own now (its tools are the engine's and six of the Shop's, each checked where it runs), so the breaks are made from the table's own strict schema, which Describe still sends. */
  const tableTool = (name: string): Tool => ({ name, strict: true, input_schema: SET_TABLE_SCHEMA as unknown as Schema });

  it("is caught when each table brings a strict tool of its own", () => {
    const found = riftAI((tools) => [...tools, ...["orders", "customers", "products"].map((id) => tableTool(`set_${id}_table`))]);
    expect(found.join()).toMatch(/unions of 16/);
  });

  it("is caught when a tool too many is strict for the compiled size, under every published limit", () => {
    /* Plain required fields alone: no optional one, no union, nothing the API names, and still too much to compile. */
    const fields = Array.from({ length: LIMITS.parameters + 1 }, (_, at) => `field_${at}`);
    const wide: Tool = { name: "wide", strict: true, input_schema: { type: "object", additionalProperties: false, required: fields, properties: Object.fromEntries(fields.map((name) => [name, { type: "string" }])) } };
    expect(riftAI((tools) => [...tools, wide])).toEqual([expect.stringMatching(/parameters of 32/)]);
  });

  it("is caught when a strict schema uses what the API does not take", () => {
    expect(riftAI(strict("build_report")).join()).toMatch(/uses maxItems/);
    expect(riftAI(strict("propose_change")).join()).toMatch(/needs additionalProperties: false/);
  });
});
