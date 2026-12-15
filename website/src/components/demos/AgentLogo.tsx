/**
 * The connected agent's mark and ring colour, for the MCP button (AiButton's
 * `logo` and `ringColor`, through AppToolbar's `agent`). An agent names itself
 * in a free-text field when it acts, so the name is matched against a short
 * list of hosts whose app icons sit in public/demos/agents, each with the
 * colour its ring wears: the host's own brand colour, or the page's ink for a
 * black-and-white brand. Any other agent, and one that has not named itself
 * yet, wears the Connect panel's StatusDot in the state's colour (pulsing only
 * while it works or waits) on the neutral ring, so the button and the panel
 * show one mark. The icons are the hosts' own marks, shown only beside that
 * host's own name.
 */

import type { ReactNode } from "react";
import type { AgentStatusState } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { DOT } from "./ConnectPanel";

/** The states the page can see an MCP agent in: thinking happens in the agent's own app. */
export type AgentMarkState = Exclude<AgentStatusState, "thinking">;

const HOSTS: { match: RegExp; file: string; ringColor: string }[] = [
  /* Claude's clay, the colour of its own app icon. */
  { match: /claude|anthropic/i, file: "claude.svg", ringColor: "#d97757" },
  { match: /chatgpt|openai|codex/i, file: "chatgpt.svg", ringColor: "var(--color-text-primary)" },
  { match: /cursor/i, file: "cursor.svg", ringColor: "var(--color-text-primary)" },
];

export function agentMark(client: string | null, state: AgentMarkState): { logo: ReactNode; ringColor?: string } {
  const host = client ? HOSTS.find(({ match }) => match.test(client)) : undefined;
  if (host)
    return {
      // eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon in the button's icon seat, not a content image
      logo: <img src={`/demos/agents/${host.file}`} alt="" />,
      ringColor: host.ringColor,
    };
  return { logo: <StatusDot variant={DOT[state]} pulse={state === "working" || state === "waiting"} size="md" decorative /> };
}
