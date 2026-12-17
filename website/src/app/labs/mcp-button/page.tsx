/**
 * Labs: the MCP button. How the Rift demo's app bar could show an outside
 * agent (Claude, ChatGPT, Cursor or an unnamed one) connected over MCP: the
 * real AiButton, holding the agent's logo at the full icon size in every
 * state, with the state carried by the button's own ring, glow and field the
 * way the first-party Agent button's is. Four ring styles sit side by side,
 * through every state an MCP agent can be seen in, at both sizes and in both
 * modes, so the owner can pick one.
 *
 * The lab draws its options by passing the logo as AiButton's `icon`, setting
 * the ring's stops through the `--ds-ai-button-ring-*` hook and naming the
 * modifiers itself. The owner picked the host colour, and it shipped as
 * AiButton's own `logo` and `ringColor`; the page lists what that took.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs).
 */

import { McpButtonBench } from "./McpButtonBench";

export default function LabsMcpButtonPage() {
  return <McpButtonBench />;
}
