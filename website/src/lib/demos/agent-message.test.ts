import { describe, expect, it } from "vitest";

import { sanitiseAgentMessage } from "@/lib/merchant-chat-context";
import { markAgentMessage, takeAgentMessage } from "./agentMessage";

/*
 * An agent's message to the page's assistant (the chat.message control an
 * agent sets): the page marks it as the agent's for the chat, on a message
 * with the same words, and the request names the agent only as the demo
 * tools keep a name.
 */

describe("an agent's message to the page's assistant", () => {
  it("is marked for the chat only on a message with the same words", () => {
    markAgentMessage({ id: "a", from: "Claude" }, "Hello ");
    expect(takeAgentMessage("Hello")).toEqual({ id: "a", from: "Claude" });
    markAgentMessage({ id: "b", from: "Claude" }, "Hello");
    expect(takeAgentMessage("Something the reader typed")).toBeNull();
    expect(takeAgentMessage("Hello")).toBeNull();
  });

  it("names the agent in the request only as the MCP keeps a name", () => {
    expect(sanitiseAgentMessage(null)).toBeNull();
    expect(sanitiseAgentMessage({ from: "Claude <script>" })).toEqual({ from: "Claude script" });
    expect(sanitiseAgentMessage({ from: "" })).toEqual({ from: null });
  });
});
