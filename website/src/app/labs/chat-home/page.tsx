/**
 * Labs: the agent as a page of the app, its history the page's secondary
 * nav beside the app rail (ChatHomeLab.tsx owns the composition).
 *
 * Noindex, chromeless, and excluded from the chat corpus (see
 * EXCLUDED_ROUTES in scripts/generate-site-corpus.mjs).
 */

import ChatHomeLab from "./ChatHomeLab";

export default function LabsChatHomePage() {
  return (
    <>
      <h1 className="ds-visually-hidden">Agent</h1>
      <ChatHomeLab />
    </>
  );
}
