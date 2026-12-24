"use client";

/**
 * Every demo's Permissions and Activity pages: the `permissions` and `activity`
 * blocks (src/cli/templates/blocks) over the demo's connection to the app
 * framework (permissions.tsx), with the demo's own way of connecting an agent, by
 * the store's code, which also lets it see the page. A file apart, so only the two
 * pages load what draws them.
 */

import React from "react";
import { useAppConnection, type AppAgent } from "rift-ds/app/client";
import type { ActionLogEntry } from "rift-ds/chat/actions";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { AgentMark } from "../../../../src/cli/templates/blocks/components/blocks/AgentMark";
import { AppActivityPanel } from "../../../../src/cli/templates/blocks/components/blocks/AppActivity";
import { usePermissionsPage } from "../../../../src/cli/templates/blocks/components/blocks/AppPermissions";
import { ConnectPanel } from "./ConnectPanel";
import { useDemoPermissions } from "./permissionGate";

/** What each demo says as its agent connects, and how its store opens. */
export interface DemoConnect {
  onOpen: () => void;
  intro?: string;
  howItWorks?: string;
}

/** Connect an agent, or connect one again, in a dialog: the code it joins with, and what it is doing once it has. */
function DemoConnectButton({ agent, connect }: { agent?: AppAgent; connect: DemoConnect }) {
  const size = useTemplateDensity();
  const { handle } = useDemoPermissions()!;
  const connection = useAppConnection();
  const [open, setOpen] = React.useState(false);
  const joined = connection.getState()?.agents.some((row) => row.status === "connected");
  return (
    <>
      {agent?.status === "connected" ? null : (
        <Button
          size={size}
          iconLeft="add_link"
          label={agent ? "Reconnect agent" : "Connect an agent"}
          onClick={() => {
            setOpen(true);
            if (agent) void connection.connectAgent(agent.name, { agent: agent.id });
            else if (handle.code) handle.invite();
            else connect.onOpen();
          }}
        />
      )}
      <Dialog open={open} onOpenChange={setOpen} title={agent ? `${agent.name} can connect again` : "Connect an agent"} description={agent ? "Its permissions start again at their defaults. Give it the prompt below." : undefined} footer={<Button size={size} label="Done" onClick={() => setOpen(false)} />}>
        <ConnectPanel connection={handle.connection} agent={joined && !agent ? { state: "idle", label: "An agent is connected" } : null} onOpen={connect.onOpen} onLeave={handle.leave} howItWorks={connect.howItWorks} intro={connect.intro} />
      </Dialog>
    </>
  );
}

type Header = React.ComponentType<{ title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }>;

/** The Permissions page: every agent, Rift AI first, and what each may do once opened. */
export function DemoPermissions({ header: Header, connect, described = true }: { header: Header; connect: DemoConnect; /** Whether the page says what it is under its title. */ described?: boolean }) {
  const size = useTemplateDensity();
  const page = usePermissionsPage({ size, mark: <BrandMark />, connect: (agent) => <DemoConnectButton key={agent?.id ?? "new"} agent={agent} connect={connect} /> });
  return (
    <>
      <Header title={page.title} description={described ? page.description : undefined} actions={page.actions} />
      {page.content}
    </>
  );
}

/* Rift AI's own mark, and an agent's app icon; a person's line opens with their initials. */
const markOf = (entry: ActionLogEntry) => (entry.source === "assistant" ? <BrandMark /> : entry.source === "agent" ? <AgentMark name={entry.client ?? "Agent"} /> : undefined);

const byAgent = (entry: ActionLogEntry) => entry.source !== "page";

/** The Activity page: every change and undo, whoever made it. */
export function DemoActivity({ header: Header, description, locale, today, agentsOnly = false }: { header: Header; description?: string; locale?: string; today: string; /** Lists what agents did, Rift AI among them, and leaves out what the person did by hand. */ agentsOnly?: boolean }) {
  useAppContext("activity-log");
  return (
    <>
      <Header title="Activity" description={description} />
      <AppActivityPanel size={useTemplateDensity()} today={today} markOf={markOf} include={agentsOnly ? byAgent : undefined} {...(locale ? { locale } : {})} />
    </>
  );
}
