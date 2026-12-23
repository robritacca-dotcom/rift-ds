'use client';
/**
 * The documentation shell the docs and docs index blocks sit in: rift-ds's
 * SiteLayout holding a site header (search and colour mode), a long sidebar
 * of pages, the page with its breadcrumb, an on-this-page rail read from the
 * page's h2s, and a sitemap footer. An article page (the docs block's) is
 * held to a reading measure; an index page (the docs index block's) gives
 * its card grid the whole column. This file is yours: rename the product,
 * replace the navigation and the footer with your own, and wire the search
 * to your command palette.
 *
 * Two settings below lay it out: PAGE_WIDTH (the content held to a centred
 * 1200px column, or run full width) and SIDEBAR_DOCK, which moves the
 * header, the sidebar and the footer as one frame: docked to the window's
 * edge, the header and the footer run full width with it; beside the
 * content, all three follow the page. As written, the frame runs edge to
 * edge and the content is contained, with the on-this-page rail floating
 * at the window's edge so it takes no room from the column. DOCS_ROUTES,
 * in docsRoutes.ts, says where the two blocks' pages live, so they link to
 * each other.
 *
 * Responsive by construction: below 1152px the on-this-page rail gives
 * way, and below 960px the sidebar leaves the page and the header's menu
 * carries its pages (each section's drawerItems), so there is one menu.
 */

import type { ReactNode } from 'react';
import { useLinkComponent } from 'rift-ds/behaviors/LinkProvider';
import { AnchorNav } from 'rift-ds/components/AnchorNav/AnchorNav';
import { BackToTop } from 'rift-ds/components/BackToTop/BackToTop';
import { Breadcrumb, type BreadcrumbItem } from 'rift-ds/components/Breadcrumb/Breadcrumb';
import { CommandPaletteTrigger } from 'rift-ds/components/CommandPaletteTrigger/CommandPaletteTrigger';
import { SideNav, type SideNavEntry } from 'rift-ds/components/SideNav/SideNav';
import { SiteFooter, type SiteFooterColumn } from 'rift-ds/components/SiteFooter/SiteFooter';
import { SiteHeader, type SiteHeaderSection } from 'rift-ds/components/SiteHeader/SiteHeader';
import { SiteLayout } from 'rift-ds/components/SiteLayout/SiteLayout';
import { ThemeToggle } from 'rift-ds/components/ThemeToggle/ThemeToggle';
import { DOCS_ROUTES } from './docsRoutes';
import styles from './DocsShell.module.css';

/** How wide the page's columns run: centred at 1440px, or the full window. */
const PAGE_WIDTH: 'contained' | 'full' = 'contained';

/** Where the sidebar sits, the header and the footer moving with it: docked to the window's start edge, or beside the content in the page's row. */
const SIDEBAR_DOCK: 'edge' | 'content' = 'edge';

/** The product's name, shown in the header and the footer. */
const PRODUCT_NAME = 'Acme';


/** Every page of the docs, in sections; a long list scrolls inside the sidebar. */
const COMPONENT_PAGES = [
  'Accordion', 'Alert', 'Avatar', 'Badge', 'Breadcrumb', 'Button', 'Calendar', 'Card', 'Checkbox', 'Code block',
  'Combobox', 'Dialog', 'Drawer', 'Dropdown menu', 'Field', 'Input', 'Menubar', 'Pagination', 'Popover', 'Select',
  'Slider', 'Switch', 'Table', 'Tabs', 'Toast', 'Tooltip',
];
const NAV: SideNavEntry[] = [
  {
    type: 'section',
    label: 'Getting started',
    items: [
      { label: 'Overview', href: DOCS_ROUTES.index },
      { label: 'Introduction', href: '#introduction' },
      { label: 'Installation', href: DOCS_ROUTES.guide },
      {
        label: 'Theming',
        href: '#theming',
        items: [
          { label: 'Colours', href: '#theming-colours' },
          { label: 'Dark mode', href: '#theming-dark-mode' },
        ],
      },
      { label: 'CLI', href: '#cli', badge: 'New' },
    ],
  },
  {
    type: 'section',
    label: 'Components',
    items: COMPONENT_PAGES.map((label) => ({ label, href: `#${label.toLowerCase().replace(/ /g, '-')}` })),
  },
  {
    type: 'section',
    label: 'Guides',
    collapsible: true,
    items: [
      { label: 'Forms', href: '#guide-forms' },
      { label: 'Server rendering', href: '#guide-server-rendering' },
    ],
  },
];

