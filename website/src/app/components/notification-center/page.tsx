"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import {
  NotificationCenter,
  NotificationItem,
} from "rift-ds/components/NotificationCenter/NotificationCenter";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Button } from "rift-ds/components/Button/Button";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { InstitutionMark } from "@/components/templates/InstitutionMarks/InstitutionMarks";
import { PORTRAITS } from "@/lib/attachment-demo";


type Demo = {
  id: string;
  tab: "mentions" | "system";
  unread: boolean;
  title: string;
  time: string;
  media: string | React.ReactNode;
  body: string;
  /** The row's actions, written once: drawn as its buttons, the first the lead, and repeated in its options menu. */
  actions?: { label: string; icon: string }[];
};

const demoItems: Demo[] = [
  {
    id: "n1",
    tab: "mentions",
    unread: true,
    title: "Livia mentioned you",
    time: "2m",
    media: <Avatar name="Livia Saris" size="sm" />,
    body: "Can you review the new empty state before we ship the dashboard? The illustration is in, but the copy still reads like a placeholder and the button has no label yet.",
    actions: [{ label: "Reply", icon: "reply" }, { label: "View thread", icon: "forum" }],
  },
  {
    id: "n2",
    tab: "system",
    unread: true,
    title: "Workspace backup is ready",
    time: "18m",
    media: "cloud_done",
    body: "The nightly backup finished and is ready to download.",
    actions: [{ label: "Download", icon: "download" }],
  },
  {
    id: "n5",
    tab: "mentions",
    unread: true,
    title: "Maya shared the Q3 budget review and the vendor comparison sheet with you",
    time: "34m",
    media: <Avatar name="Maya Okafor" src={PORTRAITS.woman} size="sm" />,
    body: "Both are ready for your comments before Thursday’s planning meeting.",
    actions: [{ label: "Open file", icon: "open_in_new" }, { label: "Reply", icon: "reply" }],
  },
  {
    id: "n6",
    tab: "system",
    unread: false,
    title: "Payment received",
    time: "52m",
    media: <InstitutionMark id="regal" decorative className={styles.bankMark} />,
    body: "Regal Bank of Canada deposited $1,240.00 into your chequing account.",
    actions: [{ label: "View receipt", icon: "receipt_long" }],
  },
  {
    id: "n3",
    tab: "mentions",
    unread: false,
    title: "You joined the design project",
    time: "1h",
    media: <Avatar name="Maria Lubin" size="sm" />,
    body: "Maria added you as an editor, so every file is now open to you.",
  },
  {
    id: "n4",
    tab: "system",
    unread: false,
    title: "Preview deployment failed for the notification preferences branch",
    time: "Sat",
    media: "error",
    body: "The build stopped while validating the application routes. Two pages import a module that no longer exists, so nothing was published and the last good preview is still live.",
    actions: [{ label: "Retry", icon: "refresh" }, { label: "View logs", icon: "article" }],
  },
  {
    id: "n7",
    tab: "system",
    unread: false,
    title: "Your export is ready",
    time: "Fri",
    media: "table_view",
    body: "The October transactions were exported as a spreadsheet.",
    actions: [{ label: "Download", icon: "download" }],
  },
  {
    id: "n8",
    tab: "mentions",
    unread: false,
    title: "Ann requested your review",
    time: "Thu",
    media: <Avatar name="Ann Press" size="sm" />,
    body: "The pull request updates the notification preferences flow.",
  },
];

/** How long the demo's inbox takes to arrive. */
const FAKE_LATENCY = 1200;

function InboxDemo() {
  const [items, setItems] = React.useState(demoItems);
  const [tab, setTab] = React.useState("all");
  // The inbox arrives a beat after the page, as a fetched one would, so the
  // placeholder rows show; Reload in the options menu plays it again.
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setLoading(false), FAKE_LATENCY);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const setRead = (id: string, read: boolean) =>
    setItems((current) => current.map((other) => (other.id === id ? { ...other, unread: !read } : other)));

  const visible = tab === "all" ? items : items.filter((item) => item.tab === tab);
  const unread = items.filter((item) => item.unread).length;

  return (
    <div className={styles.demoColumn}>
      <NotificationCenter
        unreadCount={unread}
        onMarkAllRead={() =>
          setItems((current) => current.map((item) => ({ ...item, unread: false })))
        }
        tabs={[
          { label: "All", value: "all", count: items.length },
          {
            label: "Mentions",
            value: "mentions",
            count: items.filter((item) => item.tab === "mentions").length,
          },
          {
            label: "System",
            value: "system",
            count: items.filter((item) => item.tab === "system").length,
          },
        ]}
        value={tab}
        onValueChange={setTab}
        onMarkAllUnread={() =>
          setItems((current) => current.map((item) => ({ ...item, unread: true })))
        }
        onClearAll={() => setItems([])}
        loading={loading}
        menuItems={[{ label: "Reload", icon: "refresh", onClick: () => setLoading(true) }]}
        seeAllHref="/blocks/notifications"
      >
        {visible.map((item) => (
          <NotificationItem
            key={item.id}
            title={item.title}
            time={item.time}
            unread={item.unread}
            media={item.media}
            actions={item.actions?.map((action, index) => (
              <Button
                key={action.label}
                variant={index === 0 ? "primary" : "secondary"}
                tone="neutral"
                size="compact"
                iconLeft={action.icon}
                label={action.label}
              />
            ))}
            menuItems={item.actions?.map((action) => ({ label: action.label, icon: action.icon }))}
            onSelect={() => setRead(item.id, true)}
            onMarkRead={() => setRead(item.id, true)}
            onMarkUnread={() => setRead(item.id, false)}
            onDismiss={() => setItems((current) => current.filter((other) => other.id !== item.id))}
          >
            {item.body}
          </NotificationItem>
        ))}
      </NotificationCenter>
    </div>
  );
}

