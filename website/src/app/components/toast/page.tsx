"use client";

import React, { useState } from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Toast, ToastProvider, useToast } from "rift-ds/components/Toast/Toast";
import { Button } from "rift-ds/components/Button/Button";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/**
 * A static example toast whose dismiss button works: the standalone Toast
 * renders its button only when given `onDismiss`, so the example holds its
 * own shown state and offers it back once dismissed.
 */
function DemoToast(props: React.ComponentProps<typeof Toast>) {
  const [shown, setShown] = useState(true);
  if (!shown) {
    return <Button label="Show again" variant="tertiary" onClick={() => setShown(true)} />;
  }
  return <Toast {...props} onDismiss={props.dismissible === false ? undefined : () => setShown(false)} />;
}

function ToastTriggers() {
  const { toast } = useToast();

  return (
    <div className={styles.variantRow}>
      <Button
        label="Info toast"
        variant="secondary"
        onClick={() =>
          toast({
            variant: "info",
            title: "Information",
            description: "This is an informational notification.",
          })
        }
      />
      <Button
        label="Success toast"
        variant="secondary"
        onClick={() =>
          toast({
            variant: "positive",
            title: "Saved",
            description: "Your changes have been saved.",
          })
        }
      />
      <Button
        label="Warning toast"
        variant="secondary"
        onClick={() =>
          toast({
            variant: "warning",
            title: "Warning",
            description: "This action may have consequences.",
          })
        }
      />
      <Button
        label="Error toast"
        variant="secondary"
        tone="destructive"
        onClick={() =>
          toast({
            variant: "error",
            title: "Error",
            description: "Something went wrong. Please try again.",
          })
        }
      />
      <Button
        label="Neutral toast"
        variant="tertiary"
        onClick={() =>
          toast({
            variant: "neutral",
            title: "Note",
            description: "This is a neutral notification.",
          })
        }
      />
    </div>
  );
}

export default function ToastPage() {
  return (
    <ToastProvider position="bottom-right">
        <div className={styles.dsContent}>
          <PageBreadcrumb />
          <div className={`${styles.pageHeader} animate-in`}>
            <h1 className={styles.pageTitle}>Toast</h1>
            <PageLinks
              storybookPath="/?path=/docs/components-toast--docs"
            />
          </div>

          <div className={`${styles.introSection} animate-in animate-delay-1`}>
            <p className={styles.subDisplay}>
              Temporary feedback notifications
            </p>
            <p className={styles.introBody}>
              Non-intrusive notifications that appear briefly and dismiss automatically. Supports the same status variants as Alert, stacks multiple toasts, and pauses the auto-dismiss timer on hover. With <code>holdWhileAway</code>, the timer also holds while the page is hidden or another window has focus, for a toast about something that happened while the reader looked elsewhere.
            </p>
          </div>

          {/* Variants */}
          <section className={styles.section}>
            <SectionTitle title="Variants" />
            <div className={styles.variantStack}>
              <div className={styles.toastDemo}>
                <DemoToast variant="info" title="Information" description="This is an informational notification." />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="positive" title="Success" description="Your changes have been saved." />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="warning" title="Warning" description="This action may have consequences." />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="error" title="Error" description="Something went wrong." />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="neutral" title="Note" description="This is a neutral notification." />
              </div>
            </div>
          </section>

          {/* States */}
          <section className={styles.section}>
            <SectionTitle title="States" />
            <div className={styles.variantStack}>
              <div className={styles.toastDemo}>
                <DemoToast variant="positive" title="Title only" />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="warning" description="Description only: your session will expire soon." />
              </div>
              <div className={styles.toastDemo}>
                <DemoToast variant="info" title="Non-dismissible" description="Processing your request." dismissible={false} />
              </div>
            </div>
          </section>

          {/* Interactive */}
          <section className={styles.section}>
            <SectionTitle title="Interactive" />
            <ToastTriggers />
          </section>

          {/* Outside a provider */}
          <section className={styles.section}>
            <SectionTitle title="Outside a provider" />
            <p className={styles.sectionBody}>
              <code>useToast</code> needs a <code>ToastProvider</code> above it and throws without one. A component that may render where there is none, such as one shared with a page outside the provider, or a page a framework renders without its root layout, calls <code>useOptionalToast</code> from the same module. It returns the same API, or null when no provider surrounds it, so the call is guarded: <code>useOptionalToast()?.toast(...)</code>.
            </p>
          </section>

          <ComponentInstallStrip slug="toast" />
        </div>

    </ToastProvider>
  );
}
