"use client";

/**
 * A demo as a consumer of the app framework (rift-ds/app), for every demo alike.
 *
 * - `DemoAppProvider` gives the page its one connection: to the framework run in
 *   the browser until the page has a store, and to the store's own route
 *   (/api/demos/app/CODE) from then on. The Permissions and Activity pages, the
 *   agents list and the cards in the chat all read it.
 * - What Rift AI may do goes to the cards from there (permissionGate.tsx).
 * - The two pages that draw it are in agentPages.tsx, so only they load them.
 */

import React from "react";
import { AppProvider, connectApp, useApp, useAppConnection, type AppConnection } from "rift-ds/app/client";
import { createMemoryStore } from "rift-ds/app/server";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { allDemoPages, demoById } from "@/data/demos";
import { createDemoServer, settingsFromRows } from "@/lib/demos/app";
import { actionRows } from "@/lib/demos/action-rows";
import { DEFAULT_ACTOR, actionPermissions, approvalKey, choose, stepFor, type ActorSettings } from "@/lib/demos/engine/permissions";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { useView } from "../../../../src/cli/templates/blocks/components/blocks/inPage";
import type { DemoStoreHandle } from "./agent";
import { DemoPermissionsContext, useDemoPermissions, type DemoPermissionsValue, type DemoRecords } from "./permissionGate";


/** Holds a demo's records for the framework to read: the provider that has them sits inside the one that needs them. */
function createRecordsHolder() {
  let records: DemoRecords = { events: () => [], undo: () => {} };
  return {
    hold: (next: DemoRecords) => {
      records = next;
    },
    events: () => records.events(),
    undo: (change: string) => records.undo(change),
  };
}

export function DemoAppProvider({ demo, handle, children }: { demo: string; handle: DemoStoreHandle; children: React.ReactNode }) {
  const [held] = React.useState(createRecordsHolder);
  const [local] = React.useState(() => {
    const person = { id: "visit", name: demoById(demo)!.roles[0].person };
    return connectApp({ person, server: createDemoServer(demo, { store: createMemoryStore(), person, events: held.events, undo: held.undo }) });
  });
  const { code } = handle;
  /* The Demo page's pictures of Activity and Permissions ask for a made-up year (lib/demos/sample-visit.ts). Only a frame can: the demo itself is always the visitor's own. */
  const [sample, setSample] = React.useState<AppConnection | null>(null);
  React.useEffect(() => {
    if (window.self === window.top || !new URLSearchParams(window.location.search).has("sample")) return;
    void import("@/lib/demos/sample-visit").then(({ sampleVisit }) => sampleVisit(demo)).then(setSample);
  }, [demo]);
  const connection = React.useMemo(() => sample ?? (code ? connectApp(`/api/demos/app/${code}`) : local), [sample, code, local]);
  return (
    <AppProvider connection={connection}>
      <DemoPermissionsProvider demo={demo} handle={handle} held={held}>
        {children}
      </DemoPermissionsProvider>
    </AppProvider>
  );
}

const demoPage = (demo: string, id: string) => allDemoPages(demoById(demo)!).find((page) => page.id === id)!.path;

function DemoPermissionsProvider({ demo, handle, held, children }: { demo: string; handle: DemoStoreHandle; held: ReturnType<typeof createRecordsHolder>; children: React.ReactNode }) {
  const connection = useAppConnection();
  const { state } = useApp();
  const rows = state?.permissions.assistant;
  const [assistant, setAssistant] = React.useState<ActorSettings>(DEFAULT_ACTOR);
  /* Read by a press before the next render. An answer moves it at once; the framework's next word replaces it. */
  const now = React.useRef(assistant);
  const keep = React.useCallback((next: ActorSettings) => {
    now.current = next;
    setAssistant(next);
  }, []);
  const [seen, setSeen] = React.useState(rows);
  if (rows && rows !== seen) {
    setSeen(rows);
    setAssistant(settingsFromRows(rows));
  }
  React.useEffect(() => {
    now.current = assistant;
  }, [assistant]);
  const passes = React.useRef<string[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});

  /* The store moved (an agent joined, or changed something): the connection reads again. */
  const { follow } = handle;
  React.useEffect(() => follow(() => void connection.refresh()), [follow, connection]);

  const value = React.useMemo<DemoPermissionsValue>(() => {
    const rowsById = actionRows(demo);
    const rowOf = (action: string) => ({ id: action, uses: rowsById[action]?.uses, impact: rowsById[action]?.impact });
    return {
      labelOf: (action) => rowsById[action]?.label ?? action,
      handle,
      assistant,
      permissions: () => actionPermissions(now.current),
      /* Read as cards draw, so from the settings this render has, not the press's ref. */
      step: (action) => stepFor(assistant, rowOf(action), { from: "person" }),
      permissionsPath: demoPage(demo, "permissions"),
      permissionsTitle: allDemoPages(demoById(demo)!).find((page) => page.id === "permissions")!.title,
      allow: (key, answer) => {
        if (answer === "always") keep(choose(now.current, key, "always"));
        passes.current = [key];
      },
      alwaysAllow: (actions) => {
        keep(actions.reduce((settings, action) => choose(settings, approvalKey.act(action), "always"), now.current));
        void connection.setPermission(actions, "always");
      },
      takePasses: () => {
        const taken = passes.current;
        passes.current = [];
        return taken;
      },
      answers,
      setAnswer: (id, answer) => setAnswers((current) => ({ ...current, [id]: answer })),
      holdRecords: (records) => {
        held.hold(records);
        void connection.refresh();
      },
      reset: () => {
        setAnswers({});
        /* A store puts its own permissions back as it is reset. */
        if (handle.code) return;
        void connection.resetPermissions();
      },
    };
  }, [demo, handle, assistant, answers, keep, connection, held]);
  return <DemoPermissionsContext.Provider value={value}>{children}</DemoPermissionsContext.Provider>;
}

/** Gives the framework a demo's log while the page has no store, and has it read again as the log moves. */
export function useHeldRecords(events: readonly RecordEvent[], undo: (change: string) => void) {
  const holdRecords = useDemoPermissions()?.holdRecords;
  React.useEffect(() => {
    holdRecords?.({ events: () => events, undo });
  }, [holdRecords, events, undo]);
}

/** A page's trail, ending in the agent that is open when the page is Permissions, so the trail is the way back to the list. */
export function usePermissionsTrail(page: string, trail: BreadcrumbItem[]): BreadcrumbItem[] {
  const view = useView();
  const { state } = useApp();
  const agent = page !== "permissions" || !view || !state ? null : view === "assistant" ? state.assistant : state.agents.find((row) => row.id === view)?.name;
  return agent ? [...trail.slice(0, -1), { ...trail.at(-1)!, href: "#" }, { label: agent }] : trail;
}
