/**
 * Labs: the agent mark. A connected third-party agent (one reaching the Rift
 * demo over MCP) shown by its host's logo, with a ring that carries the same
 * six states as the first-party AgentStatus: idle, thinking, working, waiting,
 * done and error. Each state sits beside AgentStatus in the same state, and a
 * table says which states the demo can observe from an MCP agent today.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs). The host icons are the
 * demo's own (public/demos/agents, AgentLogo.tsx).
 */

import { AgentMarkBench } from "./AgentMarkBench";

export default function LabsAgentMarkPage() {
  return <AgentMarkBench />;
}
