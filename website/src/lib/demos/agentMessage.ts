/**
 * A message an agent sent the page's assistant, between the moment the page
 * takes it (components/demos/agent.tsx, from demo_show's chat.message) and the
 * moment the chat sends it (the merchant chat's transport). The chat registers
 * chat.message in the library and sends the text as if the reader typed it;
 * this mark is how the request says it was the agent instead, so the assistant
 * answers the agent by name. The reply is the chat's alone: nothing carries
 * it back to the agent, which reads the person's page instead.
 *
 * The mark is taken only by a message with the same words, so a send the chat
 * refused (a reply still streaming) never marks the reader's next message.
 * One page has one chat, so one mark per page is enough. Client-only.
 */

/** Who sent it and the id of the request that carried it, for the request's context. */
export type AgentMessage = { id: string; from: string };

let pending: (AgentMessage & { text: string }) | null = null;

/** The page is about to send an agent's message to its chat. */
export function markAgentMessage(message: AgentMessage, text: string) {
  pending = { ...message, text: text.trim() };
}

/** The mark for a message about to go, when it is the agent's; cleared either way once a message goes. */
export function takeAgentMessage(text: string): AgentMessage | null {
  const mark = pending;
  pending = null;
  return mark && mark.text === text.trim() ? { id: mark.id, from: mark.from } : null;
}

/** The message a chat's request is carrying now, when it is an agent's: set as the request starts, read by its context, cleared when it ends. */
export function createAgentMessageSlot() {
  let current: AgentMessage | null = null;
  return {
    set: (message: AgentMessage | null) => {
      current = message;
    },
    get: () => current,
  };
}
