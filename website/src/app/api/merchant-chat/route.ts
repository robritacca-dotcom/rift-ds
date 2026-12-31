/**
 * POST /api/merchant-chat: Rift AI, the Rift demo's assistant, as the package's
 * chat handler given the Shop's server (lib/demos/shop/server.ts). `app` is
 * what reads every record, proposes every action on its card, undoes one in
 * words, draws a chart, opens any page or record and sets any control on
 * screen, each held to what the visitor allows; a feature added to the Shop
 * reaches the chat with nothing changed here. What this route adds is the
 * Shop's own business (lib/demos/shop/chat.ts): its words and rules (spec.md),
 * six tools nothing generic does (the design system's docs, a report, the
 * calendar, the payments, what a shop does not keep), and what the Shop's own
 * parts say is on the reader's screen.
 *
 * Every message has a visitor. One with no cookie is given a Shop of their
 * own, and what their page already held is taken up into it once, so the
 * server is the one truth from the first message; one who only looks at the
 * demo and never writes to Rift AI keeps nothing (/privacy). Nothing is
 * changed by words: a change is made by the reader's answer on its card, or at
 * once where they always allow its action.
 *
 * Public, so it runs behind the site chat's guardrails and shares their
 * budget, without the exchange log: nothing typed here is stored. The records
 * are seeded and fictional.
 */

import { createChatHandler } from "rift-ds/chat/server";
import { MERCHANT_BUDGET_MODEL, MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { SHOP_ASK_USER, SHOP_REFUSAL, SHOP_SYSTEM, keepShopVisitor, openShopChat, shopChatTools, shopContext, shopContextBlock, shopPath, shopPressNote, shopPressed } from "@/lib/demos/shop/chat";
import { shopData, shopServer } from "@/lib/demos/shop/server";
import { guardrails } from "../chat/guardrails";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const handler = createChatHandler({
  app: shopServer,
  apiKey: process.env.ANTHROPIC_API_KEY,
  enabled: process.env.CHAT_ENABLED === "true" && Boolean(process.env.ANTHROPIC_API_KEY),
  system: [{ type: "text", text: SHOP_SYSTEM, cache_control: { type: "ephemeral", ttl: "1h" } }],
  /* The page sends more than a path: what its own parts say is on screen. The engine is told the path it stands for. */
  sanitiseContext: shopContext,
  appPath: shopPath,
  /* A press on one of the Shop's own cards (a report's way to its page) is told to the engine as a press. */
  pressed: shopPressed,
  contextBlock: shopContextBlock,
  latestMessageNote: shopPressNote,
  tools: shopChatTools(),
  askUser: SHOP_ASK_USER,
  /* The same model as the table command while the budget has room; Haiku past the step-down, so the daily lock still lowers the cost. */
  models: MERCHANT_CHAT_MODELS,
  defaultModel: MERCHANT_DEFAULT_MODEL,
  budgetModel: MERCHANT_BUDGET_MODEL,
  maxModelCalls: 5,
  maxTokens: 2000,
  effort: "low",
  /* The body carries the page's context in its path, which a visitor's first message sends with the edits the page held. */
  limits: { maxMessageChars: 500, maxBodyChars: 2_200_000 },
  guardrails: { ...guardrails, onExchange: undefined },
  copy: {
    disabled: "This assistant is switched off at the moment. Describe, above the table, may still work.",
    refusal: SHOP_REFUSAL,
    reading: "Reading the records",
    unauthorised: "This assistant is not configured correctly at the moment.",
  },
});

export async function POST(incoming: Request): Promise<Response> {
  const { run, setCookie } = await openShopChat(incoming, { server: shopServer, data: shopData });
  return keepShopVisitor(await run(handler), setCookie);
}
