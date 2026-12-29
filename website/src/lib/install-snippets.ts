/**
 * The install lines shown in more than one place: the get started guide
 * (app/docs/get-started/page.tsx) and the Rift demo's short version of it
 * (app/demo/(rift)/get-started/page.tsx), so the two never show different commands.
 */

import { SITE_URL } from "@/config/brand.generated";

/** The three-command start of a Next.js app. */
export const QUICK_START_SNIPPET = `npm install rift-ds react-markdown remark-gfm
npx rift-ds init app
npx rift-ds init block dashboard`;

/** The MCP endpoint connected for the project: the bin writes each client's config (MCP_CLIENTS holds the entries, for by hand). */
export const INIT_MCP_SNIPPET = `npx rift-ds init mcp`;

/** A whole app with its assistant, with what its chat and store import (src/cli/init.mjs). In place of QUICK_START_SNIPPET, never after it. */
export const AI_APP_SNIPPET = `npm install rift-ds react-markdown remark-gfm @anthropic-ai/sdk @upstash/ratelimit @upstash/redis
npx rift-ds init app --ai
npm run dev`;

/** The recommended way in, everywhere it is given (README.md repeats it): one line for a coding agent, which reads the starter whole and builds the app. */
export const AGENT_PROMPT = `Run "curl -s ${SITE_URL}/AGENTS.md", read all of it, then set up rift-ds in this folder by following it.`;

/** A shipped theme, worn by the whole page. */
export const PRESET_SNIPPET = `// Every shipped theme, one generated stylesheet each, plus this aggregate.
import 'rift-ds/tokens/presets/presets.css';

<html data-brand="terminal">`;
