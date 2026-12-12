import { SITE_URL } from "@/lib/structuredData";
import { MCP_SERVER_NAME } from "@/config/brand.generated";

/**
 * The connect snippets for the /api/mcp endpoint, one per MCP client (the
 * Claude apps, connected through their settings, are MCP_APP_CLIENTS below). The
 * get-started page and the endpoint's browser landing page both render from
 * here, so the command a visitor copies has one home and the two surfaces
 * cannot state different server names or transports. `npx rift-ds init mcp`
 * (MCP_CONFIGS in src/cli/init.mjs) writes the same entries into a project.
 */
export interface McpClient {
  id: string;
  label: string;
  /** CodeBlock language for the snippet. */
  language: string;
  /** File the snippet belongs in, when it is config rather than a command. */
  filename?: string;
  snippet: string;
}

export const MCP_ENDPOINT = `${SITE_URL}/api/mcp`;

export const MCP_CLIENTS: McpClient[] = [
  {
    id: "claude-code",
    label: "Claude Code",
    language: "bash",
    snippet: `claude mcp add --transport http ${MCP_SERVER_NAME} ${MCP_ENDPOINT}`,
  },
  {
    id: "cursor",
    label: "Cursor",
    language: "json",
    filename: ".cursor/mcp.json",
    snippet: `{
  "mcpServers": {
    "${MCP_SERVER_NAME}": { "url": "${MCP_ENDPOINT}" }
  }
}`,
  },
  {
    id: "vs-code",
    label: "VS Code",
    language: "json",
    filename: ".vscode/mcp.json",
    snippet: `{
  "servers": {
    "${MCP_SERVER_NAME}": { "type": "http", "url": "${MCP_ENDPOINT}" }
  }
}`,
  },
];

/** A Claude app connected through its own settings rather than a command or a file: the steps, in order. */
export interface McpAppClient {
  id: string;
  label: string;
  /** What to do, one step a line; the MCP address goes where a step names it. */
  steps: string[];
}

/**
 * The Claude apps (desktop, web and Chrome) that take the endpoint as a custom
 * connector in their settings. Beside MCP_CLIENTS, which holds the command and
 * config-file clients; the get-started page and the Rift demo's Connect an agent
 * page both render from here.
 */
export const MCP_APP_CLIENTS: McpAppClient[] = [
  {
    id: "claude-apps",
    label: "Claude on the desktop, the web or in Chrome",
    steps: [
      "Open Settings, then Connectors.",
      "Choose Add custom connector.",
      `Name it ${MCP_SERVER_NAME} and give it this address: ${MCP_ENDPOINT}`,
      "Turn it on for a chat from that chat's connectors menu.",
    ],
  },
];