export default function NotificationCenterPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Notification centre</h1>
        <PageLinks storybookPath="/?path=/docs/components-notificationcenter--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Everything that happened while you were away
        </p>
        <p className={styles.introBody}>
          Toast interrupts, this accumulates. A header with the unread
          count and an options menu, optional filter tabs with counts, a
          scrolling list of notification items that open, dismiss and
          carry their own actions, and a See all link to the full page.
          Filtering stays with you: swap the children when the tab
          changes.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A working inbox" />
        <p className={styles.demoText}>
          Up to six rows show at full height; from the seventh on the list
          keeps that height and scrolls. Set <code>maxHeight</code>, such as <code>50dvh</code>, to
          stop it sooner when rows are tall, and <code>attention</code> on a tab whose count is waiting on
          the reader. The inbox holds
          placeholder rows while it loads, and Reload in
          the header’s menu plays that again. The tabs filter and the
          counts follow the data. Open a row to
          read it. Each row’s options menu, which takes the place of the
          time on hover, marks it read or unread, repeats its actions and
          dismisses it, the row folding shut as it goes, and the header’s menu marks every row read or
          unread or clears the lot; See all goes to the
          notifications block, the full page. Unread items carry an
          emphasised title and an info coloured dot, never the action
          colour.
        </p>
        <InboxDemo />
      </section>

      <section className={styles.section}>
        <SectionTitle title="Items" />
        <p className={styles.demoText}>
          An item takes a Material Symbol name or any element as its
          leading visual, a right aligned time, supporting copy, and a
          row of compact buttons when the notification can be acted on.
          A named icon is drawn on a tile, so no mark stands bare beside
          an avatar, and the buttons take one of three forms: the
          primary, the neutral primary or the neutral secondary.
        </p>
        <div className={styles.demoColumn}>
          <NotificationCenter title="Item anatomy">
            <NotificationItem
              title="Deployment finished"
              time="2m"
              unread
              media="rocket_launch"
              actions={
                <Button variant="primary" tone="neutral" size="compact" iconLeft="open_in_new" label="View site" />
              }
            >
              The site is live on production.
            </NotificationItem>
            <NotificationItem
              title="Ann requested your review"
              time="Mon"
              media={<Avatar name="Ann Press" size="sm" />}
            >
              The pull request updates the notification preferences flow.
            </NotificationItem>
            <NotificationItem title="Security check completed" time="Sun" media="verified_user">
              No exposed credentials or vulnerable dependencies were found.
            </NotificationItem>
          </NotificationCenter>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Round marks" />
        <p className={styles.demoText}>
          Every avatar and icon tile in the rows is a true circle, whatever
          radius the theme gives a mark. Set roundMarks to false and they
          take the theme’s radius, as here. It is the prop Table and
          DataTable carry, on by default in this panel.
        </p>
        <div className={styles.demoColumn}>
          <NotificationCenter title="Theme radius" roundMarks={false}>
            <NotificationItem
              title="Ann requested your review"
              time="Mon"
              unread
              media={<Avatar name="Ann Press" size="sm" />}
            >
              The pull request updates the notification preferences flow.
            </NotificationItem>
            <NotificationItem title="Security check completed" time="Sun" media="verified_user">
              No exposed credentials or vulnerable dependencies were found.
            </NotificationItem>
          </NotificationCenter>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Empty" />
        <p className={styles.demoText}>
          With nothing to show, the built in empty state keeps the panel
          from reading as broken. Pass your own through the emptyState
          prop when the moment needs different words.
        </p>
        <div className={styles.demoColumn}>
          <NotificationCenter />
        </div>
      </section>

      <ComponentInstallStrip slug="notification-center" />
    </div>
  );
}
