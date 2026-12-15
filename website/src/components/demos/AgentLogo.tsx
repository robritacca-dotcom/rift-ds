/**
 * The connected agent's logo, for the MCP button's mark (AgentStatusMark's
 * `logo`). An agent names itself in a free-text field when it acts, so the
 * name is matched against a short list of hosts whose app icons sit in
 * public/demos/agents; any other name gets a monogram of its first letter,
 * and no name yet a generic agent glyph. The icons are the hosts' own marks,
 * shown only beside that host's own name.
 */

import { Icon } from "rift-ds/components/Icon/Icon";
import styles from "./RiftDemo.module.css";

const HOSTS: { match: RegExp; file: string }[] = [
  { match: /claude|anthropic/i, file: "claude.svg" },
  { match: /chatgpt|openai|codex/i, file: "chatgpt.svg" },
  { match: /cursor/i, file: "cursor.svg" },
];

export function AgentLogo({ client }: { client: string | null }) {
  if (!client) return <Icon name="smart_toy" className={styles.agentGlyph} />;
  const host = HOSTS.find(({ match }) => match.test(client));
  // eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon in a 24px seat, not a content image
  if (host) return <img src={`/demos/agents/${host.file}`} alt="" />;
  return (
    <svg viewBox="0 0 24 24" className={styles.agentMonogram}>
      <rect width="24" height="24" />
      <text x="12" y="16.5" textAnchor="middle">
        {client.trim().charAt(0).toUpperCase()}
      </text>
    </svg>
  );
}
