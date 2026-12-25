/**
 * The install lines shown in more than one place: the get started guide
 * (app/docs/get-started/page.tsx) and the Rift demo's short version of it
 * (app/demo/(rift)/get-started/page.tsx), so the two never show different commands.
 */

/** The three-command start of a Next.js app. */
export const QUICK_START_SNIPPET = `npm install rift-ds
npx rift-ds init app
npx rift-ds init block dashboard`;

/** The MCP endpoint connected for the project: the bin writes each client's config (MCP_CLIENTS holds the entries, for by hand). */
export const INIT_MCP_SNIPPET = `npx rift-ds init mcp`;

/** A whole app with its assistant, what its chat and store import, then a feature added to it (src/cli/init.mjs). In place of QUICK_START_SNIPPET, never after it. */
export const AI_APP_SNIPPET = `npm install rift-ds
npx rift-ds init app --ai
npm install react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init feature orders`;

/** A shipped theme, worn by the whole page. */
export const PRESET_SNIPPET = `// Every shipped theme, one generated stylesheet each, plus this aggregate.
import 'rift-ds/tokens/presets/presets.css';

<html data-brand="terminal">`;
