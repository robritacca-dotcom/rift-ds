"use client";

/**
 * A demo page's half of an outside agent, for every demo: the Rift demo and
 * Fernwork Studio alike, so an agent over MCP meets one behaviour wherever it
 * pairs. Each demo hands in what is its own (how to find a table and its page,
 * what is ticked, how a store opens); the rest is here once:
 * - `useAgentViewRequests`: a view or a control an agent asked for (demo_show)
 *   lands once, off its table's page after taking the reader there, with the
 *   same toast and Undo as Rift AI's own changes;
 * - `useAgentPageReport`: while paired, the page says what it shows, so an
 *   agent's "these" means what the person sees;
 * - `useConnectAction`: the bar's MCP button and its Connect panel, wearing the
 *   agent's mark and its state.
 * A demo's own changes to its records (the Rift demo's orders) land through its
 * own toast, beside these.
 */

import React, { useEffect } from "react";
import { ActionReadout, type ActionReadoutStep } from "rift-ds/components/ActionReadout/ActionReadout";
import { allowQuestion, namesOf } from "@/lib/demos/engine/permissions";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import type { AppToolbarSecondaryAction } from "rift-ds/components/AppToolbar/AppToolbar";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS, MOTION_FEEDBACK_RESET_MS } from "rift-ds/tokens/motion";
import { useControlChange } from "@/components/templates/MerchantSales/controlChange";
import type { OpenPage, TableBridge } from "@/components/templates/MerchantSales/MerchantChat";
import { describeViewChange, nextView } from "@/lib/demos/engine/table-change";
import { markAgentMessage } from "@/lib/demos/agentMessage";
import { CHAT_MESSAGE_CONTROL } from "@/lib/demos/controls";
import type { AgentAsk, useDemoStore } from "@/lib/demos/client";
import { actionRows } from "@/lib/demos/action-rows";
import { demoById } from "@/data/demos";
import { agentMark } from "./AgentLogo";
import { ConnectPanel } from "./ConnectPanel";

/** A demo's store, as useDemoStore gives it. */
export type DemoStoreHandle = ReturnType<typeof useDemoStore>;

/** How often a paired page reports what it shows. */
const REPORT_EVERY = 1000;

/**
 * Applies what an agent asked of the page: each control by its registration,
 * with its own toast and Undo; then a table's view, on its page, taking the
 * reader there first when it is not drawn, announced with who changed which
 * table and Undo back to the view before it. Toasts hold while the reader is
 * away, so they are there when they look back from the agent's reply.
 */
export function useAgentViewRequests({
  demo,
  tableFor,
  openPage,
  pageOfTable,
  defaultTable,
}: {
  demo: DemoStoreHandle;
  /** A drawn table's handle, by its id, or null when it is not on screen. */
  tableFor: (id: string) => TableBridge | null;
  openPage: OpenPage;
  /** The page a table is drawn on. */
  pageOfTable: (id: string) => { title: string; path: string };
  /** The table a request that names none means. */
  defaultTable: string;
}) {
  const { toast, dismiss } = useToast();
  const controlChange = useControlChange();
  const { onShow, shown } = demo;
  useEffect(
    () =>
      onShow((request) => {
        const id = request.table ?? defaultTable;
        const who = request.client ?? "Your agent";
        /* Any control on screen, by its registration. A value that no longer fits is skipped; the agent sees the page's controls again on its next read. */
        for (const { control, value } of request.controls ?? []) {
          /* A message to the chat is marked as the agent's, so the assistant answers it by name and its reply goes back to the agent (lib/demos/agentMessage.ts). */
          if (control === CHAT_MESSAGE_CONTROL) markAgentMessage({ id: request.id, from: request.client ?? "" }, value);
          controlChange.apply(control, value, { who, holdWhileAway: true });
        }
        /* A request that only set controls leaves the tables alone. */
        if (Object.values(request.view).every((value) => value === null)) {
          shown(request.id);
          return;
        }
        const page = pageOfTable(id);
        const land = (table: TableBridge) => {
          const before = table.view;
          table.applyView(nextView(before, request.view));
          const toastId = toast({
            variant: "positive",
            description: `${who} changed the ${page.title} table: ${describeViewChange(request.view)}.`,
            duration: MOTION_ACTION_DISMISS_MS,
            holdWhileAway: true,
            action: (
              <Button /* reach: tool set_table */
                /* density: compact by design, a toast's action */
                variant="secondary"
                tone="neutral"
                size="compact"
                iconLeft="undo"
                label="Undo"
                onClick={() => {
                  table.applyView(before);
                  dismiss(toastId);
                }}
              />
            ),
          });
        };
        const table = tableFor(id);
        if (table) land(table);
        else openPage(page.path, land, id);
        shown(request.id);
      }),
    [onShow, shown, tableFor, openPage, pageOfTable, defaultTable, toast, dismiss, controlChange],
  );
}

/**
 * While paired, the page says what it shows each second: its path, what is
 * ticked and filtered where the demo has a selection, and every control on
 * screen with its value now. Never a search: the store keeps no words a
 * visitor typed.
 */
export function useAgentPageReport({
  demo,
  selection,
}: {
  demo: DemoStoreHandle;
  /** The demo's ticked records, the main table's filters and how many it shows; none for a demo whose pages tick nothing. */
  selection?: () => { selected: string[]; filters: unknown[]; matching: number };
}) {
  const controlChange = useControlChange();
  const { connection, report } = demo;
  useEffect(() => {
    if (connection.status !== "paired") return;
    const timer = setInterval(() => {
      const picked = selection?.() ?? { selected: [], filters: [], matching: 0 };
      report({
        path: window.location.pathname,
        ...picked,
        controls: controlChange.list().map(({ id, label, accepts, value, settable }) => ({ id, label, accepts, value, settable })),
      } as Parameters<typeof report>[0]);
    }, REPORT_EVERY);
    return () => clearInterval(timer);
  }, [connection.status, report, selection, controlChange]);
}

