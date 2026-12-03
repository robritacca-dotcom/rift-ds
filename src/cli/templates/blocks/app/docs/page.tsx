/**
 * The docs index block: the front page of a docs section, in the same docs
 * shell as the docs block's article. A title with the section's outside
 * links beside it, a lead and an introduction, then a grid of cards per
 * group, each card a page of the section with a small drawing of what it
 * covers. Replace the groups with your own sections and their pages.
 *
 * This page and the docs block's page link to each other: the Installation
 * card opens it, and its breadcrumb comes back here. `init block docs-index`
 * writes both, and `init block docs` does too.
 */

import { Card } from 'rift-ds/components/Card/Card';
import { Heading } from 'rift-ds/components/Heading/Heading';
import { Icon } from 'rift-ds/components/Icon/Icon';
import { Link } from 'rift-ds/components/Link/Link';
import { Prose } from 'rift-ds/components/Prose/Prose';
import { DocsShell } from '../../components/blocks/DocsShell';
import { DOCS_ROUTES } from '../../components/blocks/docsRoutes';
import styles from './page.module.css';

interface DocsCard {
  title: string;
  href: string;
  /** The Material Symbols glyph drawn on the card, written in full so a font cut can find it. */
  icon: string;
}

/** The section's pages, in groups, each group under its own heading. */
const GROUPS: { title: string; cards: DocsCard[] }[] = [
  {
    title: 'Get started',
    cards: [
      { title: 'Introduction', href: '#introduction', icon: 'waving_hand' },
      { title: 'Installation', href: DOCS_ROUTES.guide, icon: 'download' },
      { title: 'Theming', href: '#theming', icon: 'palette' },
      { title: 'CLI', href: '#cli', icon: 'terminal' },
    ],
  },
  {
    title: 'Reference',
    cards: [
      { title: 'Components', href: '#components', icon: 'widgets' },
      { title: 'Forms', href: '#guide-forms', icon: 'edit_note' },
      { title: 'Server rendering', href: '#guide-server-rendering', icon: 'dns' },
      { title: 'Changelog', href: '#changelog', icon: 'history' },
    ],
  },
];

export default function DocsIndexPage() {
  return (
    <DocsShell currentHref={DOCS_ROUTES.index} layout="index">
      <header className={styles.header}>
        <Heading level={1} tier="display-2">
          Docs
        </Heading>
        {/* The section's places outside these pages: the source, the
            changelog, a design file. */}
        <nav className={styles.links} aria-label="Elsewhere">
          <Link variant="standalone" size="compact" href="#changelog" iconLeft="history">
            Changelog
          </Link>
          <Link variant="standalone" size="compact" href="https://example.com/acme" external>
            Source
          </Link>
        </nav>
      </header>

      <section className={styles.intro}>
        <p className={styles.lead}>Everything you need to build with Acme</p>
        <Prose>
          <p>
            Install the package, set up the theme, then pick the components your screens need. Each page
            starts with a working example you can copy, and ends with every prop it takes.
          </p>
        </Prose>
      </section>

      {GROUPS.map((group) => (
        <section key={group.title} className={styles.group}>
          <Heading level={2} anchor>
            {group.title}
          </Heading>
          <ul className={styles.grid}>
            {group.cards.map((card) => (
              <li key={card.title} className={styles.item}>
                <Card title={card.title} href={card.href} className={styles.card}>
                  <Icon name={card.icon} size="1200" tone="neutral" />
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DocsShell>
  );
}
