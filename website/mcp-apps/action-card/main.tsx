/**
 * The Rift demo's proposed-change card, as an MCP App.
 *
 * demo_preview names this view (its `_meta.ui.resourceUri`), so a host that
 * speaks MCP Apps (Claude, ChatGPT) draws the same ActionCard the merchant
 * chat draws, under the tool call, instead of leaving the agent to restate the
 * readout in prose. The card never changes anything by itself: Confirm calls
 * demo_apply with the preview's plan_id, Undo calls demo_undo, both through
 * the host, which may ask the person first. Each press is then said as the
 * person's own message, as on the page, and the model is told the change is
 * already made, so it never applies it a second time.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { useApp, type App } from "@modelcontextprotocol/ext-apps/react";
import { ActionCard, type ActionCardStatus } from "rift-ds/components/ActionCard/ActionCard";
import "rift-ds/tokens/tokens.css";
import "rift-ds/tokens/presets/mono.css";
import "./app.css";

/** demo_preview's answer, as lib/demos/rift.ts previewAction writes it. */
type Preview = {
  plan_id: string | null;
  action?: string;
  applies_to: number;
  left_alone: string;
  effect?: string | null;
  destructive?: boolean;
  will?: { title: string; facts: Record<string, string> };
  next?: string;
  error?: string;
};

/** What the view needs that the agent does not: the card's icon and the person's words for each press. */
type CardMeta = { icon?: string; confirm?: string; dismiss?: string };

type Readout = { title: string; facts: Record<string, string> };

const CARD_META_KEY = "rift/card";

const factsOf = (facts: Record<string, string> | undefined) => Object.entries(facts ?? {}).map(([label, value]) => ({ label, value }));
const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "order" : "orders"}`;

/** A tool result's one JSON text block. */
function parse<T>(result: { content?: { type: string; text?: string }[] } | undefined): T | null {
  const text = result?.content?.find((block) => block.type === "text")?.text;
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** The host's light or dark, onto the token layer's switch. */
function applyTheme(app: App) {
  const theme = app.getHostContext()?.theme;
  if (theme === "light" || theme === "dark") document.documentElement.setAttribute("data-theme", theme);
}

function ActionCardView() {
  const [store, setStore] = React.useState<string | null>(null);
  const [actionId, setActionId] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<Preview | null>(null);
  const [meta, setMeta] = React.useState<CardMeta>({});
  const [status, setStatus] = React.useState<ActionCardStatus>("proposed");
  const [record, setRecord] = React.useState<Readout | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const { app, error: connectError } = useApp({
    appInfo: { name: "Rift demo action card", version: "0.1.0" },
    capabilities: {},
    onAppCreated: (created) => {
      created.ontoolinput = ({ arguments: args }) => {
        setStore(typeof args?.store === "string" ? args.store : null);
        setActionId(typeof args?.action === "string" ? args.action : null);
      };
      created.ontoolresult = (result) => {
        const parsed = parse<Preview>(result);
        if (result.isError || !parsed) {
          setError(parsed?.error ?? "The preview did not come back.");
          return;
        }
        setPreview(parsed);
        setMeta(((result._meta as Record<string, unknown> | undefined)?.[CARD_META_KEY] as CardMeta | undefined) ?? {});
      };
      created.onhostcontextchanged = () => applyTheme(created);
    },
  });

  React.useEffect(() => {
    if (app) applyTheme(app);
  }, [app]);

  /** Tells the model what the card already did, then says the press as the person's own message. */
  const say = async (made: string, words: string) => {
    if (!app) return;
    try {
      await app.updateModelContext({ content: [{ type: "text", text: made }] });
    } catch {
      /* A host without model context still gets the message below, which carries the same fact. */
    }
    await app.sendMessage({ role: "user", content: [{ type: "text", text: `${words} (${made})` }] });
  };

  if (connectError) return <p className="note note--error">{connectError.message}</p>;
  if (error && !preview) return <p className="note note--error">{error}</p>;
  if (!preview) return <p className="note">Working out the change…</p>;
  if (!preview.plan_id) return <p className="note">{preview.next ?? "No orders matched."}</p>;

  const n = preview.applies_to;
  const title = `${preview.action}: ${count(n)}`;
  const facts = status === "confirmed" ? factsOf(record?.facts) : factsOf(preview.will?.facts);

  const confirm = async () => {
    if (!app || !store || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await app.callServerTool({ name: "demo_apply", arguments: { store, plan_id: preview.plan_id, agent_name: app.getHostVersion()?.name } });
      const applied = parse<{ applied?: boolean; did?: Readout; error?: string }>(result);
      if (result.isError || !applied?.applied) throw new Error(applied?.error ?? "The change was not applied.");
      setRecord(applied.did ?? null);
      setStatus("confirmed");
      await say(`Confirmed on the card: demo_apply already ran and ${count(n)} changed. Do not apply it again.`, meta.confirm ?? `Yes, ${preview.action?.toLowerCase()}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  const dismiss = async () => {
    setStatus("dismissed");
    await say("Dismissed on the card: nothing was applied.", meta.dismiss ?? "No, leave them as they are");
  };

  const undo = async () => {
    if (!app || !store || busy) return;
    setBusy(true);
    try {
      const result = await app.callServerTool({ name: "demo_undo", arguments: { store, agent_name: app.getHostVersion()?.name } });
      const undone = parse<{ undone?: boolean; error?: string }>(result);
      if (result.isError || !undone?.undone) throw new Error(undone?.error ?? "The change was not undone.");
      setStatus("undone");
      await say("Undone on the card: demo_undo already ran. Do not undo again.", "Undo that change");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <ActionCard
      title={title}
      detail={preview.effect ?? undefined}
      facts={facts.length ? facts : undefined}
      icon={meta.icon ?? (actionId === "fulfil" ? "local_shipping" : actionId === "refund" ? "undo" : "cancel")}
      tone={preview.destructive ? "destructive" : "default"}
      status={status}
      receipt={record?.title ?? title}
      onConfirm={confirm}
      onDismiss={dismiss}
      onUndo={status === "confirmed" && !busy ? undo : undefined}
    />
    {error && <p className="note note--error" role="alert">{error}</p>}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <div className="app">
      <ActionCardView />
    </div>
  </React.StrictMode>
);
