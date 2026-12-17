/**
 * Labs: the chat cards. Every card a chat reply can carry today, the
 * library's chat card family (the components drawn from
 * src/behaviors/chat-card.css, which scripts/validate-chat-cards.mjs holds),
 * each in the states a conversation shows it in, light and dark side by side
 * at a chat's width, then a table of the card kinds the site's own chats send
 * and the library card each draws.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs). Its content is fictional.
 */

import { ChatCardsBench } from "./ChatCardsBench";

export default function LabsChatCardsPage() {
  return <ChatCardsBench />;
}
