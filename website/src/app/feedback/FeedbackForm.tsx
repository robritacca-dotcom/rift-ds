"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "rift-ds/components/Alert/Alert";
import { Button } from "rift-ds/components/Button/Button";
import { Combobox } from "rift-ds/components/Combobox/Combobox";
import { Field } from "rift-ds/components/Field/Field";
import { Input } from "rift-ds/components/Input/Input";
import { Rating } from "rift-ds/components/Rating/Rating";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Textarea } from "rift-ds/components/Textarea/Textarea";
import {
  COMPONENT_SUBJECTS,
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_NAME_MAX,
  FEEDBACK_RATING_MAX,
  FEEDBACK_SUBJECTS_MAX,
  GENERAL_SUBJECT,
  TEMPLATE_SUBJECTS,
  isPlausibleEmail,
  type FeedbackKind,
} from "@/lib/site-feedback";
import styles from "./page.module.css";

const KIND_SEGMENTS = [
  { value: "feedback", label: "Feedback", icon: "rate_review" },
  { value: "request", label: "Request", icon: "add_circle" },
];

const SUBJECT_GROUPS = [
  { label: "General", options: [{ value: GENERAL_SUBJECT, label: "The site and docs" }] },
  { label: "Components", options: COMPONENT_SUBJECTS },
  { label: "Templates", options: TEMPLATE_SUBJECTS },
];

const MESSAGE_PROMPT: Record<FeedbackKind, { label: string; placeholder: string; helper: string }> = {
  feedback: {
    label: "Your feedback",
    placeholder: "What works, what doesn't, and what you expected instead.",
    helper: "Name the page, prop or theme if you can.",
  },
  request: {
    label: "Your request",
    placeholder: "A component, a prop, a template or a fix, and what you need it for.",
    helper: "Say what you're building, if it helps.",
  },
};

type Status = "idle" | "sending" | "sent" | "error";

const ERROR_COPY: Record<string, string> = {
  "rate-limited": "That is a lot of notes at once. Wait a few minutes and send it again.",
  unavailable: "Feedback can't be saved right now. Try again later, or post it on Discord.",
};

/**
 * The /feedback form: feedback or a request, any number of components and
 * templates picked from a type-to-filter list, an open message, and an
 * optional rating, name and email. It posts to /api/feedback, which checks every
 * field against the same lists and limits (`website/src/lib/site-feedback.ts`).
 */
export default function FeedbackForm({ discordUrl }: { discordUrl: string }) {
  const [kind, setKind] = useState<FeedbackKind>("feedback");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorText, setErrorText] = useState("");
  const [touched, setTouched] = useState(false);
  const [emailBlurred, setEmailBlurred] = useState(false);
  const [emailServerError, setEmailServerError] = useState("");

  const messageMissing = touched && !message.trim();
  const emailInvalid = email.trim() !== "" && !isPlausibleEmail(email.trim());
  /* The shape is checked once the field is left (or on send), never mid-word;
     whether the domain takes mail only the server can say. */
  const emailError =
    (emailInvalid && (emailBlurred || touched) ? "Check the email address." : "") || emailServerError;
  const tooManySubjects = subjects.length > FEEDBACK_SUBJECTS_MAX;

  const reset = () => {
    setSubjects([]);
    setMessage("");
    setRating(0);
    setName("");
    setEmail("");
    setEmailBlurred(false);
    setEmailServerError("");
    setTouched(false);
    setStatus("idle");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!message.trim() || emailInvalid || tooManySubjects) return;
    setStatus("sending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          subjects,
          message,
          ...(rating ? { rating } : {}),
          name,
          email,
          website: honeypot,
        }),
      });
      if (response.ok) {
        setStatus("sent");
        return;
      }
      const body = (await response.json().catch(() => ({}))) as { error?: string; field?: string };
      if (body.field === "email" && body.error) {
        setEmailServerError(body.error);
        setStatus("idle");
        return;
      }
      setErrorText(
        (body.error && ERROR_COPY[body.error]) ||
          (response.status === 400 && body.error) ||
          ERROR_COPY.unavailable,
      );
      setStatus("error");
    } catch {
      setErrorText(ERROR_COPY.unavailable);
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className={styles.form}>
        <Alert
          variant="positive"
          title="Thanks, it's in"
          description="Every note is read. Leave an email next time if you'd like a reply."
        />
        <div className={styles.actions}>
          <Button variant="secondary" label="Send another" onClick={reset} />
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <SegmentedControl
        segments={KIND_SEGMENTS}
        value={kind}
        onValueChange={(value) => setKind(value as FeedbackKind)}
        aria-label="What you're sending"
        fullWidth
      />

      <div className={styles.contactRow}>
        <Input
          label="Name"
          helperText="Optional"
          autoComplete="name"
          value={name}
          onValueChange={setName}
          maxLength={FEEDBACK_NAME_MAX}
        />
        <Input
          label="Email"
          type="email"
          helperText="Optional, for a reply"
          autoComplete="email"
          value={email}
          onValueChange={(value) => {
            setEmail(value);
            setEmailServerError("");
          }}
          onBlur={() => setEmailBlurred(true)}
          error={Boolean(emailError)}
          errorText={emailError || undefined}
        />
      </div>

      <Combobox
        multiple
        label="About"
        placeholder="Search components and templates"
        groups={SUBJECT_GROUPS}
        options={[]}
        value={subjects}
        onValueChange={(value) => setSubjects(Array.isArray(value) ? value : value ? [value] : [])}
        helperText={
          kind === "request"
            ? "Optional. Leave it empty when you're asking for something new."
            : "Optional. Pick as many as your note covers."
        }
        error={tooManySubjects}
        errorText={tooManySubjects ? `Pick up to ${FEEDBACK_SUBJECTS_MAX}.` : undefined}
        emptyMessage="Nothing matches. Name it in your message instead."
        clearable
      />

      <Textarea
        label={MESSAGE_PROMPT[kind].label}
        placeholder={MESSAGE_PROMPT[kind].placeholder}
        // The helper shares its row with the counter, so this field's spacing matches the rest.
        helperText={MESSAGE_PROMPT[kind].helper}
        value={message}
        onValueChange={setMessage}
        maxLength={FEEDBACK_MESSAGE_MAX}
        rows={6}
        resize="vertical"
        required
        error={messageMissing}
        errorText={messageMissing ? "Write a message." : undefined}
      />

      <Field group className={styles.ratingField} label="Your experience so far" helperText="Optional. Pick a star again to clear it.">
        <Rating
          label="Your experience so far"
          max={FEEDBACK_RATING_MAX}
          value={rating}
          onValueChange={setRating}
          allowClear
        />
      </Field>

      {/* The honeypot: hidden from people and from assistive technology. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </label>
      </div>

      {status === "error" && (
        <Alert
          variant="error"
          title="Not sent"
          description={
            <>
              {errorText}{" "}
              <a href={discordUrl} target="_blank" rel="noreferrer">
                Open Discord
              </a>
            </>
          }
        />
      )}

      <div className={styles.actions}>
        <Button
          type="submit"
          variant="primary"
          label={kind === "request" ? "Send request" : "Send feedback"}
          loading={status === "sending"}
        />
      </div>
    </form>
  );
}
