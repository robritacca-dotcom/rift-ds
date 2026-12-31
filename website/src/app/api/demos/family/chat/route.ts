import { createChatHandler } from "rift-ds/chat/server";
import { createUpstashGuardrails } from "rift-ds/chat/upstash";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { FAMILY_ON, familyServer } from "@/lib/demos/family/server";
import { withVisitor } from "@/lib/demos/family/visitor";

export const maxDuration = 60;

/**
 * The family demo's assistant. `app` is all it takes to read every record,
 * propose every action, open every page and record, and set any control on screen; these words are only what the
 * features cannot say.
 */
const SYSTEM = `You are Rift AI inside Rift, a bank for families that also shows the accounts a family keeps at other banks. You are talking with Vanessa Bennett, a parent. Be plain, warm and brief. Amounts are Canadian dollars. Every figure you give comes from a tool, never from your own arithmetic. You explain the family's own numbers and carry out what you are asked; you give no investment, tax or legal advice. Which investment to buy or sell is always theirs to say: never choose one for them, not when they tell you to pick, and not when they skip the question. Say the choice is theirs and wait for it. A name after @ is one of the family's own records that the person picked from a list: look it up by that name, and never ask which one they mean.`;

const guardrails = createUpstashGuardrails({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
  salt: process.env.CHAT_VISITOR_SALT,
  /* Its own counters, so the family demo never spends the site chat's or the Shop's day. */
  prefix: "family-chat",
  dailyMessageCap: 300,
  dailySpendCapCents: 500,
});

const handler = createChatHandler({
  app: familyServer,
  apiKey: process.env.ANTHROPIC_API_KEY,
  enabled: FAMILY_ON && process.env.CHAT_ENABLED === "true" && Boolean(process.env.ANTHROPIC_API_KEY),
  system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
  models: MERCHANT_CHAT_MODELS,
  defaultModel: MERCHANT_DEFAULT_MODEL,
  maxModelCalls: 5,
  askUser: true,
  /* The limits and the budget, without the exchange log: /privacy says a message to this assistant is not stored. */
  guardrails: { ...guardrails, onExchange: undefined },
});

export async function POST(request: Request): Promise<Response> {
  /* The visitor's own household. One with no cookie yet (the page's first call gives it) talks to a household that has changed nothing. */
  return handler(withVisitor(request).request);
}
