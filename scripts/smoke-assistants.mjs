/**
 * smoke-assistants.mjs
 *
 * Sends one real message to each of the site's assistants and fails unless
 * each one answers in words. A green build, green tests and a rendering page
 * all held on 2026-12-15 while Rift AI (the demo's assistant) failed every
 * message: two new strict tools took its schemas past a limit the model API
 * enforces only when a request reaches it, so no local check without a real
 * call could see it. Only a real call to each route proves the assistant is
 * up.
 *
 *   node scripts/smoke-assistants.mjs                 (http://localhost:3000)
 *   node scripts/smoke-assistants.mjs <origin>        (a dev server, a preview, or SITE_URL)
 *
 * The `send` skill runs it against the live site after every deploy, beside
 * the hydration smoke, and before the push against a local dev server when the
 * change can reach an assistant. It makes one model call per probe (a few cents) and
 * stores nothing. Never in CI or `verify`: it spends real money and needs the
 * API key the routes hold.
 *
 * Each probe asks one plain question and reads the stream: an error or notice
 * event, a non-200 status, or a reply with no words fails it, with the reason.
 */

const origin = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

/* The Orders table's opening setup, as the page sends it; the assistant and page vary per probe. */
const ORDERS_VIEW = {
  version: 1,
  sorts: [{ key: "placedOn", direction: "desc" }],
  filters: [{ column: "placedOn", operator: "after", value: "2026-09-30" }],
  search: "",
  hiddenColumns: [],
  columnOrder: ["orderId"],
  grouping: [],
  size: "default",
};

const PROBES = [
  {
    name: "Site chat (/api/chat)",
    path: "/api/chat",
    body: { messages: [{ role: "user", content: "What is Rift?" }] },
  },
  {
    name: "Larkspur AI, the merchant template (/api/merchant-chat)",
    path: "/api/merchant-chat",
    body: {
      messages: [{ role: "user", content: "How many orders does the table show?" }],
      path: JSON.stringify({ ...ORDERS_VIEW, assistant: "Larkspur AI", focus: null }),
    },
  },
  {
    name: "Rift AI, the demo (/api/merchant-chat)",
    path: "/api/merchant-chat",
    body: {
      messages: [{ role: "user", content: "What does Reset demo do?" }],
      path: JSON.stringify({ ...ORDERS_VIEW, assistant: "Rift AI", page: "Home", onScreen: ["kpis"], focus: null }),
    },
  },
  /* Fernwork Studio answers on the same route with its own actions and tables, so its tool schemas need a request of their own. */
  {
    name: "Rift AI, Fernwork Studio (/api/merchant-chat)",
    path: "/api/merchant-chat",
    body: {
      messages: [{ role: "user", content: "What is the Invoices page for?" }],
      path: JSON.stringify({ assistant: "Rift AI", demo: "studio", page: "Home", onScreen: [], focus: null, record: null }),
    },
  },
];

async function probe({ name, path, body }) {
  let response;
  try {
    response = await fetch(origin + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    return { name, ok: false, why: `no response: ${error.message}` };
  }
  if (!response.ok) return { name, ok: false, why: `HTTP ${response.status}` };
  let text = "";
  for (const line of (await response.text()).split("\n")) {
    if (!line.trim()) continue;
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event.type === "error" || event.type === "notice") return { name, ok: false, why: `${event.type}: ${event.message ?? event.text}` };
    if (event.type === "delta") text += event.text;
  }
  if (!text.trim()) return { name, ok: false, why: "the reply had no words" };
  return { name, ok: true, why: text.trim().slice(0, 60) };
}

const results = await Promise.all(PROBES.map(probe));
for (const { name, ok, why } of results) console.log(`${ok ? "✓" : "✗"} ${name}: ${why}`);
const failed = results.filter((result) => !result.ok);
if (failed.length) {
  console.error(`smoke-assistants: ${failed.length} of ${results.length} assistants failed on ${origin}`);
  process.exit(1);
}
console.log(`smoke-assistants: all ${results.length} assistants answer on ${origin}`);