/**
 * The Connect control: the bar's MCP button, a secondary one just before Agent,
 * whose panel pairs the page with an outside agent and names the code. Not
 * connected, it wears the connect glyph; paired, the link glyph until an agent
 * joins or calls, then an AiButton wearing that agent's mark (its host's logo,
 * or the Connect panel's status dot, AgentLogo.tsx) with every state the page can
 * see over MCP on its ring, most urgent first: `error` for a beat after a call of
 * its fails, `done` for a beat after a change of its lands, `waiting` while a
 * preview of its waits, `working` while its calls are coming in, `idle`
 * otherwise. Thinking happens in the agent's own app, so the page never sees it.
 */
export function useConnectAction({ demo, onOpen, howItWorks, intro }: { demo: DemoStoreHandle; onOpen: () => void; howItWorks?: string; intro?: string }): AppToolbarSecondaryAction {
  const paired = demo.connection.status === "paired";
  const { client, present, waiting, working, failed } = demo.agent;
  /* A change of the agent's just landed: done, for the feedback beat. */
  const [acted, setActed] = React.useState(false);
  const { onRemote } = demo;
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = onRemote((batch) => {
      if (!batch.some((change) => change.source === "mcp")) return;
      setActed(true);
      clearTimeout(timer);
      timer = setTimeout(() => setActed(false), MOTION_FEEDBACK_RESET_MS);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [onRemote]);
  /* Any agent that has joined or called shows its mark: its host's logo once it names itself, the status dot until then. */
  const shown = paired && (present || client !== null || waiting || working || failed);
  const state = failed ? "error" : acted ? "done" : waiting ? "waiting" : working ? "working" : "idle";
  const who = client ?? "An agent";
  /* The words the panel's status line and the button's name share, so the two never disagree. */
  const status = {
    error: `${who} hit a problem`,
    done: `${who} made a change`,
    waiting: `${who} is waiting for you`,
    working: `${who} is working`,
    idle: `${who} is connected`,
  }[state];
  return {
    label: "MCP",
    icon: !paired ? "add_link" : "link",
    agent: shown ? { ...agentMark(client, state), state } : undefined,
    panelLabel: !paired ? "Connect an agent over MCP" : shown ? `${status} over MCP: ${demo.code}` : `Connected over MCP: ${demo.code}`,
    panel: <ConnectPanel connection={demo.connection} agent={shown ? { state, label: status } : null} onOpen={onOpen} onLeave={demo.leave} howItWorks={howItWorks} intro={intro} />,
  };
}

/** What an agent's ask says wherever it is answered: the question, what its answers do, and what the change would do. Null once the change it was about is gone. */
export function askWords(demo: string, ask: AgentAsk, readout: AskReadout) {
  if (ask.kind === "act" && !ask.action) return null;
  const who = ask.client ?? "Your agent";
  const rows = actionRows(demo);
  const action = ask.action ? rows[ask.action] : undefined;
  const feature = demoById(demo)!.features.find((row) => row.id === ask.feature)?.label.toLowerCase() ?? "this";
  const several = ask.steps && ask.steps.length > 1 ? ask.steps.length : 0;
  const named = () => namesOf(ask.actions ?? [ask.action!], (id) => rows[id]?.label ?? id);
  return {
    who,
    action,
    feature,
    several,
    will: action ? readout(ask) : null,
    destructive: Boolean(several ? ask.steps!.some((step) => rows[step.action]?.destructive) : action?.destructive),
    title: several ? allowQuestion(who, `make these ${several} changes`) : action ? `Allow ${who} to use ${action.label}?` : `Allow ${who} to read ${feature}?`,
    /* What Always allow keeps, for where the change itself is already said. */
    always: action ? `Always allow stops it asking for ${named()}.` : "Always allow stops it asking.",
    answers: several ? `Allow once makes the changes below, in order. Always allow makes them too, and stops it asking for ${named()}.` : action ? `Allow once makes the change below. Always allow makes it too, and stops it asking for ${named()}.` : "Allow once lets it read them now. Always allow stops it asking.",
  };
}

/** What a change an agent asks for would do, in the demo's own words. */
export type AskReadout = (ask: AgentAsk) => { title: string; facts: { label: string; value: string }[]; steps?: ActionReadoutStep[] } | null;

/** An agent waiting on the person, over the page, since its own chat is elsewhere: what it wants, what that would do, and the same three answers as a card. One at a time, the oldest first; its call waits for the answer. */
export function AgentAskDialog({ demo, handle, readout, size }: { demo: string; handle: DemoStoreHandle; readout: AskReadout; size?: "default" | "compact" }) {
  const [ask] = handle.asks;
  const words = ask ? askWords(demo, ask, readout) : null;
  if (!words) return null;
  const { will, destructive, title, answers } = words;
  const reply = (value: "once" | "always" | "no") => handle.answer(ask.id, value);
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && reply("no")}
      title={title}
      description={answers}
      footer={
        <>
          <Button /* person only: an agent never answers for the person it is asking */ variant="secondary" tone="neutral" size={size} label="Don't allow" onClick={() => reply("no")} />
          <Button /* person only: an agent never answers for the person it is asking */ variant="secondary" size={size} label="Always allow" onClick={() => reply("always")} />
          <Button /* person only: an agent never answers for the person it is asking */ variant="primary" tone={destructive ? "destructive" : "default"} size={size} label="Allow once" onClick={() => reply("once")} />
        </>
      }
    >
      {will ? <ActionReadout title={will.title} facts={will.facts} steps={will.steps} /> : null}
    </Dialog>
  );
}
