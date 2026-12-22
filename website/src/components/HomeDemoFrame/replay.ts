import saved from "./replies.json";

/**
 * Answers the demo's chat from saved replies, in the home page's frame only,
 * so no visit calls a model. The two about fulfilling are Rift AI's own, captured
 * from the live site; the rest are written, the chart drawn by the demo's own
 * engine, and lib/demos/reel.test.ts holds every figure to the ledger. They
 * are sent line by line, near the pace the first ones arrived at, as the route
 * streams them.
 */

/** The beat before each kind of line, in ms: the pace of a reply, not of the interface. */
const LINE_MS: Record<string, number> = { status: 700, card: 500, delta: 60 };

/** Takes over `fetch` in the frame's window; `rewind` starts them again, `restore` gives it back. */
export function replayReplies(win: Window & typeof globalThis): { rewind: () => void; restore: () => void } {
  const real = win.fetch;
  let turn = 0;
  win.fetch = (input, init) => {
    const url = String(input instanceof win.Request ? input.url : input);
    if (url.includes("/api/merchant-chat/starters")) return Promise.resolve(win.Response.json({ suggestions: [] }));
    if (!url.endsWith("/api/merchant-chat")) return real.call(win, input, init);
    const lines: { type: string }[] = saved.replies[Math.min(turn, saved.replies.length - 1)];
    turn += 1;
    const encoder = new TextEncoder();
    const body = new win.ReadableStream<Uint8Array>({
      async start(controller) {
        for (const line of lines) {
          await new Promise((done) => win.setTimeout(done, LINE_MS[line.type] ?? 0));
          if (init?.signal?.aborted) break;
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        }
        controller.close();
      },
    });
    return Promise.resolve(new win.Response(body, { headers: { "content-type": "application/x-ndjson" } }));
  };
  return {
    rewind: () => {
      turn = 0;
    },
    restore: () => {
      win.fetch = real;
    },
  };
}
