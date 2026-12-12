import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * demo_preview's MCP App view: the single HTML document website/mcp-apps/build.mjs
 * writes, read once per function instance. next.config.ts traces the file into
 * /api/mcp's function, so it ships with the route.
 */
let html: string | undefined;
export const actionCardAppHtml = () => (html ??= readFileSync(join(process.cwd(), "mcp-apps/built/action-card.html"), "utf8"));