/**
 * The header's top-level sections. Each lists its pages as drawerItems: on a
 * phone the sidebar leaves the page and the header's one menu carries them.
 */
const SECTIONS: SiteHeaderSection[] = [
  {
    id: 'docs',
    label: 'Docs',
    href: DOCS_ROUTES.index,
    drawerItems: [
      { label: 'Overview', href: DOCS_ROUTES.index },
      { label: 'Introduction', href: '#introduction' },
      { label: 'Installation', href: DOCS_ROUTES.guide },
      { label: 'Theming', href: '#theming' },
      { label: 'CLI', href: '#cli' },
    ],
  },
  {
    id: 'components',
    label: 'Components',
    href: '#components',
    drawerItems: COMPONENT_PAGES.map((label) => ({ label, href: `#${label.toLowerCase().replace(/ /g, '-')}` })),
  },
  { id: 'changelog', label: 'Changelog', href: '#changelog' },
];

/** The footer's sitemap. */
const FOOTER_COLUMNS: SiteFooterColumn[] = [
  { label: 'Docs', links: [{ label: 'Overview', href: DOCS_ROUTES.index }, { label: 'Installation', href: DOCS_ROUTES.guide }] },
  { label: 'Components', links: [{ label: 'Button', href: '#button' }, { label: 'Table', href: '#table' }] },
  { label: 'Community', links: [{ label: 'Discussions', href: 'https://example.com/discussions', external: true }] },
];

export interface DocsShellProps {
  /** The href of this page, which the sidebar marks as current. */
  currentHref: string;
  /** The page's place in the docs, ending with the page itself. The docs index, at the top, has none. */
  breadcrumb?: BreadcrumbItem[];
  /**
   * An article, held to a reading measure inside the column, or an index,
   * whose card grid takes the whole column.
   */
  layout?: 'article' | 'index';
  /** The page: its h1, then its sections, each opened by an h2. */
  children: ReactNode;
}

export function DocsShell({ currentHref, breadcrumb, layout = 'article', children }: DocsShellProps) {
  // Breadcrumb and SiteFooter render on the server too, so they take their
  // link as a prop: hand them the app's router link, or a link reloads the page.
  const linkComponent = useLinkComponent();
  return (
    <SiteLayout
      width={PAGE_WIDTH}
      containedWidth="narrow"
      readingWidth={layout === 'article'}
      sidebarDock={SIDEBAR_DOCK}
      mainId="docs-article"
      header={
        <SiteHeader
          brand={<span className={styles.brand}>{PRODUCT_NAME}</span>}
          sections={SECTIONS}
          currentHref={DOCS_ROUTES.index}
          foldBelow="tablet"
          actions={
            <>
              {/* Wire it to your command palette: CommandPalette from rift-ds,
                  opened from here and from Cmd+K. */}
              <CommandPaletteTrigger label="Search the docs" size="compact" />
              <ThemeToggle showLabels={false} size="compact" />
            </>
          }
          condensedActions={
            <>
              {/* The same two at their narrowest, for a phone: the bar uses
                  these before it folds. */}
              <CommandPaletteTrigger label="Search the docs" size="compact" iconOnly />
              <ThemeToggle size="compact" cycle />
            </>
          }
        />
      }
      sidebar={
        <SideNav
          items={NAV}
          size="compact"
          scrollable
          currentHref={currentHref}
        />
      }
      asidePlacement="edge"
      aside={<AnchorNav fromHeadings={{ root: '#docs-article', selector: 'h2' }} variant="floating" />}
      footer={
        <SiteFooter
          linkComponent={linkComponent}
          brand={PRODUCT_NAME}
          description="Components and guides for building the Acme app."
          columns={FOOTER_COLUMNS}
          legal={`© ${PRODUCT_NAME}.`}
        />
      }
    >
      {breadcrumb && <Breadcrumb items={breadcrumb} overflow="collapse" linkComponent={linkComponent} />}
      <div className={styles.article}>{children}</div>
      <BackToTop focusTarget="docs-article" />
    </SiteLayout>
  );
}
