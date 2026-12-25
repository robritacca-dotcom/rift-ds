"use client";

import React, { useState } from "react";
import { trailCrumbs, useTrail } from "rift-ds/behaviors/useTrail";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Button } from "rift-ds/components/Button/Button";
import { Input } from "rift-ds/components/Input/Input";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import { ShellPermutations } from "../app-layout/ShellPermutations";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


type OpenKey =
  | "default"
  | "mark"
  | "left"
  | "top"
  | "bottom"
  | "filters"
  | "small"
  | "large"
  | "long"
  | "locked"
  | "floating"
  | "detail"
  | null;

/* A crumb is a link to its record; pressed plainly, it steps into it in the panel. */
const TrailStepContext = React.createContext<(href: string) => void>(() => {});
function TrailLink({ href, onClick, ...rest }: React.ComponentPropsWithRef<"a"> & { href: string }) {
  const into = React.useContext(TrailStepContext);
  return (
    <a
      {...rest}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        into(href);
      }}
    />
  );
}

const trailRecords: Record<string, { title: string; next?: string }> = {
  "#northwind": { title: "Northwind", next: "#order-10482" },
  "#order-10482": { title: "Order 10482" },
};

const detailRows = ["Northwind order", "Contoso renewal", "Fabrikam refund"];

export default function DrawerPage() {
  const [open, setOpen] = useState<OpenKey>(null);
  const [detailRow, setDetailRow] = useState(detailRows[0]);
  /* The trail demo: a client, then one of its orders, each a link that opens in the panel. */
  const trail = useTrail<string>();
  const trailTip = trailRecords[trail.current ?? "#northwind"];
  const close = () => setOpen(null);
  const isOpen = (key: OpenKey) => open === key;

  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Drawer</h1>
        <PageLinks storybookPath="/?path=/docs/components-drawer--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A panel anchored to an edge</p>
        <p className={styles.introBody}>
          By default Drawer shares Dialog’s modal contract (focus trap,
          focus restore, scroll lock, ESC and scrim dismissal) but slides in
          from a viewport edge instead of scaling from the centre. That
          makes it the right home for filter panels, detail views, and
          mobile navigation, where keeping the page visible behind the panel
          is part of the point. With <code>modal=&#123;false&#125;</code> it
          gives up the scrim and the trap and rests beside a page that stays
          live.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <p className={styles.demoCaption}>
          Right-anchored, 420px wide. The body scrolls on its own so the
          header stays pinned.
        </p>
        <div className={styles.demoRow}>
          <Button
            label="Open drawer"
            variant="secondary"
            onClick={() => setOpen("default")}
          />
        </div>
        <Drawer
          open={isOpen("default")}
          onOpenChange={close}
          title="Order details"
          description="Everything about order #10482."
        >
          <p style={{ margin: 0 }}>
            Any content can live in the drawer body: forms, lists, or other
            components.
          </p>
        </Drawer>
      </section>

      {/* With a mark */}
      <section className={styles.section}>
        <SectionTitle title="With a mark" />
        <p className={styles.demoCaption}>
          A logo or an avatar stands before the title, with the description
          under the title.
        </p>
        <div className={styles.demoRow}>
          <Button label="Open customer" variant="secondary" onClick={() => setOpen("mark")} />
        </div>
        <Drawer
          open={isOpen("mark")}
          onOpenChange={close}
          media={<Avatar name="Northwind" size="lg" />}
          title="Northwind"
          description="Wholesale, customer since 2024"
        >
          <p style={{ margin: 0 }}>Six orders this year.</p>
        </Drawer>
      </section>

      {/* Sides */}
      <section className={styles.section}>
        <SectionTitle title="Sides" />
        <p className={styles.demoCaption}>
          Side drawers are sized in pixels; top and bottom drawers are sized
          as a fraction of viewport height.
        </p>
        <div className={styles.demoRow}>
          <Button label="From left" variant="secondary" onClick={() => setOpen("left")} />
          <Button label="From top" variant="secondary" onClick={() => setOpen("top")} />
          <Button
            label="From bottom"
            variant="secondary"
            onClick={() => setOpen("bottom")}
          />
        </div>

        <Drawer open={isOpen("left")} onOpenChange={close} side="left" title="Navigation">
          <p style={{ margin: 0 }}>
            A left-anchored drawer is the familiar mobile navigation pattern.
          </p>
        </Drawer>
        <Drawer open={isOpen("top")} onOpenChange={close} side="top" title="Announcement">
          <p style={{ margin: 0 }}>Top drawers suit banners and global notices.</p>
        </Drawer>
        <Drawer
          open={isOpen("bottom")}
          onOpenChange={close}
          side="bottom"
          title="Quick actions"
        >
          <p style={{ margin: 0 }}>A bottom sheet keeps actions within thumb reach.</p>
        </Drawer>
      </section>

      {/* With a footer */}
      <section className={styles.section}>
        <SectionTitle title="With a footer" />
        <p className={styles.demoCaption}>
          The footer right-aligns your Buttons and stays pinned while the
          body scrolls, the standard shape for a filter panel.
        </p>
        <div className={styles.demoRow}>
          <Button
            label="Open filters"
            variant="secondary"
            onClick={() => setOpen("filters")}
          />
        </div>
        <Drawer
          open={isOpen("filters")}
          onOpenChange={close}
          title="Filters"
          description="Narrow the results list."
          footer={
            <>
              <Button label="Reset" variant="secondary" onClick={close} />
              <Button label="Apply" variant="primary" onClick={close} />
            </>
          }
        >
          <div className={styles.demoFormStack}>
            <Input label="Search" placeholder="Keyword…" />
            <Checkbox label="In stock only" />
            <Checkbox label="On sale" />
            <Checkbox label="Free shipping" />
          </div>
        </Drawer>
      </section>

      {/* Sizes */}
      <section className={styles.section}>
        <SectionTitle title="Sizes" />
        <p className={styles.demoCaption}>
          sm 320px · md 420px (default) · lg 560px. Side drawers go
          full-width below 480px.
        </p>
        <div className={styles.demoRow}>
          <Button label="Small" variant="secondary" onClick={() => setOpen("small")} />
          <Button label="Large" variant="secondary" onClick={() => setOpen("large")} />
        </div>
        <Drawer open={isOpen("small")} onOpenChange={close} size="sm" title="Small drawer">
          <p style={{ margin: 0 }}>320px: enough for a compact detail panel.</p>
        </Drawer>
        <Drawer open={isOpen("large")} onOpenChange={close} size="lg" title="Large drawer">
          <p style={{ margin: 0 }}>560px: room for forms or side-by-side content.</p>
        </Drawer>
      </section>

      {/* Scrolling body */}
      <section className={styles.section}>
        <SectionTitle title="Scrolling body" />
        <div className={styles.demoRow}>
          <Button
            label="Open activity log"
            variant="secondary"
            onClick={() => setOpen("long")}
          />
        </div>
        <Drawer
          open={isOpen("long")}
          onOpenChange={close}
          title="Activity log"
          footer={<Button label="Close" variant="secondary" onClick={close} />}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {Array.from({ length: 30 }, (_, i) => (
              <p key={i} style={{ margin: 0 }}>
                Event {i + 1}: the body scrolls while the header and footer stay put.
              </p>
            ))}
          </div>
        </Drawer>
      </section>

      {/* Non-dismissible */}
      <section className={styles.section}>
        <SectionTitle title="Non-dismissible" />
        <p className={styles.demoCaption}>
          With <code>dismissible=&#123;false&#125;</code>, ESC and the scrim
          stop working and the close button is hidden: a footer action
          becomes the only way out. Use it sparingly.
        </p>
        <div className={styles.demoRow}>
          <Button
            label="Open locked drawer"
            variant="secondary"
            onClick={() => setOpen("locked")}
          />
        </div>
        <Drawer
          open={isOpen("locked")}
          onOpenChange={close}
          title="Finish setup"
          description="Complete these steps before continuing."
          dismissible={false}
          footer={<Button label="Done" variant="primary" onClick={close} />}
        >
          <p style={{ margin: 0 }}>
            The footer action is the only way to close this drawer.
          </p>
        </Drawer>
      </section>

      {/* Floating */}
      <section className={styles.section}>
        <SectionTitle title="Floating" />
        <p className={styles.demoCaption}>
          With <code>layout=&quot;floating&quot;</code> the panel is held off
          every edge as a raised, rounded card, the edge of the floating app
          shell. It is still modal unless you say otherwise.
        </p>
        <div className={styles.demoRow}>
          <Button
            label="Open floating drawer"
            variant="secondary"
            onClick={() => setOpen("floating")}
          />
        </div>
        <Drawer
          open={isOpen("floating")}
          onOpenChange={close}
          layout="floating"
          title="Order details"
          description="Everything about order #10482."
        >
          <p style={{ margin: 0 }}>The same drawer, held off the edge.</p>
        </Drawer>
      </section>

      {/* Beside a live page */}
      <section className={styles.section}>
        <SectionTitle title="Beside a live page" />
        <p className={styles.demoCaption}>
          With <code>modal=&#123;false&#125;</code> there is no scrim and no
          focus trap, and the page beside the panel stays live: choose
          another row and the panel follows it. Escape and the close button
          still close it; a press outside never does.
        </p>
        <div className={styles.demoRow}>
          {detailRows.map((row) => (
            <Button
              key={row}
              label={row}
              variant="secondary"
              onClick={() => {
                setDetailRow(row);
                setOpen("detail");
              }}
            />
          ))}
        </div>
        <Drawer
          open={isOpen("detail")}
          onOpenChange={close}
          modal={false}
          layout="floating"
          size="sm"
          title={detailRow}
          description="The list beside this panel stays live."
        >
          <p style={{ margin: 0 }}>
            Choose another row to follow it here, or press Escape to close.
          </p>
        </Drawer>
      </section>

      {/* A trail through the panel */}
      <section className={styles.section}>
        <SectionTitle title="Docked in an app shell" />
        <p className={styles.demoCaption}>
          With <code>layout=&quot;docked&quot;</code> the panel is part of the
          app shell. Render it inside an AppLayout and it takes the seat the
          shell keeps at the far end of the page, under the bar and before a
          docked chat, so the page gives it room and nothing is covered. The page
          and the rail stay live beside it, Escape and the close button give
          the room back, and focus returns to what opened it. On a phone it is
          a page of its own over the whole screen. A chat that follows the
          reader names the panel by its title while it is open. Its
          header takes <code>actions</code>, such as a button that opens the
          record&apos;s full page. Outside a shell it falls back to the
          floating form.
        </p>
        <ShellPermutations
          views={[
            { value: "panel", label: "Panel", chat: "none", panel: true },
            { value: "both", label: "Panel and chat", chat: "docked", panel: true },
          ]}
          title="A docked panel in the app shell"
          viewsLabel="Beside the page"
        />
      </section>

      <section className={styles.section}>
        <SectionTitle title="A trail through the panel" />
        <p className={styles.demoCaption}>
          When a panel&apos;s content links on to more content, <code>breadcrumb</code> draws
          the way the reader came at the start of the header&apos;s row of buttons, ending on what is in view. A crumb steps
          back, through <code>linkComponent</code>, so the host decides that a link opens in
          the panel. A trail of one draws nothing. <code>useTrail</code>, from{" "}
          <code>rift-ds/behaviors/useTrail</code>, keeps the trail: <code>open</code> starts
          it from the page, <code>into</code> adds a step or cuts back to one it holds, and{" "}
          <code>trailCrumbs</code> writes it as the breadcrumb.
        </p>
        <div className={styles.demoRow}>
          <Button label="Northwind" variant="secondary" onClick={() => trail.open("#northwind")} />
        </div>
        <TrailStepContext.Provider value={trail.into}>
        <Drawer
          open={trail.current !== null}
          onOpenChange={(next) => !next && trail.close()}
          modal={false}
          layout="floating"
          size="sm"
          title={trailTip.title}
          breadcrumb={trailCrumbs(trail.trail, { label: (href) => trailRecords[href].title, href: (href) => href })}
          linkComponent={TrailLink}
        >
          {trailTip.next ? (
            <Button label={trailRecords[trailTip.next].title} variant="secondary" onClick={() => trail.into(trailTip.next!)} />
          ) : (
            <p style={{ margin: 0 }}>The trail above leads back.</p>
          )}
        </Drawer>
        </TrailStepContext.Provider>
      </section>

      <ComponentInstallStrip slug="drawer" />
    </div>
  );
}
