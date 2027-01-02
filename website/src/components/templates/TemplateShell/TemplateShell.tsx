"use client";

/**
 * The site's one app shell: every app-shaped template and the Rift demo lay
 * out through it, and it is the library's AppLayout, as a consumer builds it.
 * It adds only what belongs to the site around the app, never a second
 * shell: the Appearance section (Theme, Mode, Layout) as the rail's last
 * section, driving AppLayout's own `layout`, `width` and `size`; the way back
 * to every template as the rail's footer button; the stretch across the
 * site body's inset; the hold before first paint; and the app frame, where a
 * template hosted as a phone screen swaps the shell for the frame's header and
 * tab bar.
 *
 * Where the shell draws something (the rail, the side panel, the bar, the
 * three modes, a docked chat's room), AppLayout draws it, so a template, the
 * demo and the app-shell block cannot drift apart. A gap is fixed in the
 * library, not here.
 *
 * The bar is the `toolbar` (TemplateToolbar, the library's AppToolbar), which
 * AppLayout seats in every mode: the flush app bar above the page, across the
 * inset surface, at the top of the floating column. The page's trail (the
 * `breadcrumb`) leads the bar and moves into the page header when the bar is
 * too tight for it (AppToolbar's `leadingOverflow="page"` and PageHeader's
 * `breadcrumbFromBar`).
 *
 * Before the screen hydrates only the defaults are known. A visitor whose
 * stored layout, width or density differs sees nothing until the page has
 * hydrated with theirs, rather than the defaults flashing first (AppLayout's
 * markup follows the layout, so a class swap cannot do it); visitors on the
 * defaults never wait. The hold also keeps the shell's transitions off, and
 * lets go only once the stored choices are laid out, so the rail is first seen
 * at its stored size rather than shrinking or growing into it.
 */

import React from "react";
import Link from "next/link";
import { AppLayout } from "rift-ds/components/AppLayout/AppLayout";
import { AppShellSizeProvider } from "rift-ds/behaviors/AppShellSize";
import type { AppSidebarProps } from "rift-ds/components/AppSidebar/AppSidebar";
import { EntitySwitcher, type EntitySwitcherProps } from "rift-ds/components/EntitySwitcher/EntitySwitcher";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import {
  DEFAULT_LAYOUTS,
  DEMO_LAYOUTS,
  DEFAULT_TEMPLATE_DENSITY,
  DEFAULT_TEMPLATE_WIDTH,
  TEMPLATE_DENSITY_KEY,
  TEMPLATE_LAYOUT_KEY,
  TEMPLATE_NARROW_WIDTH_PX,
  TEMPLATE_WIDTH_KEY,
  type TemplateLayout,
  type TemplateWidth,
} from "@/lib/templateLayout";
import { AppFrameScreen, useAppFrame } from "../AppFrame/AppFrame";
import { useAppearanceRailSection } from "./appearance-section";
import { ACCOUNT_ACTIONS } from "./account-actions";
import { entitySwitcherEntries } from "./drawer-entries";
import { useAllTemplatesButton } from "../useAllTemplatesButton";
import { TemplateShellContext, TemplateTrailContext } from "./context";
import { useShellHydrated, useTemplateDensity, useTemplateLayout, useTemplateWidth } from "./useTemplateLayout";
import { BRAND_SCOPE_PATHS } from "@/lib/theme/brand";
import styles from "./TemplateShell.module.css";

/** Marks <html> while a stored choice waits for hydration (the module's pending rule). */
const PENDING_ATTR = "data-shell-pending";

/* Inside a demo the layout is the demo's own: its key and the shell the server drew for it (lib/templateLayout). */
const PENDING_SCRIPT = `(function(){try{var s=localStorage,d=${JSON.stringify({
  [TEMPLATE_WIDTH_KEY]: DEFAULT_TEMPLATE_WIDTH,
  [TEMPLATE_DENSITY_KEY]: DEFAULT_TEMPLATE_DENSITY,
})},p=${JSON.stringify(BRAND_SCOPE_PATHS)},m=${JSON.stringify(DEMO_LAYOUTS)},k0=${JSON.stringify(TEMPLATE_LAYOUT_KEY)},d0=${JSON.stringify(DEFAULT_LAYOUTS.templates)};for(var i=0;i<p.length;i++){if(location.pathname.indexOf(p[i][0])===0){k0+=":"+p[i][1];d0=m[p[i][1]];break;}}d[k0]=d0;for(var k in d){var v=s.getItem(k);if(v&&v!==d[k]){document.documentElement.setAttribute(${JSON.stringify(PENDING_ATTR)},"");break;}}}catch(e){}})();`;

