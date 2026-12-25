import saved from "./replies.json";

/**
 * Answers the demo's chat from saved replies, in the home page's frame only,
 * so no visit calls a model. Each reply is saved under the exact words of the
 * message it answers, a card's press included, and is looked up by them: a
 * message with no reply of its own is refused, so the script stops rather than
 * say something that is not so. They are written, the chart drawn by the demo's
 * own engine, and lib/demos/reel.test.ts holds every message and figure to the
 * demo. They are sent in pieces, near the pace a reply arrives at.
 */

interface SavedReply {
  /** The message it answers, word for word. */
  to: string;
  steps: { label: string; point?: string }[];
  card?: { kind: string; data: unknown };
  text: string;
}

const REPLIES = saved.replies as SavedReply[];

/** What the saved reply to a message says, which the script waits to read before it goes on. */
export const replyTo = (message: string) => REPLIES.find((reply) => reply.to === message);

/** The beat before each kind of line, in ms: the pace of a reply, not of the interface. */
const STEP_MS = 700;
const CARD_MS = 500;
const WORDS_MS = 60;
/* The words are sent a couple at a time. */
const WORDS = /\S+\s*\S*\s*/g;

const linesOf = (reply: SavedReply): [wait: number, line: object][] => [
  ...reply.steps.map((step): [number, object] => [STEP_MS, { type: "status", ...step }]),
  ...(reply.card ? [[CARD_MS, { type: "card", card: reply.card }] as [number, object]] : []),
  ...(reply.text.match(WORDS) ?? []).map((text): [number, object] => [WORDS_MS, { type: "delta", text }]),
  [0, { type: "done" }],
];

/** Takes over `fetch` in the frame's window; the function it returns gives it back. */
export function replayReplies(win: Window & typeof globalThis): () => void {
  const real = win.fetch;
  win.fetch = (input, init) => {
    const url = String(input instanceof win.Request ? input.url : input);
    if (url.includes("/api/merchant-chat/starters")) return Promise.resolve(win.Response.json({ suggestions: [] }));
    if (!url.endsWith("/api/merchant-chat")) return real.call(win, input, init);
    const { messages } = JSON.parse(String(init?.body)) as { messages: { content: string }[] };
    const asked = messages.at(-1)?.content ?? "";
    const reply = replyTo(asked);
    if (!reply) {
      console.warn("The home page demo has no saved reply to", asked);
      return Promise.resolve(new win.Response(null, { status: 404 }));
    }
    const encoder = new TextEncoder();
    const body = new win.ReadableStream<Uint8Array>({
      async start(controller) {
        for (const [wait, line] of linesOf(reply)) {
          await new Promise((done) => win.setTimeout(done, wait));
          if (init?.signal?.aborted) break;
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        }
        controller.close();
      },
    });
    return Promise.resolve(new win.Response(body, { headers: { "content-type": "application/x-ndjson" } }));
  };
  return () => {
    win.fetch = real;
  };
}
