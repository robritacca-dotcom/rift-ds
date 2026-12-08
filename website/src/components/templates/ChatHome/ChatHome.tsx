"use client";

/**
 * The chat home template, in one of two forms. At its own route it is the
 * live Rift chat held full screen (ChatHomeLive.tsx): the site chat's
 * assistant on /api/chat, a board of the system's own numbers, threads that
 * keep their conversations for the visit, the Rift agent pane and charts in
 * the artifact panel. Framed (the /templates carousel's previews and the
 * playground's stage, which mark it with the staged attribute), it is the
 * scripted Acme demo (ChatHomeDemo.tsx), so a preview never calls the model.
 *
 * The form is only known in the browser, so the server and the first client
 * render draw the screen's ground alone and the chat arrives with the next
 * render: the same frame the chat would stand in, never the wrong chat.
 */

import { useSyncExternalStore } from "react";
import { STAGED_PRODUCT_NAME_ATTR } from "../useStagedProductName";
import ChatHomeDemo from "./ChatHomeDemo";
import ChatHomeLive from "./ChatHomeLive";
import styles from "./ChatHome.module.css";

type Form = "live" | "demo";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [STAGED_PRODUCT_NAME_ATTR] });
  return () => observer.disconnect();
};

const clientForm = (): Form =>
  window.self !== window.top || document.documentElement.hasAttribute(STAGED_PRODUCT_NAME_ATTR) ? "demo" : "live";

export default function ChatHome() {
  const form = useSyncExternalStore<Form | null>(subscribe, clientForm, () => null);
  if (form === "demo") return <ChatHomeDemo />;
  if (form === "live") return <ChatHomeLive />;
  return <div className={styles.shell} />;
}
