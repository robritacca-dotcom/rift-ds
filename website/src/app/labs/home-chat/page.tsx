/**
 * Labs: the home page's AI chat frame, which the live Rift demo replaced on
 * 2026-12-22. It is kept here, playing as it did, so it can go back:
 * <HomeChatFrame layout="inset" /> in app/DesignSystemLanding.tsx.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs).
 */

import HomeChatFrame from "@/components/HomeChatFrame/HomeChatFrame";
import styles from "./page.module.css";

export default function LabsHomeChatPage() {
  return (
    <main className={styles.page}>
      <HomeChatFrame layout="inset" />
    </main>
  );
}
