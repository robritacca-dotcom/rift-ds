"use client";

/**
 * Labs: the agent as a page of the app. The merchant sales template with
 * an Agent row at the top of Store (MerchantSales' `agentPage`): its page is
 * Larkspur AI seated as the page, whose history rail (New chat, projects,
 * pins, the earlier threads) becomes the page's secondary nav beside the
 * app rail. The question the lab asks is that IA: two navs side by side on
 * one page, and the chat still docking beside every other page, so the
 * conversation follows the visitor off the Agent page.
 *
 * The history is the demo's fixture threads; the chat itself is the
 * template's live merchant assistant.
 */

import MerchantSales from "@/components/templates/MerchantSales/MerchantSales";
import { DEMO_THREADS } from "rift-ds/chat/demo";

const AGENT_PAGE = { threads: { ...DEMO_THREADS, pins: true, details: true } };

export default function ChatHomeLab() {
  return <MerchantSales agentPage={AGENT_PAGE} />;
}
