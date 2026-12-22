'use client';

/**
 * The shell the marketing blocks sit in: rift-ds's SiteHeader over the page
 * and a SiteFooter under it, sharing one page width. `Band` is the
 * full-width strip every section of a marketing page is: a surface running
 * edge to edge with its content held to one centred width. This file is
 * yours: rename the product, replace the sections and the footer's columns
 * with your own.
 *
 * A page is a stack of bands. Alternate `surface` between `page` and
 * `raised` to separate one section from the next with no rule between
 * them, and pass `width="narrow"` for a band of reading copy (a FAQ, a
 * closing line). `backdrop` puts a scene behind the header and the first
 * band, where it fades into the page.
 */

import type { ReactNode } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { useLinkComponent } from 'rift-ds/behaviors/LinkProvider';
import { SiteFooter, type SiteFooterColumn } from 'rift-ds/components/SiteFooter/SiteFooter';
import { SiteHeader, type SiteHeaderSection } from 'rift-ds/components/SiteHeader/SiteHeader';
import { ThemeToggle } from 'rift-ds/components/ThemeToggle/ThemeToggle';
import styles from './MarketingShell.module.css';

/** The product's name, shown in the header and the footer. */
const PRODUCT_NAME = 'Acme';

/**
 * How wide the page's column runs: `narrow` (1200px), `default` (1440px)
 * or `wide` (1680px). The header, every band and the footer read it, so
 * they share one pair of edges.
 */
const PAGE_WIDTH: 'narrow' | 'default' | 'wide' = 'narrow';

/**
 * The header's sections. Point each `href` at the route it opens in your
 * app (the placeholders are fragments, so the block works before those
 * routes exist), and give one a `mega` menu when it has pages of its own.
 */
const SECTIONS: SiteHeaderSection[] = [
  { id: 'product', label: 'Product', href: '#product' },
  { id: 'pricing', label: 'Pricing', href: '#pricing' },
  { id: 'docs', label: 'Docs', href: '#docs' },
];

/** The footer's sitemap: the other blocks' routes where a block writes the page, and a fragment as a placeholder where none does yet. */
const FOOTER_COLUMNS: SiteFooterColumn[] = [
  {
    label: 'Product',
    links: [
      { label: 'Overview', href: '/landing' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Changelog', href: '#changelog' },
    ],
  },
  {
    label: 'Resources',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Guides', href: '/guide' },
      { label: 'Status', href: '#status' },
    ],
  },
  {
    label: 'Company',
    links: [
      { label: 'About', href: '#about' },
      { label: 'Careers', href: '#careers' },
      { label: 'Contact', href: '#contact' },
    ],
  },
];

export interface MarketingShellProps {
  /** The path of the page being shown, which marks its section in the header. */
  currentHref?: string;
  /** A scene behind the top of the page, such as a ShaderScene. It shows in dark mode, which shaders are drawn for, and is hidden from assistive technology. */
  backdrop?: ReactNode;
  /** The page: a stack of bands. */
  children: ReactNode;
}

export function MarketingShell({ currentHref, backdrop, children }: MarketingShellProps) {
  /* SiteFooter renders on the server and takes its link component as a
     prop, so the footer's links route through the app's links (RiftRoot's
     LinkProvider) like the header's do. */
  const linkComponent = useLinkComponent();
  return (
    <div className={styles.shell} data-ds-width="contained" data-ds-contained={PAGE_WIDTH}>
      {backdrop ? (
        <div className={styles.backdrop} aria-hidden="true">
          {backdrop}
        </div>
      ) : null}
      <SiteHeader
        brand={<span className={styles.brand}>{PRODUCT_NAME}</span>}
        sections={SECTIONS}
        currentHref={currentHref}
        width="contained"
        actions={<ThemeToggle size="compact" cycle />}
        wideActions={
          <>
            <Button variant="tertiary" label="Sign in" href="/sign-in" />
            <Button variant="primary" label="Get started" href="/sign-up" />
          </>
        }
        drawerFooter={
          <>
            <Button variant="secondary" tone="neutral" label="Sign in" href="/sign-in" />
            <Button variant="primary" label="Get started" href="/sign-up" />
          </>
        }
      />
      <main className={styles.main}>{children}</main>
      {/* The footer sits in the same column as the bands. */}
      <div className={`${styles.inner} ${styles.footer}`}>
        <SiteFooter
          brand={<span className={styles.brand}>{PRODUCT_NAME}</span>}
          description="The one place your team plans, ships and learns."
          columns={FOOTER_COLUMNS}
          legal={`© ${PRODUCT_NAME}, Inc.`}
          linkComponent={linkComponent}
        />
      </div>
    </div>
  );
}

export interface BandProps {
  /** The strip's fill: the page's own, or the raised surface that sets a section apart. */
  surface?: 'page' | 'raised';
  /** How wide the content runs: the page's width, or a reading measure. */
  width?: 'default' | 'narrow';
  /** How much room the strip gives above and below its content. */
  spacing?: 'default' | 'large';
  /** An id on the section, for a link to it. */
  id?: string;
  /** Names the section for assistive technology when it has no heading of its own. */
  'aria-label'?: string;
  children: ReactNode;
}

export function Band({ surface = 'page', width = 'default', spacing = 'default', id, children, ...rest }: BandProps) {
  const classes = [
    styles.band,
    surface === 'raised' ? styles.bandRaised : '',
    spacing === 'large' ? styles.bandLarge : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <section id={id} className={classes} aria-label={rest['aria-label']}>
      <div className={width === 'narrow' ? `${styles.inner} ${styles.innerNarrow}` : styles.inner}>{children}</div>
    </section>
  );
}
