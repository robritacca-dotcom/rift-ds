/**
 * Labs: the MCP button. How the Rift demo's app bar could show an outside
 * agent (Claude, ChatGPT, Cursor or an unnamed one) connected over MCP: the
 * real AiButton, holding the agent's logo at the full icon size in every
 * state, with the state carried by the button's own ring, glow and field the
 * way the first-party Agent button's is. Four ring styles sit side by side,
 * through every state an MCP agent can be seen in, at both sizes and in both
 * modes, so the owner can pick one.
 *
 * Nothing in the library changes: the lab passes the logo as AiButton's
 * `icon`, sets the ring's stops through the `--ds-ai-button-ring-*` hook, and
 * names the busy, done and error modifiers itself. The page lists what a real
 * change would need.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs).
 */

import { McpButtonBench } from "./McpButtonBench";

export default function LabsMcpButtonPage() {
  return <McpButtonBench />;
}
