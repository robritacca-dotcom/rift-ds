"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { ActionCard, type ActionCardStatus } from "rift-ds/components/ActionCard/ActionCard";
import { Button } from "rift-ds/components/Button/Button";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/* Demo data: Fernway Trails is a fictional walking club, and every walk and
   booking named below is invented set dressing. */

function Lifecycle() {
  const [status, setStatus] = React.useState<ActionCardStatus>("proposed");
  return (
    <div className={styles.cardStage}>
      <ActionCard
        title="Close bookings: 8 walks"
        detail="Left as they are: 2 already full"
        icon="event_busy"
        receipt="8 walks closed to bookings"
        status={status}
        onConfirm={() => setStatus("confirmed")}
        onDismiss={() => setStatus("dismissed")}
        onUndo={() => setStatus("undone")}
      />
      {status !== "proposed" && (
        <Button variant="tertiary" size="compact" label="Propose it again" iconLeft="refresh" onClick={() => setStatus("proposed")} />
      )}
    </div>
  );
}

const WALK_STEPS = [
  { title: "Close bookings for 3 walks", facts: [{ label: "Status", value: "Open → Closed" }] },
  { title: "Email 41 walkers", facts: [{ label: "Sent to", value: "Everyone booked" }, { label: "Left alone", value: "2 on the waitlist" }] },
];

