'use client';

/**
 * The app shell every rift-ds app block page sits in, composed from the
 * library's own shell pieces: AppLayout (its AppSidebar in one of the three
 * app shell modes, SHELL_LAYOUT below, at the width CONTENT_WIDTH sets), an
 * AppToolbar in AppLayout's toolbar slot (the page's trail, the
 * notifications and settings, with search, help and the AI entry once you
 * pass what each one opens), and a PageHeader
 * (title, actions, and the trail when the bar is too tight for it) over the
 * page. The rift-ds documentation site's templates and demo are built
 * the same way. This file is yours: rename the
 * product, change the navigation, and grow it with your app.
 *
 * Everything the shell does comes from those components, so it stays in
 * step with the library: AppLayout pins the toolbar over the page as it
 * scrolls (in the flush mode, as an app bar above the page on the sidebar's
 * brand line), moves the page over while the sidebar's panel is open, sets the
 * content in a raised surface in the inset mode, and on a phone turns the
 * sidebar into a drawer behind its menu button. The toolbar folds itself by
 * its own width: the AI entry to its icon, then the search.
 */

import type { MouseEventHandler, ReactNode } from 'react';
import { AppLayout } from 'rift-ds/components/AppLayout/AppLayout';
import type { AppSidebarLayout, AppSidebarProfile, AppSidebarSection } from 'rift-ds/components/AppSidebar/AppSidebar';
import { AppToolbar } from 'rift-ds/components/AppToolbar/AppToolbar';
import { Breadcrumb, type BreadcrumbItem } from 'rift-ds/components/Breadcrumb/Breadcrumb';
import { NotificationCenter, NotificationItem } from 'rift-ds/components/NotificationCenter/NotificationCenter';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { useColorMode } from 'rift-ds/components/ThemeToggle/useColorMode';
import { useLinkComponent } from 'rift-ds/behaviors/LinkProvider';
import { useNotifications } from './notifications';
import styles from './AppShell.module.css';

/**
 * How the sidebar and the content meet the page, one of the three app shell
 * modes: `flush` runs the sidebar edge to edge on the shell colour behind a
 * hairline, the content crisp beside it and the toolbar in an app bar above
 * it, on the sidebar's brand line; `floating` lifts the sidebar into a
 * card of the app surface off the edges, the content crisp on the same
 * surface; `inset` runs it flush and sets the content in a
 * raised surface held off the other edges, scrolling inside itself. Pick
 * one here: the shell carries no layout picker, since a product ships one
 * shell, not a choice of three.
 */
const SHELL_LAYOUT: AppSidebarLayout = 'floating';

/**
 * How a chat docked beside this shell is drawn, for ChatLauncher's `surface`:
 * it follows the mode above, so the panel and the page share one edge.
 */
export const CHAT_SURFACE = SHELL_LAYOUT === 'floating' ? 'raised' : SHELL_LAYOUT;

/** The sidebar's Mode row: what each choice is called and shows. */
const MODES = [
  { value: 'system', label: 'System', icon: 'routine', description: 'Follows your device' },
  { value: 'light', label: 'Light', icon: 'light_mode', description: 'Light surfaces, dark text' },
  { value: 'dark', label: 'Dark', icon: 'dark_mode', description: 'Dark surfaces, light text' },
] as const;

/** How wide the page runs, apart from the mode. */
type ContentWidth = 'narrow' | 'contained' | 'full';

/**
 * How wide the page runs, apart from the mode: `narrow` centres a slim
 * column (960px), `contained` centres the content column (1440px), both set
 * in AppShell.module.css, and `full` runs it the whole width the mode
 * leaves. Any mode takes any of them. Set it here, as with the mode.
 */
const CONTENT_WIDTH: ContentWidth = 'contained';

/** The product's name: beside the logo in the sidebar, and wherever a page names it (import it there). */
export const PRODUCT_NAME = 'Acme';

/**
 * Where the toolbar's links go: the notifications and settings blocks'
 * pages, which every block that writes this shell writes too, so both
 * resolve from the first one you add. Relative, so they resolve beside the page they are on: every block
 * is a top-level route in your app (`notifications` from /dashboard is
 * /notifications), and the rift-ds docs preview finds its own copies the
 * same way. Make them absolute ('/notifications') if your pages nest.
 */
