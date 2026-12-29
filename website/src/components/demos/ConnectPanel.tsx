"use client";

/**
 * The Rift demo's Connect panel, opened from the bar's MCP button: how to hand this page to
 * an agent such as Claude over MCP. On its own, the page offers the code its
 * visitor's Shop is joined by; once paired, it shows the state
 * (Connected, then, once an agent shows itself, the words the MCP button wears,
 * on a StatusDot in the state's colour: working in info, waiting in warning, a
 * failure in error, connected and done in positive; the logo stays on the button, so the panel never repeats it),
 * the prompt to paste into the agent, the code and the MCP address, each copyable,
 * and the way to stop. Composed from the library alone (Stack, StatusDot, Text,
 * DescriptionList's copyable rows, Link, Button); every control does something.
 */

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { Button } from "rift-ds/components/Button/Button";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Link } from "rift-ds/components/Link/Link";
import { Stack } from "rift-ds/components/Stack/Stack";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { Text } from "rift-ds/components/Text/Text";
import type { DemoConnection } from "@/lib/demos/shop/agent-page";

export interface ConnectPanelProps {
  connection: DemoConnection;
  /** The agent on the other end, once it has shown itself: the state and words the MCP button shows. */
  agent?: { state: "idle" | "working" | "waiting" | "done" | "error"; label: string } | null;
  /** Asks for the code this visitor's Shop is joined by. */
  onOpen: () => void;
  /** Puts the code away: the page stops showing itself as paired. */
  onLeave: () => void;
  /** The How it works page that walks through it, linked when the demo has one. */
  howItWorks?: string;
  /** What connecting does, as the panel opens with it before an agent is connected. */
  intro?: string;
  /** What the demo's records are, in the sentence that says what to ask the agent: "your orders". */
  things?: string;
}

/** The dot's colour for each state the panel shows; the MCP button's dot for an agent with no logo wears the same (AgentLogo.tsx). */
export const DOT = { idle: "positive", working: "info", waiting: "warning", done: "positive", error: "error" } as const;

/** The prompt that hands a store to an agent. */
export const connectPrompt = (code: string) => `Open Rift demo store ${code}`;

export function ConnectPanel({ connection, agent, onOpen, onLeave, howItWorks, intro = "Let an agent such as Claude read and change these orders over MCP while you watch. Every change it makes shows here, and you can undo it.", things = "your orders" }: ConnectPanelProps) {
  /* The address this site answers MCP on: the page's own origin, so a local server names itself. */
  const [endpoint, setEndpoint] = useState("/api/mcp");
  useEffect(() => {
    const task = setTimeout(() => setEndpoint(`${window.location.origin}/api/mcp`));
    return () => clearTimeout(task);
  }, []);

  if (connection.status === "paired") {
    const prompt = connectPrompt(connection.code);
    return (
      <Stack gap="400">
        <StatusDot variant={DOT[agent?.state ?? "idle"]} label={agent?.label ?? "Connected"} pulse={agent?.state !== "done" && agent?.state !== "error"} />
        <Text tier="paragraph-sm">
          {agent?.state === "waiting"
            ? "It has a change ready for you. Allow it on this page and the records here move with it."
            : agent?.state === "error"
              ? "Its last request could not be done. Your agent has the reason, and can try again."
              : `Paste the prompt into your agent, then ask it to look at or change ${things}. Its changes show here as it makes them.`}
        </Text>
        <DescriptionList /* density: compact by design, inside the Connect popover */
          size="compact"
          termWidth="narrow"
          items={[
            { term: "Prompt", details: prompt, copyable: true },
            { term: "Code", details: connection.code, copyable: true },
            { term: "MCP", details: endpoint, copyable: true },
          ]}
        />
        <Stack direction="row" justify="between" align="center" gap="300" wrap>
          {howItWorks && (
            <Link /* density: compact by design, inside the Connect popover */ href={howItWorks} variant="standalone" size="compact" linkComponent={NextLink}>
              Set up an agent, step by step
            </Link>
          )}
          <Button /* reach: control agent.connection */ /* density: compact by design, inside the Connect popover */ variant="tertiary" size="compact" label="Disconnect all" iconLeft="link_off" onClick={onLeave} />
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack gap="400">
      <Text tier="paragraph-sm">
        {intro}
      </Text>
      {connection.status === "refused" && <StatusDot variant="warning" label={connection.notice} />}
      <Stack direction="row" justify="between" align="center" gap="300" wrap>
        {howItWorks && (
          <Link /* density: compact by design, inside the Connect popover */ href={howItWorks} variant="standalone" size="compact" linkComponent={NextLink}>
            How it works
          </Link>
        )}
        <Button /* reach: control agent.connection */ /* density: compact by design, inside the Connect popover */
          variant="primary"
          size="compact"
          label={connection.status === "opening" ? "Connecting" : "Connect an agent"}
          iconLeft="link"
          loading={connection.status === "opening"}
          onClick={onOpen}
        />
      </Stack>
    </Stack>
  );
}