export default function ActionCardPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Action card</h1>
        <PageLinks storybookPath="/?path=/docs/components-actioncard--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A change the reader confirms</p>
        <p className={styles.introBody}>
          Action card is how an assistant asks before it changes anything.
          It says what the change does and what it leaves alone, and
          waits for Allow once. Its answers are worded as the permission
          they give, the same words the Permissions page uses. The card never makes the change: the host
          does, through the same action its own buttons use, then the
          card keeps the record of what happened, with Undo while it can
          be reversed.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Propose, confirm, undo" />
        <p className={styles.demoText}>
          Allow it once and the card keeps its shape: it says what was done,
          announced to a screen reader as a status, keeps any facts under
          it, and its foot reads Allowed once, with Undo beside it while the
          change can be reversed. The icon stays at the top end in every
          state, and every action sits in the foot. Don’t allow it and the card says
          so, in one row. The host owns the status: onConfirm makes
          the change and sets it to confirmed, onUndo reverses it.
        </p>
        <Lifecycle />
      </section>

      <section className={styles.section}>
        <SectionTitle title="A change that takes something away" />
        <p className={styles.demoText}>
          Set tone to destructive and Allow once takes the destructive colour, for a
          cancellation or a refund. The other button reads Don’t allow, never
          Cancel, which beside a cancellation would read as the action
          itself.
        </p>
        <div className={styles.cardStage}>
          <ActionCard title="Cancel bookings: 14 bookings" detail="Left as they are: 3 already cancelled" icon="cancel" tone="destructive" />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Records" />
        <p className={styles.demoText}>
          Once the reader has answered, the card is the thread&apos;s
          record of it: what was done, or that nothing changed, or that
          it was reversed. Where a change needs the reader&apos;s permission, the
          card asks for it, and allowing it is the confirm. Where the reader&apos;s own settings stop a change,
          the blocked card says so, and leads to those settings.
        </p>
        <div className={styles.cardStage}>
          <ActionCard title="Close bookings: 8 walks" receipt="8 walks closed to bookings" icon="event_busy" status="confirmed" onUndo={() => {}} />
          <ActionCard title="Close bookings: 8 walks" icon="event_busy" status="dismissed" />
          <ActionCard title="Close bookings: 8 walks" icon="event_busy" status="undone" />
          <ActionCard title="Allow the assistant to close 3 bookings?" detail="Always allow stops it asking for Close bookings." icon="event_busy" onAlwaysAllow={() => {}} />
          <ActionCard title="Close bookings is blocked" detail="Nothing has changed. You can allow it on the Permissions page." icon="event_busy" status="blocked" actions={<Button variant="secondary" tone="neutral" size="compact" iconLeft="shield_person" label="Open Permissions" />} />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="With its facts" />
        <p className={styles.demoText}>
          Give the card facts and the reader confirms with the numbers in
          front of them: a line each, label beside value. Confirmed, the
          card keeps them under the receipt, over the foot where Allow once
          was, so the proposal and its record share one shape. Write the facts for the state the card is in.
        </p>
        <div className={styles.cardStage}>
          <ActionCard
            title="Close bookings: 8 walks"
            detail="Their waitlists are kept."
            icon="event_busy"
            tone="destructive"
            facts={[
              { label: "Status", value: "Open 6 · Nearly full 2 → Closed 8" },
              { label: "Booked", value: "41 walkers" },
              { label: "Left alone", value: "3 already full" },
            ]}
          />
          <ActionCard
            title="Close bookings: 8 walks"
            receipt="8 walks closed to bookings"
            icon="event_busy"
            status="confirmed"
            onUndo={() => {}}
            facts={[
              { label: "Status", value: "Open 6 · Nearly full 2 → Closed 8" },
              { label: "Booked", value: "41 walkers" },
            ]}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Several changes" />
        <p className={styles.demoText}>
          Give the card steps when changes are made together, in order: a
          numbered section for each, one answer for all of them, and one Undo.
          Where one of them is blocked, mark that step and none is made.
        </p>
        <div className={styles.cardStage}>
          <ActionCard title="Allow the assistant to make these 2 changes?" detail="Always allow stops it asking for Close bookings and Email walkers." icon="playlist_play" steps={WALK_STEPS} onAlwaysAllow={() => {}} />
          <ActionCard title="1 of these 2 changes is blocked" detail="Nothing has changed. You can allow Email walkers on the Permissions page." icon="shield_person" status="blocked" steps={[WALK_STEPS[0], { title: WALK_STEPS[1].title, blocked: true }]} actions={<Button variant="secondary" tone="neutral" size="compact" iconLeft="shield_person" label="Open Permissions" />} />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="More actions" />
        <p className={styles.demoText}>
          Give the card actions and your own buttons join its foot, after
          the answers or after the read-out, and always before Undo,
          which is last. The primary always comes first. Use it for a way
          to the page a change landed on, so the card never needs a second
          card beside it for one more button.
        </p>
        <div className={styles.cardStage}>
          <ActionCard
            title="Close bookings: 8 walks"
            receipt="8 walks closed to bookings"
            icon="event_busy"
            status="confirmed"
            onUndo={() => {}}
            facts={[{ label: "Status", value: "Open 6 · Nearly full 2 → Closed 8" }]}
            actions={<Button variant="primary" size="compact" iconLeft="arrow_forward" label="Go to Walks" />}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Icons on the answers" />
        <p className={styles.demoText}>
          The three answers wear the icons the Permissions page gives its
          settings, with nothing to pass: a check on Allow once, a double
          check on Always allow and a block sign on Don’t allow. A card
          whose answers are other words names its own with confirmIcon and
          dismissIcon, or passes null for a button with no icon. The
          read-out a decision leaves takes confirmedIcon the same way. The
          icons show where the card has room for three of them: in a
          narrower card, a docked chat at its resting width included, the
          words alone answer.
        </p>
        <div className={styles.wideCardStage}>
          <ActionCard title="Allow the assistant to close 3 bookings?" icon="event_busy" onAlwaysAllow={() => {}} />
          <ActionCard title="Send this note to the walk leaders?" detail="“Saturday’s walk starts at nine.”" icon="mail" confirmLabel="Send" confirmIcon="send" dismissLabel="Don’t send" dismissIcon="close" />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="As a row" />
        <p className={styles.demoText}>
          Set layout to row and a confirmed card is one row, the height of
          a card&apos;s header: a check, what was done, and its actions at
          the row&apos;s end. It is for something done that moved no record
          and needs no reading, such as a page the assistant opened or a
          setting it changed. Its words take a second line on a narrow
          screen, never an ellipsis, and several rows from one request
          stack.
        </p>
        <div className={styles.cardStage}>
          <ActionCard
            layout="row"
            status="confirmed"
            title="Navigated to Walks"
            actions={<Button variant="tertiary" tone="neutral" size="compact" iconLeft="arrow_back" label="Return" />}
          />
          <ActionCard
            layout="row"
            status="confirmed"
            title="Density changed to Compact"
            actions={<Button variant="tertiary" tone="neutral" size="compact" iconLeft="undo" label="Undo" />}
          />
        </div>
      </section>

      <ComponentInstallStrip slug="action-card" />
    </div>
  );
}
