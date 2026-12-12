/**
 * A stand-in chat host for the MCP App views, for looking at them locally:
 * it loads a view into a sandboxed iframe the way Claude and ChatGPT do, over
 * the SDK's own AppBridge, feeds it demo_preview's input and a canned result,
 * and answers demo_apply and demo_undo itself, logging every message the view
 * sends. Dev only: built on demand by `node website/mcp-apps/build.mjs --dev-host <file>`.
 */
import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";
import ACTION_CARD_APP_HTML from "../built/action-card.html?raw";

const log = (label: string, value?: unknown) => {
  const line = document.createElement("div");
  line.textContent = value === undefined ? label : `${label} ${JSON.stringify(value, null, 1)}`;
  document.getElementById("log")!.prepend(line);
};

const text = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });

const PREVIEW = {
  plan_id: "plan-123",
  action: "Cancel orders",
  applies_to: 175,
  left_alone: "none",
  effect: "Any that were paid are refunded.",
  destructive: true,
  will: {
    title: "Cancel orders: 175 orders",
    facts: {
      Status: "Picking 90 · Placed 85 → Cancelled 175",
      Refund: "$2,576,177 across 146 orders",
      "Order value": "$3,083,917",
      Categories: "Furniture 33 · Office supplies 31 · Grocery 25 · 4 more",
      Customers: "150",
    },
  },
  next: "Nothing has changed.",
};

let theme: "light" | "dark" = "dark";
let failNext = false;
const iframe = document.getElementById("view") as HTMLIFrameElement;

const bridge = new AppBridge(null, { name: "dev-host", version: "0.0.0" }, { serverTools: {}, logging: {}, updateModelContext: { text: {} }, message: { text: {} } }, {
  hostContext: { theme, displayMode: "inline" },
});

bridge.oncalltool = async (params) => {
  log("→ tools/call", params);
  if (failNext) {
    failNext = false;
    return { ...text({ error: "These orders changed since the preview, so nothing was applied. Preview the change again." }), isError: true };
  }
  if (params.name === "demo_apply")
    return text({ applied: true, change_id: "c-1", did: { title: "Cancelled 175 orders", facts: { Status: "Picking 90 · Placed 85 → Cancelled 175", Refunded: "$2,576,177 across 146 orders" } } });
  if (params.name === "demo_undo") return text({ undone: true, change: "175 orders cancelled", made_by: "dev-host" });
  return { ...text({ error: `no ${params.name}` }), isError: true };
};
bridge.onmessage = async (params) => (log("→ ui/message (as the person)", params), {});
bridge.onupdatemodelcontext = async (params) => (log("→ ui/update-model-context", params), {});
bridge.onsizechange = ({ height }) => {
  if (height) iframe.style.height = `${height}px`;
};
bridge.oninitialized = async () => {
  log("view initialized");
  await bridge.sendToolInput({ arguments: { store: "RIFT-DEV001", action: "cancel", filters: [] } });
  await bridge.sendToolResult({ ...text(PREVIEW), _meta: { "rift/card": { icon: "cancel", confirm: "Yes, cancel these 175 orders", dismiss: "No, leave these 175 orders as they are" } } });
  (window as unknown as { hostReady: boolean }).hostReady = true;
};

document.getElementById("theme")!.onclick = () => {
  theme = theme === "dark" ? "light" : "dark";
  document.body.classList.toggle("light", theme === "light");
  bridge.sendHostContextChange({ theme });
};
document.getElementById("fail")!.onclick = () => {
  failNext = true;
  log("next tool call will fail");
};

/* Listen before the view loads: its initialize request goes out as its script runs. */
void bridge.connect(new PostMessageTransport(iframe.contentWindow!, iframe.contentWindow!)).then(() => {
  iframe.srcdoc = ACTION_CARD_APP_HTML;
});