/** The rail props the shell sets itself. */
type ShellOwnedRailProps =
  | "layout"
  | "size"
  | "loading"
  | "floating"
  | "subNav"
  | "defaultPanelOpen"
  | "expanded"
  | "defaultExpanded"
  | "onExpandedChange"
  | "topSlot"
  | "persistentTopSlot"
  | "fixed"
  | "responsive";

export interface TemplateShellProps {
  /** The rail's own props: sections, tabs, profile, active keys, logo. The shell sets its layout, size and expanded state; `footerButton` defaults to the way back to every template. */
  sidebar: Omit<AppSidebarProps, ShellOwnedRailProps>;
  /** The entity switcher under the brand row, following the rail as it collapses; left out, the rail has none. */
  entitySwitcher?: EntitySwitcherProps;
  /** The app's bar, seated by AppLayout in every mode: a TemplateToolbar. Left out of the app frame, whose header stands in for it. */
  toolbar?: React.ReactNode;
  /** The app frame's header, shown when the template is hosted as a phone screen. */
  frame: { title: string; subtitle?: string };
  /** The app frame's tab bar, rendered only in the app frame. */
  tabBar?: React.ReactNode;
  /** The assistant, rendered after the shell: a TemplateAssistant or the screen's own ChatLauncher, which makes its room through the shell recipe. */
  assistant?: React.ReactNode;
  /** AppLayout's `height`: `page` (the default) lets the screen grow and the page scroll; `viewport` holds it to the window, for a board whose panes scroll themselves. */
  height?: "page" | "viewport";
  /** Forces a layout, over the visitor's stored choice. */
  layout?: TemplateLayout;
  /** Forces the page width, over the visitor's stored choice: narrow, contained or full, in any layout. */
  width?: TemplateWidth;
  /** The contained width, in px. @default 1440 */
  containedWidth?: number;
  /** The template's content column class: its gap and its own layout. The shell's AppLayout gives it its padding and width. */
  contentClassName?: string;
  /** Adds the Background row to Appearance, On or Off, for an app that paints the prism behind its own page. */
  background?: boolean;
  /** Offers the look read from the visitor's own DESIGN.md among the themes, for an app that paints it (lib/theme/imported-theme.ts). */
  importedTheme?: boolean;
  /** Whether the rail lists the Appearance section. Off for an app with a settings page of its own that draws the choices; they stay registered as controls either way. @default true */
  appearanceInRail?: boolean;
  /** The page's trail: the bar leads with it, and the page header takes it when the bar is too tight. */
  breadcrumb?: BreadcrumbItem[];
  /** The page content, laid out in the content column. */
  children: React.ReactNode;
}

