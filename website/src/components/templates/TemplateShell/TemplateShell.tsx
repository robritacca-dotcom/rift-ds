"use client";

/**
 * The app-shell template family's one shell: merchant sales, the analytics
 * screen, the relay console, the roadmap planner and the team calendar all
 * lay out through it (and the marketing dashboard, now a lab at
 * /labs/marketing). It owns the AppSidebar (with its Appearance
 * section and the All templates action), the main column, the room a docked
 * assistant takes, and the three layouts the rail's Layout row picks between. The rail always
 * runs in panel mode, purely to demonstrate the secondary nav: a row with
 * children opens them in the side panel, which starts closed.
 *
 * The three app shell modes, from rift-ds's shell recipe (the root carries
 * its data-ds-shell markers):
 *
 * - `flush`: the rail runs edge to edge on the shell colour behind a
 *   hairline and the content column is centred on the crisp app surface;
 *   the page scrolls. A template is always the floor of its page, so it
 *   takes no backdrop: the blur is a chat's alone.
 * - `floating`: the rail floats as a card on the shell colour and the content column is
 *   centred at the template's own max width; the page scrolls.
 * - `inset`: the rail runs flush on the app shell colour and the content
 *   sits in a surface inset from the other edges, scrolling
 *   inside it; a docked assistant takes the same inset treatment.
 *
 * The layout decides where the toolbar sits. Flush draws an app bar: the
 * template's TemplateToolbar leaves the content column for a band above the
 * page, from the rail to a docked assistant, as tall as the rail's brand
 * row, so the rail, the bar, the side panel's title and the assistant's
 * header share one line with one hairline under them. Floating and inset
 * keep the bar in the page, pinned in StickyTopBar, as do a phone and the
 * app frame.
 *
 * An `entitySwitcher` puts an EntitySwitcher under the brand row, in the
 * rail's persistent top slot, so its mark holds still as the rail collapses.
 *
 * The layout comes from the visitor's stored choice (useTemplateLayout)
 * unless a `layout` is passed. The assistant reads it from this shell's
 * context, so it never has to be wired twice. In the app frame (a template
 * hosted as a phone screen) the rail gives way to the frame's tab bar.
 *
 * One density, the visitor's stored pick, reaches the rail, its panel, the
 * switcher, the bar and the assistant through AppShellSizeProvider. Until
 * the screen hydrates, the shell draws the rail and the bar as `loading`
 * placeholders at both densities, the root layout's pre-paint mark picks
 * the stored one, and pendingLayoutScript applies the stored layout and
 * width, so a screen opens as the visitor left it from its first frame.
 */

import React from "react";
import { AppSidebar, type AppSidebarProps } from "rift-ds/components/AppSidebar/AppSidebar";
import { Button } from "rift-ds/components/Button/Button";
import { useDockViewport } from "rift-ds/chat";
import { AppShellSizeProvider } from "rift-ds/behaviors/AppShellSize";
import {
  TEMPLATE_DENSITIES,
  TEMPLATE_LAYOUTS,
  TEMPLATE_LAYOUT_KEY,
  TEMPLATE_NARROW_WIDTH_PX,
  TEMPLATE_WIDTHS,
  TEMPLATE_WIDTH_KEY,
  type TemplateLayout,
  type TemplateWidth,
} from "@/lib/templateLayout";
import { TemplateToolbarSkeleton } from "./TemplateToolbar";
import { AppFrameScreen, useAppFrame } from "../AppFrame/AppFrame";
import { EntitySwitcher, type EntitySwitcherProps } from "rift-ds/components/EntitySwitcher/EntitySwitcher";
import { useAppearanceRailSection } from "./appearance-section";
import { entitySwitcherEntries } from "./drawer-entries";
import { useIsStaged } from "../useStagedProductName";
import { TemplateAppBarSlotContext, TemplateShellContext } from "./context";
import { useShellHydrated, useTemplateDensity, useTemplateLayout, useTemplateWidth } from "./useTemplateLayout";
import { BREAKPOINT_MOBILE_PX, mediaBelow } from "rift-ds/tokens/breakpoints";
import styles from "./TemplateShell.module.css";


const PHONE_QUERY = mediaBelow(BREAKPOINT_MOBILE_PX);
const subscribePhone = (callback: () => void) => {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};
const readPhone = () => window.matchMedia(PHONE_QUERY).matches;

