import { describe, expect, it } from "vitest";

import { sanitiseAgentMessage } from "@/lib/merchant-chat-context";
import { markAgentMessage, takeAgentMessage } from "./agentMessage";
import { demoOverview, demoShow, startOnStore } from "./mcp";
import { pageReply } from "./rift";
import { MAX_EXCHANGES, MAX_REPLY_CHARS, readStore } from "./store";

/*
 * The easter egg's round trip: an agent's message to the page's assistant
 * (demo_show setting chat.message) is kept by its request's id, the page marks
 * it as the agent's for the chat, the assistant's reply lands on that message
 * once, and demo_show hands it back to the agent.
 */

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => JSON.parse(result.content[0].text);

async function openStore() {
  return read(await startOnStore({ demo: "rift" })).store as string;
}

describe("an agent's message to the page's assistant", () => {
  /* demo_show waits on the clock for the page, about two seconds alone, so a full run with every browser suite beside it needs more than the default five. */
  it("is kept, answered once, and handed back by demo_show", { timeout: 20_000 }, async () => {
    const store = await openStore();
    const call = demoShow({ store, controls: [{ control: "chat.message", value: "Hello from Claude!" }], agent_name: "Claude" });
    /* The page takes the request, then its assistant answers. */
    let id: string | undefined;
    for (let tries = 0; !id && tries < 20; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      id = (await readStore(store)).conversation?.[0]?.id;
    }
    expect(id).toBeTruthy();
    const record = await readStore(store);
    expect(record.conversation?.[0]).toMatchObject({ client: "Claude", message: "Hello from Claude!" });
    await pageReply(store, id, "Hello, Claude! I'm Rift AI.");
    await pageReply(store, id, "A second reply is ignored.");
    const shown = read(await call);
    expect(shown).toMatchObject({ reply: "Hello, Claude! I'm Rift AI.", reply_from: "Rift AI" });
    const overview = read(await demoOverview({ store }));
    expect(overview.conversation).toEqual([{ you_said: "Hello from Claude!", reply: "Hello, Claude! I'm Rift AI.", reply_from: "Rift AI" }]);
  });

  it("keeps the last few exchanges and caps a reply", async () => {
    const store = await openStore();
    const { requestView } = await import("./rift");
    const view = { search: null, filters: null, sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null };
    for (let index = 0; index <= MAX_EXCHANGES; index += 1) await requestView(store, view, "Claude", "orders", [{ control: "chat.message", value: `Message ${index}` }]);
    const record = await readStore(store);
    expect(record.conversation).toHaveLength(MAX_EXCHANGES);
    expect(record.conversation?.[0].message).toBe("Message 1");
    await pageReply(store, record.conversation![0].id, "x".repeat(MAX_REPLY_CHARS + 50));
    expect((await readStore(store)).conversation?.[0].reply).toHaveLength(MAX_REPLY_CHARS);
  });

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
