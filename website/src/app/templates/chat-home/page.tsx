/**
 * The chat home template, rendered full viewport. The route is chromeless
 * (see CHROMELESS_ROUTES in src/config/chromeless.ts) because the shared
 * footer, chat panel, and palette would sit inside the app shell being
 * shown; the implementation lives in components/templates/ChatHome: the
 * live Rift chat at this route, the scripted demo when framed. Neither
 * form's words belong in the chat corpus (see EXCLUDED_ROUTES in
 * generate-site-corpus.mjs).
 */

import ChatHome from "@/components/templates/ChatHome/ChatHome";
import styles from "./page.module.css";

export default function ChatHomeTemplatePage() {
  return (
    <>
      {/* The template has no visible page title; this names the page for
          screen readers and search. */}
      <h1 className={styles.visuallyHidden}>Chat home</h1>
      <ChatHome />
    </>
  );
}