/**
 * The stored layout and page width before the screen hydrates. The server
 * draws the defaults, and only the client knows the visitor's pick, so this
 * runs as the shell is parsed, before its first paint: it moves the shell's
 * layout class and recipe mark, the loading rails' layout classes and the
 * width marks to the stored ones, and marks a flush shell for its app bar
 * band (the module's pending rules show the band's placeholder bar there).
 * The hydrated shell renders the same values, so nothing moves. Every
 * element it touches carries suppressHydrationWarning, since hydration
 * finds the stored values where the server wrote the defaults.
 */
function pendingLayoutScript(served: TemplateLayout, width: TemplateWidth | null): string {
  const classes = { flush: styles.flush, floating: styles.floating, inset: styles.inset, appBarTop: styles.appBarTop };
  return `(function(){try{
var s=document.currentScript.parentElement,c=${JSON.stringify(classes)},v=${JSON.stringify(served)};
var l=localStorage.getItem(${JSON.stringify(TEMPLATE_LAYOUT_KEY)});
if(${JSON.stringify(TEMPLATE_LAYOUTS.map((layout) => layout.value))}.indexOf(l)!==-1&&l!==v){
s.classList.remove(c[v]);s.classList.add(c[l]);s.setAttribute("data-ds-shell",l);
s.querySelectorAll(".ds-app-sidebar").forEach(function(n){n.classList.remove("ds-app-sidebar--inset","ds-app-sidebar--floating");if(l!=="flush")n.classList.add("ds-app-sidebar--"+l);});
if(l==="flush"&&!matchMedia(${JSON.stringify(PHONE_QUERY)}).matches)s.classList.add(c.appBarTop);}
${width ? "" : `var w=localStorage.getItem(${JSON.stringify(TEMPLATE_WIDTH_KEY)});
if(${JSON.stringify(TEMPLATE_WIDTHS.map((option) => option.value))}.indexOf(w)!==-1){s.setAttribute("data-template-width",w);s.setAttribute("data-ds-width",w==="full"?"full":"contained");}`}
}catch(e){}})();`;
}

export interface TemplateShellProps {
  /** The rail's own props; the shell sets its layout, size, loading state, sub-nav mode, expanded state and both footer forms. */
  sidebar: Omit<
    AppSidebarProps,
    | "layout"
    | "size"
    | "loading"
    | "floating"
    | "subNav"
    | "defaultPanelOpen"
    | "expanded"
    | "defaultExpanded"
    | "onExpandedChange"
    | "footerSlot"
    | "collapsedFooterSlot"
    | "topSlot"
    | "persistentTopSlot"
  >;
  /** The entity switcher under the brand row, following the rail as it collapses; left out, the rail has none. */
  entitySwitcher?: EntitySwitcherProps;
  /** Whether the docked assistant is open, so the content makes room for it. */
  chatOpen: boolean;
  /** The app frame's header, shown when the template is hosted as a phone screen. */
  frame: { title: string; subtitle?: string };
  /** The app frame's tab bar, rendered only in the app frame. */
  tabBar?: React.ReactNode;
  /** The assistant panel, rendered after the main column. */
  assistant?: React.ReactNode;
  /**
   * `page` (the default) lets a floating screen grow and the page scroll;
   * `viewport` holds a floating screen to the viewport (an instrument or a
   * board with panes that scroll themselves) down to the tablet width. The
   * inset layout always holds the viewport.
   */
  fill?: "page" | "viewport";
  /** Forces a layout, over the visitor's stored choice. */
  layout?: TemplateLayout;
  /** Forces the page width, over the visitor's stored choice: narrow, contained or full, in any layout. */
  width?: TemplateWidth;
  /** The template's content column class: its padding, gap and contained width (`--ds-shell-contained-width`), read in every layout. */
  contentClassName?: string;
  /** The page content, laid out in the content column. */
  children: React.ReactNode;
}

