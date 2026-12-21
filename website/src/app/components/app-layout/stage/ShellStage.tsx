"use client";

/**
 * The stage itself: AppLayout filling the window in the layout asked for,
 * with the app's bar, and whichever of the two things a shell seats beside
 * its page: the chat (ChatLauncher, docked or floating, on the surface that
 * matches the layout) and a record's panel (Drawer with `layout="docked"`,
 * which AppLayout seats under the bar and before a docked chat). Nothing here
 * is drawn for the stage: it is the shell as an app mounts it, over a
 * scripted chat and placeholder records.
 */

import React from "react";
import { AppLayout } from "rift-ds/components/AppLayout/AppLayout";
import { AppToolbar } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { Button } from "rift-ds/components/Button/Button";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Panel } from "rift-ds/components/Panel/Panel";
import { ChatLauncher, ChatProvider, scriptChat, useChatWidget } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { APP_SHELL_CHAT_PLACEMENTS } from "@/lib/templateLayout";
import type { Stage } from "./stage";
import styles from "./stage.module.css";

const SECTIONS = [
  {
    category: "Work",
    items: [
      { key: "orders", icon: "receipt_long", label: "Orders" },
      { key: "customers", icon: "group", label: "Customers" },
      { key: "reports", icon: "analytics", label: "Reports" },
    ],
  },
  { category: "Account", items: [{ key: "settings", icon: "settings", label: "Settings" }] },
];

const ORDERS = [
  { id: "Order 10482", who: "Northwind", state: "Ready to ship" },
  { id: "Order 10481", who: "Fabrikam", state: "Awaiting payment" },
  { id: "Order 10480", who: "Contoso", state: "Shipped" },
];

/* The surface a docked chat takes in each layout: the flush and inset docks are their shell's twin, and a floating shell keeps the raised card. */
const SURFACE = { flush: "flush", inset: "inset", floating: "raised" } as const;

const STARTERS = [{ id: "late", label: "Which orders are late?" }];
const REPLY = "Order 10481 is the only one waiting: Fabrikam has not paid yet.";

/** Opens the chat once, since the stage shows it open. */
function OpenChat() {
  const { setOpen } = useChatWidget();
  React.useEffect(() => {
    setOpen(true);
  }, [setOpen]);
  return null;
}

export default function ShellStage({ layout, chat, panel }: Stage) {
  const [open, setOpen] = React.useState(panel);
  const transport = React.useMemo(() => scriptChat().user(STARTERS[0].label).assistant(REPLY).fallback(REPLY).transport(), []);
  return (
    <div className={styles.stage}>
      <AppLayout
        /* The page is this shell: the site's body stands down and the shell recipe makes the chat's room (globals.css, data-page-shell). */
        data-page-shell=""
        theme="inherit"
        layout={layout}
        width="full"
        height="viewport"
        sections={SECTIONS}
        profile={{ name: "Avery", email: "avery@example.com" }}
        activeKey="orders"
        /* With a panel and a docked chat both open, an app folds its rail: the three then sit side by side at 1440px. */
        defaultExpanded={!(panel && chat === "docked")}
        logoText="Northlight"
        toolbar={<AppToolbar leading={<Breadcrumb items={[{ label: "Work", href: "#" }, { label: "Orders" }]} />} onSearch={() => {}} actions={[{ id: "help", icon: "help", label: "Help" }]} />}
      >
        <div className={styles.page}>
          <h1 className={styles.title}>Orders</h1>
          <div className={styles.rows}>
            {ORDERS.map((order) => (
              <Panel key={order.id} bordered>
                <div className={styles.row}>
                  <div>
                    <p className={styles.rowTitle}>{order.id}</p>
                    <p className={styles.rowHint}>
                      {order.who}, {order.state.toLowerCase()}
                    </p>
                  </div>
                  <Button variant="secondary" size="compact" label="Open" onClick={() => setOpen(true)} />
                </div>
              </Panel>
            ))}
          </div>
        </div>
        <Drawer
          open={open}
          onOpenChange={setOpen}
          layout="docked"
          title="Order 10482"
          description="Ready to ship"
          actions={<IconButton size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label="Open the full page" />}
        >
          <DescriptionList
            items={[
              { term: "Customer", details: "Northwind" },
              { term: "Placed", details: "Mon, Oct 12" },
              { term: "Items", details: "12 trail signs" },
              { term: "Total", details: "$1,840.00" },
            ]}
          />
        </Drawer>
      </AppLayout>
      {chat !== "none" && (
        <ChatProvider transport={transport} followups={false} feedback={false} placements={APP_SHELL_CHAT_PLACEMENTS} defaultPlacement={chat === "floating" ? "floating" : "right"}>
          <OpenChat />
          <ChatLauncher fab={false} label="Northlight AI" surface={SURFACE[layout]} widget={{ title: "Northlight AI", starters: STARTERS, welcomeDescription: "Ask about the orders on this page." }} />
        </ChatProvider>
      )}
    </div>
  );
}
