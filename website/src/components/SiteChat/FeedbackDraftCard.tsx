"use client";

import { useEffect, useRef, useState } from "react";
import { useChatWidget, useTurnAwaiting } from "rift-ds/chat";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import type { FeedbackDraft } from "@/lib/feedback-draft";
import { FEEDBACK_RATING_MAX } from "@/lib/site-feedback";
import { markFeedbackReceipt } from "./feedbackReceipt";
import styles from "./FeedbackDraftCard.module.css";

/* Drafts already sent or put away this visit, so a card the thread redraws
   keeps its state and can never post the same note twice. */
const settled = new Map<string, "confirmed" | "dismissed">();

const NOT_SENT = "Not sent: feedback can't be saved right now. Try Send again, or post it on Discord.";
const ERRORS: Record<string, string> = {
  "rate-limited": "Not sent: that is a lot of notes at once. Wait a few minutes, then press Send again.",
  unavailable: NOT_SENT,
};

/**
 * The site chat's feedback draft, as the library's ActionCard: what the note
 * says and who it is from over Send and Don't send. Send posts it to
 * /api/feedback, the route the /feedback page uses, and only once that has
 * stored it does the card settle and say "Send it" as the reader's own
 * message, carrying the receipt the route signed, so the reply knows the
 * note is in. Don't send is the reader's message too, and stores nothing.
 * A failed send leaves the card up with the reason, to press again.
 */
export function FeedbackDraftCard(draft: FeedbackDraft) {
  const { send, streaming } = useChatWidget();
  const [status, setStatus] = useState<"proposed" | "confirmed" | "dismissed">(settled.get(draft.id) ?? "proposed");
  const [error, setError] = useState("");
  const posting = useRef(false);

  /* A press made while the reply that carries this card is still arriving
     waits for it to end: the chat takes one message at a time. Send is said
     once the note is stored, by when the reply may have ended, so it reads
     whether one is arriving from the ref, never from the render it was pressed in. */
  const arriving = useRef(streaming);
  const queued = useRef<string | null>(null);
  const say = (text: string) => {
    if (arriving.current || !send(text)) queued.current = text;
  };
  useEffect(() => {
    arriving.current = streaming;
    if (streaming || queued.current === null) return;
    const text = queued.current;
    queued.current = null;
    send(text);
  }, [streaming, send]);

  /* A draft still to send holds its reply's status line on "Waiting for approval". */
  useTurnAwaiting(status === "proposed", draft.id);

  const settle = (next: "confirmed" | "dismissed") => {
    settled.set(draft.id, next);
    setStatus(next);
  };

  const label = draft.kind === "request" ? "Request" : "Feedback";
  const about = draft.subjects.map((subject) => subject.label).join(", ");
  const from = [draft.name, draft.email].filter(Boolean).join(", ");
  const facts = [
    { label: "About", value: about || "Nothing in particular" },
    ...(draft.rating ? [{ label: "Rating", value: `${draft.rating} of ${FEEDBACK_RATING_MAX} stars` }] : []),
    ...(from ? [{ label: "From", value: from }] : []),
  ];

  return (
    <ActionCard
      title={`Send this ${label.toLowerCase()}`}
      detail={
        <>
          {draft.message}
          {error && (
            <span className={styles.error} role="alert">
              {error}
            </span>
          )}
        </>
      }
      facts={facts}
      icon={draft.kind === "request" ? "add_circle" : "rate_review"}
      status={status}
      confirmLabel="Send"
      confirmIcon="send"
      dismissLabel="Don't send"
      dismissIcon="close"
      confirmedLabel="Sent"
      dismissedLabel="Not sent"
      receipt={`${label} sent`}
      onConfirm={async () => {
        if (posting.current || settled.has(draft.id)) return;
        posting.current = true;
        setError("");
        try {
          const response = await fetch("/api/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              source: "chat",
              kind: draft.kind,
              subjects: draft.subjects.map((subject) => subject.value),
              message: draft.message,
              ...(draft.rating ? { rating: draft.rating } : {}),
              ...(draft.name ? { name: draft.name } : {}),
              ...(draft.email ? { email: draft.email } : {}),
            }),
          });
          const body = (await response.json().catch(() => ({}))) as { error?: string; receipt?: string };
          if (!response.ok) {
            setError(
              (body.error && ERRORS[body.error]) || (response.status === 400 && body.error ? `Not sent: ${body.error}` : NOT_SENT),
            );
            return;
          }
          settle("confirmed");
          /* The request says this message was the card's Send; a typed "send it" never carries one. */
          if (body.receipt) markFeedbackReceipt(body.receipt);
          say("Send it");
        } catch {
          setError(NOT_SENT);
        } finally {
          posting.current = false;
        }
      }}
      onDismiss={() => {
        settle("dismissed");
        say("Don't send it");
      }}
    />
  );
}