export default function TemplateShell({
  sidebar,
  entitySwitcher,
  chatOpen,
  frame,
  tabBar,
  assistant,
  fill = "page",
  layout: layoutProp,
  width: widthProp,
  contentClassName,
  children,
}: TemplateShellProps) {
  const storedLayout = useTemplateLayout();
  const storedWidth = useTemplateWidth();
  const density = useTemplateDensity();
  const hydrated = useShellHydrated();
  const width: TemplateWidth = widthProp ?? storedWidth;
  const appFrame = useAppFrame();
  // A phone screen has no rail and no room for an inset, so the app frame
  // always draws the floating layout's plain column.
  const layout: TemplateLayout = appFrame ? "floating" : (layoutProp ?? storedLayout);
  const chatDocks = useDockViewport();
  const phone = React.useSyncExternalStore(subscribePhone, readPhone, () => false);
  const appBar = !appFrame && !phone && layout === "flush";
  /* The seat TemplateToolbar portals into, once it has mounted. */
  const [appBarSlot, setAppBarSlot] = React.useState<HTMLElement | null>(null);
  const mainRef = React.useRef<HTMLElement>(null);

  /* The bar spans the whole band whatever the page's width, its search and
     buttons at the gutter from each end, except for the room the main
     column gives up on its far side (a docked chat, the inset surface's
     gap): the bar stops there, so a full-height chat never covers its end.
     That room is the main column's padding, transitioned and set by
     layout, so it is measured and written to the bar as a custom property,
     straight to the DOM: the chat's open and its widen grip move it
     without a render. */
  React.useLayoutEffect(() => {
    const bar = appBarSlot;
    const main = mainRef.current;
    if (!appBar || !bar || !main) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const style = getComputedStyle(main);
        const rtl = style.direction === "rtl";
        const far = parseFloat(rtl ? style.paddingLeft : style.paddingRight);
        bar.style.setProperty("--app-bar-far-room", `${far}px`);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    main.addEventListener("transitionend", measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      main.removeEventListener("transitionend", measure);
      window.removeEventListener("resize", measure);
    };
  }, [appBar, appBarSlot, layout]);
  const [expanded, setExpanded] = React.useState(true);

  /* The look controls are the rail's last section, Appearance: each a row
     with its current value whose choices open in the side panel, the
     rail's secondary menu, and in the phone drawer drill in like every
     other row. The phone drawer also drills into the switcher as its first
     row, and the way back to every template is the rail's footer action.
     The switcher's choice is held here so the rail's menu and the
     drawer's rows show the same one. */
  const [entity, setEntity] = React.useState(entitySwitcher?.value ?? entitySwitcher?.defaultValue);
  const pickEntity = (id: string, item: Parameters<NonNullable<EntitySwitcherProps["onValueChange"]>>[1]) => {
    setEntity(id);
    entitySwitcher?.onValueChange?.(id, item);
  };
  const appearance = useAppearanceRailSection();
  // A screen staged in the playground is a preview, not a visit: it draws
  // no way back to the templates index.
  const staged = useIsStaged();
  const drawerTopEntries =
    entitySwitcher &&
    entitySwitcherEntries({
      items: entitySwitcher.items,
      value: entity,
      onPick: pickEntity,
      label: entitySwitcher.switcherLabel ?? "Switch",
    });

  const content = (
    <div
      className={[styles.content, contentClassName].filter(Boolean).join(" ")}
      data-template-content=""
    >
      {children}
    </div>
  );

  return (
    /* One density for the whole shell: the rail, its panel, the bar and
       the docked assistant all read it, as they would inside AppLayout. */
    <AppShellSizeProvider size={density}>
    <TemplateShellContext.Provider value={layout}>
      <TemplateAppBarSlotContext.Provider value={appBar ? appBarSlot : null}>
        {/* The layout's own switch for the ambient background: the family
            sits on the flat page colour, no gradient. */}
        <div data-bg-hidden hidden />
        <div
          className={[
            styles.shell,
            styles[layout],
            fill === "viewport" ? styles.fillViewport : "",
            appBar ? styles.appBarTop : "",
          ]
            .filter(Boolean)
            .join(" ")}
          data-ds-shell={layout}
          data-ds-shell-size={density === "compact" ? "compact" : undefined}
          /* Narrow is the recipe's contained width at the shell's narrow
             step (the module's data-template-width rule). */
          data-ds-width={width === "full" ? "full" : "contained"}
          data-template-width={width}
          style={{ "--template-narrow-width": `${TEMPLATE_NARROW_WIDTH_PX}px` } as React.CSSProperties}
          data-template-density={density}
          data-shell-pending={hydrated ? undefined : ""}
          suppressHydrationWarning
        >
          {!appFrame && !hydrated && (
            /* Until it hydrates the screen cannot know the stored density,
               so it draws the rail as placeholders at both and shows the
               one the root layout's pre-paint mark names (the module's
               pending rules): the rail paints at its stored size from the
               first frame and never shrinks into it. */
            <div className={styles.sidebar}>
              {TEMPLATE_DENSITIES.map(({ value }) => (
                <AppShellSizeProvider key={value} size={value}>
                  <AppSidebar
                    {...sidebar}
                    sections={[...(sidebar.sections ?? []), appearance]}
                    layout={layout}
                    size={value}
                    subNav="panel"
                    expanded={expanded}
                    loading
                    className={value === "compact" ? styles.pendingCompact : styles.pendingDefault}
                    suppressHydrationWarning
                    topSlot={entitySwitcher && <EntitySwitcher {...entitySwitcher} value={entity} />}
                    persistentTopSlot={!!entitySwitcher}
                    footerAction={staged ? undefined : <Button label="All templates" variant="primary" iconLeft="arrow_back" href="/templates" />}
                  />
                </AppShellSizeProvider>
              ))}
            </div>
          )}
          {!appFrame && hydrated && (
            <div className={styles.sidebar}>
              <AppSidebar
                {...sidebar}
                sections={[...(sidebar.sections ?? []), appearance]}
                layout={layout}
                size={density}
                subNav="panel"
                defaultPanelOpen={false}
                expanded={expanded}
                onExpandedChange={setExpanded}
                topSlot={
                  entitySwitcher && (
                    <EntitySwitcher {...entitySwitcher} value={entity} onValueChange={pickEntity} />
                  )
                }
                persistentTopSlot={!!entitySwitcher}
                drawerTopEntries={drawerTopEntries}
                // The way back to every template belongs to the prototype,
                // not the app, so it is the rail's one action at its foot
                // (and the phone drawer's) rather than one of the app's rows.
                footerAction={staged ? undefined : <Button label="All templates" variant="primary" iconLeft="arrow_back" href="/templates" />}

              />
            </div>
          )}

          {(appBar || (!hydrated && !appFrame)) && (
            /* The app bar's seat: a band beside the rail, after it in the
               tab order, the template's toolbar portalled in. Before the
               screen hydrates it holds the bar's placeholders, shown only
               when the stored layout is flush (the module's pending rules),
               and in flush the same band takes the portal after. */
            <div ref={appBar ? setAppBarSlot : undefined} className={styles.appBar}>
              {!hydrated && <TemplateToolbarSkeleton />}
            </div>
          )}

          {!hydrated && !appFrame && !layoutProp && (
            <script dangerouslySetInnerHTML={{ __html: pendingLayoutScript(layout, widthProp ?? null) }} />
          )}

          <AppFrameScreen
            enabled={appFrame}
            title={frame.title}
            subtitle={frame.subtitle}
            menu={{
              title: sidebar.logoText ?? frame.title,
              // A tabbed rail's menu lists the selected tab's sections, then
              // the shared ones (the rail's own order). Needs a controlled
              // `tab`; uncontrolled, the first tab's.
              sections: [
                ...((sidebar.tabs?.find((t) => t.key === sidebar.tab) ?? sidebar.tabs?.[0])?.sections ?? []),
                ...(sidebar.sections ?? []),
                appearance,
              ],
              activeKey: sidebar.activeKey ?? "",
              profile: sidebar.profile,
              topEntries: drawerTopEntries,
            }}
          >
            <main
              ref={mainRef}
              className={[
                styles.main,
                /* Room for the panel only while it docks: widened past the
                   page room the dock threshold promises, it overlays. */
                chatOpen && chatDocks ? styles.mainChatOpen : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {/* The surface clips to its rounded corners and the content
                  column inside it scrolls, so the scrollbar never squares a
                  corner. */}
              {/* Drawn in every layout and a surface only in inset (the
                  module's rule), so a change of layout never remounts the
                  page inside it. */}
              <div className={styles.surface}>{content}</div>
            </main>
          </AppFrameScreen>

          {appFrame && tabBar}
          {assistant}
        </div>
      </TemplateAppBarSlotContext.Provider>
    </TemplateShellContext.Provider>
    </AppShellSizeProvider>
  );
}
