/**
 * The connected agent's logo, for the MCP button's mark (AgentStatusMark's
 * `logo`). An agent names itself in a free-text field when it acts, so the
 * name is matched against a short list of hosts whose app icons sit in
 * public/demos/agents; any other agent wears a PixelAvatar tile seeded by its
 * name (the system's mark for something named before it has a logo), the
 * same character every time, sized to the seat by AgentStatusMark; an agent
 * that has not named itself yet is seeded as "agent". The icons are the hosts'
 * own marks, shown only beside that host's own name.
 */

import { PixelAvatar } from "rift-ds/components/PixelAvatar/PixelAvatar";

const HOSTS: { match: RegExp; file: string }[] = [
  { match: /claude|anthropic/i, file: "claude.svg" },
  { match: /chatgpt|openai|codex/i, file: "chatgpt.svg" },
  { match: /cursor/i, file: "cursor.svg" },
];

export function AgentLogo({ client }: { client: string | null }) {
  const host = client ? HOSTS.find(({ match }) => match.test(client)) : undefined;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon in a 24px seat, not a content image
  if (host) return <img src={`/demos/agents/${host.file}`} alt="" />;
  return <PixelAvatar name={client?.trim() || "agent"} variant="tile" round />;
}
