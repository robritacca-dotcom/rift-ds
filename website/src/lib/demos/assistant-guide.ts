/**
 * What Rift AI knows about the Rift demo itself, beyond its orders: what the demo
 * is, its pages and every control, so a reader who asks "what does Reset demo do"
 * gets an answer rather than the refusal. Only the Rift demo's assistant is told
 * this (api/merchant-chat's context block).
 *
 * Nothing here is a fact of its own: the pitch, the pages and the controls are the
 * demo registry's (data/demos/registry.json), the same rows demo_overview hands an
 * agent and How it works shows a person. A new control is explained by adding its
 * row there; this file only frames it for the model.
 */

import { allDemoPages, controlLines, demoById } from "@/data/demos";

const demo = demoById("rift")!;

export const RIFT_DEMO_GUIDE = [
  "The Rift demo itself, which you may explain when asked about it, its pages or its controls. Answer from this alone, in a sentence or two (or the list shape when it has several parts), and link a page by its markdown link when it says more.",
  `What it is: ${demo.pitch} The orders are fictional.`,
  `Its pages:\n${allDemoPages(demo).map((page) => `- [${page.title}](${page.path}): ${page.description}`).join("\n")}`,
  `Its controls:\n${controlLines(demo).join("\n")}`,
  "You and an agent: you are the assistant built into this page and answer about its orders here. An agent is the reader's own assistant, outside this page, reaching the same orders over MCP once connected. Either can change the orders; both show up in Activity.",
].join("\n\n");