const ROUTES = { notifications: 'notifications', settings: 'settings' };

/** The sidebar's navigation. Give an item an `href` (`'/dashboard'`) to make it a link. */
export const NAV_SECTIONS: AppSidebarSection[] = [
  {
    category: 'Main',
    items: [
      { key: 'home', label: 'Home', icon: 'home' },
      { key: 'dashboard', label: 'Dashboard', icon: 'space_dashboard' },
      { key: 'customers', label: 'Customers', icon: 'group' },
      { key: 'calendar', label: 'Calendar', icon: 'calendar_month' },
      { key: 'roadmap', label: 'Roadmap', icon: 'route' },
      { key: 'inbox', label: 'Inbox', icon: 'inbox', href: ROUTES.notifications },
    ],
  },
  {
    category: 'Workspace',
    items: [
      { key: 'analytics', label: 'Analytics', icon: 'bar_chart' },
      { key: 'activity', label: 'Activity', icon: 'history' },
      { key: 'permissions', label: 'Permissions', icon: 'shield_person' },
      { key: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

/**
 * The settings page's sections, which open in the sidebar's side panel from
 * the Settings row, grouped as the page groups them. The settings block's
 * page (app/settings/Settings.tsx) follows the hash each one links to.
 */
export const SETTINGS_SECTIONS = [
  { id: 'general', label: 'General', group: 'Workspace', description: 'How your workspace appears to everyone in it.' },
  { id: 'notifications', label: 'Notifications', group: 'Workspace', description: 'What we email you about. Each switch saves as it flips.' },
  { id: 'profile', label: 'Profile', group: 'Account', description: 'How you appear to the people you work with.' },
  { id: 'security', label: 'Security', group: 'Account', description: 'How you sign in, and where you are signed in now.' },
] as const;

/** Moves the page to a settings section's hash and tells whoever follows it. */
function openSection(id: string) {
  window.history.pushState(null, '', `#${id}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** The navigation, with the settings sections linked from wherever the reader is. */
function navFor(activeKey: string): AppSidebarSection[] {
  // On the settings page a section is a jump within it; anywhere else it
  // opens the settings page at that section.
  const base = activeKey === 'settings' ? '' : ROUTES.settings;
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) =>
      item.key === 'settings'
        ? {
            ...item,
            children: SETTINGS_SECTIONS.map((entry) => ({
              key: entry.id,
              label: entry.label,
              group: entry.group,
              href: `${base}#${entry.id}`,
              // A router's link (Next.js's) moves a hash without the
              // hashchange event the settings page follows, so on that page
              // the link moves the hash and says so itself.
              ...(base === '' ? { onClick: () => openSection(entry.id) } : {}),
            })),
          }
        : item,
    ),
  }));
}

/** How many of the newest notifications the bell's panel lists. */
const BELL_ROWS = 3;

/**
 * The signed-in account, a switcher card at the rail's foot whose menu
 * holds the account's commands. Account settings opens the settings page at
 * its profile section; wire Log out to your own sign-out.
 */
export const PROFILE: AppSidebarProfile = {
  name: 'Alex Morgan',
  email: 'alex@example.com',
  actions: [
    { id: 'settings', label: 'Account settings', icon: 'manage_accounts', href: `${ROUTES.settings}#profile` },
    { id: 'sign-out', label: 'Log out', icon: 'logout', destructive: true },
  ],
};

export interface AppShellProps {
  /** The sidebar item for this page. */
  activeKey: string;
  /** The page's place in the app, ending with the page itself. */
  breadcrumb?: BreadcrumbItem[];
  /** The sub-item for this page, such as the open settings section. */
  activeSubKey?: string;
  /** The page title, the one h1. */
  title: string;
  /** A sentence under the title. */
  description?: string;
  /** Compact buttons at the end of the page header. */
  actions?: ReactNode;
  /** Opens your search. The search field is drawn once this is passed. */
  onSearch?: () => void;
  /** Opens your help. The help button is drawn once this is passed. */
  onHelp?: () => void;
  /** Opens your assistant (`npx rift-ds init app --ai` writes one; the dashboard block's page mounts one). The Ask AI button is drawn once this is passed. */
  onChat?: MouseEventHandler<HTMLButtonElement>;
  /** Whether the assistant is open, which the Ask AI button tells a screen reader. */
  chatExpanded?: boolean;
  /** Draws the page header inside something, such as a PageBackdrop for a map or a picture behind the top of the page. */
  renderHeader?: (header: ReactNode) => ReactNode;
  /** The page content. */
  children: ReactNode;
}