export default function TemplateShell({
  sidebar,
  entitySwitcher,
  toolbar,
  frame,
  tabBar,
  assistant,
  height = "page",
  layout: layoutProp,
  width: widthProp,
  containedWidth = 1440,
  contentClassName,
  background = false,
  importedTheme = false,
  appearanceInRail = true,
  breadcrumb,
  children,
}: TemplateShellProps) {
  const storedLayout = useTemplateLayout();
  const storedWidth = useTemplateWidth();
  const density = useTemplateDensity();
  const hydrated = useShellHydrated();
  const appFrame = useAppFrame();
  const width: TemplateWidth = widthProp ?? storedWidth;
  /* A phone screen has no rail, so the app frame takes the plain column. */
  const layout: TemplateLayout = appFrame ? "floating" : (layoutProp ?? storedLayout);

  /* Hydrated with the visitor's own choices: the pre-paint hold lets go. The
     size is read first, while the hold still has transitions off, so the
     stored choices are settled styles by the time transitions come back;
     without that read the browser sees both changes at once and animates the
     rail from the default size. */
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    if (!hydrated || !root.hasAttribute(PENDING_ATTR)) return;
    root.getBoundingClientRect();
    root.removeAttribute(PENDING_ATTR);
  }, [hydrated]);

  /* The switcher's choice is held here so the rail's menu and the phone
     drawer's rows show the same one. */
  const [entity, setEntity] = React.useState(entitySwitcher?.value ?? entitySwitcher?.defaultValue);
  const pickEntity = (id: string, item: Parameters<NonNullable<EntitySwitcherProps["onValueChange"]>>[1]) => {
    setEntity(id);
    entitySwitcher?.onValueChange?.(id, item);
  };
  /* The Appearance rows open their choices as dropdowns from the rail, so the side panel stays the section's pages. */
  const appearanceSection = useAppearanceRailSection({ menus: true, background, importedTheme });
  const appearance = appearanceInRail ? [appearanceSection] : [];
  /* The way back to every template: none when the playground stages the screen. */
  const allTemplates = useAllTemplatesButton();
  const drawerTopEntries =
    entitySwitcher &&
    entitySwitcherEntries({
      items: entitySwitcher.items,
      value: entity,
      onPick: pickEntity,
      label: entitySwitcher.switcherLabel ?? "Switch",
    });

  const content = (
    <div className={[styles.content, contentClassName].filter(Boolean).join(" ")} data-template-content="">
      {children}
    </div>
  );

  const { sections = [], profile: railProfile, activeKey, activeSubKey, activeTertiaryKey, logo, logoText, linkComponent, footerButton, ...rail } =
    sidebar;
  /* The account is the top switcher's twin (AppSidebar's profile `actions`): its menu leads to the blocks where those pages land, as the bar's gear and bell do. */
  const profile = railProfile && {
    ...railProfile,
    actions: railProfile.actions ?? ACCOUNT_ACTIONS,
  };

  return (
    <TemplateShellContext.Provider value={layout}>
      <TemplateTrailContext.Provider value={breadcrumb}>
        {/* The shell sits on the flat page colour: no ambient background behind it. */}
        <div data-bg-hidden hidden />
        {appFrame ? (
          <div className={`${styles.shell} ${styles.frame}`}>
            <AppFrameScreen
              enabled
              title={frame.title}
              subtitle={frame.subtitle}
              menu={{
                title: logoText ?? frame.title,
                /* A tabbed rail's menu lists the selected tab's sections, then the shared ones. */
                sections: [
                  ...((rail.tabs?.find((t) => t.key === rail.tab) ?? rail.tabs?.[0])?.sections ?? []),
                  ...sections,
                  ...appearance,
                ],
                activeKey: activeKey ?? "",
                profile,
                topEntries: drawerTopEntries,
              }}
            >
              <main className={styles.frameMain}>{content}</main>
            </AppFrameScreen>
            {tabBar}
            {assistant}
          </div>
        ) : (
          <>
            {!hydrated && <script dangerouslySetInnerHTML={{ __html: PENDING_SCRIPT }} />}
            <AppLayout
              className={styles.shell}
              height={height}
              theme="inherit"
              sections={[...sections, ...appearance]}
              profile={profile}
              activeKey={activeKey}
              activeSubKey={activeSubKey}
              activeTertiaryKey={activeTertiaryKey}
              logo={logo}
              logoText={logoText}
              layout={layout}
              width={width === "full" ? "full" : "contained"}
              size={density}
              linkComponent={linkComponent ?? Link}
              toolbar={toolbar}
              /* The bar from the rail's edge, over the side panel's top row, so its trail holds one place on every page. */
              toolbarOverPanel
              /* The layout is the page: the site's body leaves a docked chat's room to the shell (globals.css). */
              data-page-shell=""
              data-template-width={width}
              /* The screen's contained width, which the Layout panel prints, and
                 Narrow as a cap over it rather than a second contained width. */
              style={
                {
                  "--ds-shell-contained-width": `${containedWidth}px`,
                  ...(width === "narrow" ? { "--ds-shell-content-max": `${TEMPLATE_NARROW_WIDTH_PX}px` } : {}),
                } as React.CSSProperties
              }
              sidebarProps={{
                ...rail,
                defaultPanelOpen: false,
                topSlot: entitySwitcher && <EntitySwitcher {...entitySwitcher} value={entity} onValueChange={pickEntity} />,
                persistentTopSlot: !!entitySwitcher,
                drawerTopEntries,
                footerButton: footerButton ?? allTemplates,
              }}
            >
              {content}
            </AppLayout>
            {/* The assistant docks beside the shell, not inside it, so it is handed the shell's density here. */}
            <AppShellSizeProvider size={density}>{assistant}</AppShellSizeProvider>
          </>
        )}
      </TemplateTrailContext.Provider>
    </TemplateShellContext.Provider>
  );
}
