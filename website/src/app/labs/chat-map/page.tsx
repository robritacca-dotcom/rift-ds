/**
 * Labs: the chat map. Every card a chat on this site can draw today, mapped to
 * what a person says, the tool that runs and the chats that have it: the site
 * chat, the Shop's Rift AI and the Family demo's. Each row says whether the
 * tool and the card come from the shared engine (rift-ds/chat, rift-ds/app)
 * or are still one chat's own, so what is left to move onto the engine is in
 * plain sight. The engine's cards are the real ones, drawn by the chat's own
 * renderers over a sample app that runs in the browser; a chat's own are shown
 * through the card they draw. Its charts are one of every kind the engine
 * draws, planned over the demo's orders (charts.ts). The chat cards lab beside it
 * (/labs/chat-cards) shows each card component in every state.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs). Its content is fictional.
 */

import { ChatMap } from "./ChatMap";
import { mapCharts } from "./charts";

export default function LabsChatMapPage() {
  /* Planned here, on the server, by the engine itself: the client draws what it is handed. */
  return <ChatMap charts={mapCharts()} />;
}