export function AppShell({ activeKey, activeSubKey, breadcrumb, title, description, actions, onSearch, onHelp, onChat, chatExpanded, renderHeader, children }: AppShellProps) {
  const [mode, setMode] = useColorMode();
  const notifications = useNotifications();
  const { unread } = notifications;
  // PageHeader renders on the server too, so it takes its link as a prop
  // rather than reading the provider: hand it the app's router link here,
  // or every breadcrumb click reloads the page.
  const linkComponent = useLinkComponent();

  // The reader's one appearance choice: the colour mode, stored like
  // ThemeToggle's. The row shows the current choice and opens the three in
  // the sidebar's panel, where a pick applies at once. The theme, the shell
  // mode and the width are the product's decisions, made in code (the theme
  // in the root layout, the other two above), so the shell offers no picker
  // for them.
  const modeNow = MODES.find((option) => option.value === mode) ?? MODES[0];
  const appearance: AppSidebarSection = {
    category: 'Appearance',
    items: [
      {
        key: 'appearance-mode',
        label: 'Mode',
        icon: modeNow.icon,
        value: modeNow.label,
        // A setting picked in place: its choices open as a dropdown from the
        // row, so the side panel stays the section's pages.
        subNav: 'menu',
        children: MODES.map((option) => ({
          key: `mode-${option.value}`,
          label: option.label,
          description: option.description,
          icon: option.icon,
          selected: option.value === mode,
          onClick: () => setMode(option.value),
        })),
      },
    ],
  };

  const header = (
    <PageHeader
      breadcrumb={breadcrumb}
      breadcrumbFromBar
      title={title}
      description={description}
      actions={actions}
      linkComponent={linkComponent}
    />
  );

  return (
    <AppLayout
      className={styles.shell}
      theme="inherit"
      sections={[...navFor(activeKey), appearance]}
      profile={PROFILE}
      activeKey={activeKey}
      activeSubKey={activeSubKey}
      logoText={PRODUCT_NAME}
      layout={SHELL_LAYOUT}
      // The bar runs over the side panel's top row, so the trail leading it
      // holds one place whether a panel is open or not.
      toolbarOverPanel
      // AppLayout's width axis is contained or full; narrow is a contained
      // column held slimmer, through data-width and AppShell.module.css.
      width={CONTENT_WIDTH === 'full' ? 'full' : 'contained'}
      data-width={CONTENT_WIDTH}
      toolbar={
        <AppToolbar
          // The page's trail leads the bar, and moves into the page header
          // whenever the bar is too tight to show it whole (and on a phone).
          leading={breadcrumb && <Breadcrumb items={breadcrumb} linkComponent={linkComponent} />}
          leadingOverflow={breadcrumb ? 'page' : undefined}
          searchPlacement={SHELL_LAYOUT === 'floating' ? 'start' : 'end'}
          onSearch={onSearch}
          actions={[
            {
              id: 'notifications',
              icon: 'notifications',
              label: 'Notifications',
              badge: unread.length > 0 ? unread.length : undefined,
              panel: (
                <NotificationCenter
                  unreadCount={unread.length}
                  onMarkAllRead={notifications.readAll}
                  seeAllHref={ROUTES.notifications}
                >
                  {notifications.items.slice(0, BELL_ROWS).map((item) => (
                    <NotificationItem
                      key={item.id}
                      media={item.icon}
                      title={item.title}
                      time={item.time}
                      unread={unread.includes(item.id)}
                      onSelect={() => notifications.read(item.id)}
                    >
                      {item.text}
                    </NotificationItem>
                  ))}
                </NotificationCenter>
              ),
            },
            ...(onHelp ? [{ id: 'help', icon: 'help', label: 'Help', onSelect: onHelp }] : []),
            { id: 'settings', icon: 'settings', label: 'Settings', href: ROUTES.settings },
          ]}
          onChat={onChat}
          chatExpanded={chatExpanded}
        />
      }
    >
      {renderHeader ? renderHeader(header) : header}
      {children}
    </AppLayout>
  );
}
