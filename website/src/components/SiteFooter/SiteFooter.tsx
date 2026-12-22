import Link from "next/link";
import type { ReactNode } from "react";
import BrandMark from "@/components/BrandMark/BrandMark";
import { AUTHOR_NAME, AUTHOR_URL, BRAND_NAME } from "@/config/brand.generated";
import { getSectionItems, docsSidebarLinks, foundationsSidebarLinks } from "@/config/navigation";
import { SOCIAL_PROFILES, PROJECT_LINKS } from "@/config/social";
import { InstagramIcon, LinkedInIcon, XIcon } from "../BrandIcons/BrandIcons";
import styles from "./SiteFooter.module.css";

/**
 * SiteFooter — the sitemap footer: a brand block (mark, name, social
 * icons) beside four columns holding five link groups (Site hand-curated
 * below, three from the nav config, Elsewhere from social.ts), then a
 * quiet bottom row carrying the copyright and the author credit.
 * Server component; column data resolves once at module scope.
 */

/* For agents is /llms.txt, the index of the markdown contracts, the schemas,
   the token files and the MCP endpoint, so every page carries one plain link
   to it. It is a text file, not a page, so it is a plain anchor (`file`). */
const siteLinks = [
  { href: "/", label: "Home" },
  { href: "/feedback", label: "Feedback" },
  { href: "/privacy", label: "Privacy" },
  { href: "/llms.txt", label: "For agents", file: true },
];

// The top-level sections, one row each — derived from the nav config.
const designSystemLinks = getSectionItems().map(({ href, label, desktopOnly }) => ({
  href,
  label,
  desktopOnly,
}));

const docsLinks = docsSidebarLinks
  .filter((link) => !link.index)
  .map(({ href, label }) => ({ href, label }));

// Skip the index link; /foundations itself sits in the DS column.
const foundationLinks = foundationsSidebarLinks
  .filter((link) => !link.index)
  .map(({ href, label }) => ({ href, label }));

const SOCIAL_ICONS: Record<string, ReactNode> = {
  LinkedIn: <LinkedInIcon />,
  X: <XIcon />,
  Instagram: <InstagramIcon />,
};

/* The icon row skips GitHub (the Elsewhere column already links it) and
   Email (the site publishes no direct contact channel for the maintainer:
   feedback goes through /feedback, and the repository is the way to reach
   the project). */
const socialIconProfiles = SOCIAL_PROFILES.filter(
  (profile) => profile.label in SOCIAL_ICONS
);

function LinkColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string; desktopOnly?: boolean; file?: boolean }[];
}) {
  return (
    <div className={styles.column}>
      <h2 className={styles.columnTitle}>{title}</h2>
      <ul className={styles.columnList}>
        {links.map((link) => (
          <li
            key={link.href}
            className={link.desktopOnly ? styles.desktopOnly : undefined}
          >
            {link.file ? (
              <a href={link.href} className={styles.link}>
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className={styles.link}>
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      {/* Brand block + links. The brand block is exactly as wide as the
          site frame's sidebar and its column gap, so the link grid starts
          on the same line the page's content does — on the pages that have
          a rail, and identically on the pages that don't. */}
      <div className={styles.body}>
        <div className={styles.brand}>
          <Link href="/" className={styles.brandMark} aria-label={`${BRAND_NAME}, home`}>
            <BrandMark />
            <span className={styles.brandName}>{BRAND_NAME}</span>
          </Link>
          <ul className={styles.socialRow}>
            {socialIconProfiles.map((profile) => (
              <li key={profile.label}>
                <a
                  href={profile.href}
                  className={styles.socialLink}
                  aria-label={profile.label}
                  target="_blank"
                  rel="noreferrer"
                >
                  {SOCIAL_ICONS[profile.label]}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav className={styles.columns} aria-label="Footer">
          {/* The two shortest groups share the first column, so four
              columns cover five groups — the same trick that keeps the
              column heights from running away from each other. */}
          <div className={styles.columnStack}>
            <LinkColumn title="Site" links={siteLinks} />
            <LinkColumn title="Design system" links={designSystemLinks} />
          </div>
          <LinkColumn title="Docs" links={docsLinks} />
          <LinkColumn title="Foundations" links={foundationLinks} />
          <div className={styles.column}>
            <h2 className={styles.columnTitle}>Elsewhere</h2>
            <ul className={styles.columnList}>
              {PROJECT_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className={styles.link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {link.label}
                    <span
                      className={`material-symbols-rounded ${styles.externalIcon}`}
                      aria-hidden="true"
                    >
                      open_in_new
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>

      <div className={styles.bottomBar}>
        <p className={styles.bottomText}>
          &copy; {new Date().getFullYear()} {BRAND_NAME} · Package MIT licensed
        </p>
        {/* The author credit. Its own row item rather than a third clause
            on the copyright line, so the name reads as a credit rather than
            as part of the licence note. */}
        <p className={styles.bottomText}>
          Designed and built by{" "}
          <a
            href={AUTHOR_URL}
            className={styles.authorLink}
            target="_blank"
            rel="noreferrer"
          >
            {AUTHOR_NAME}
          </a>
        </p>
      </div>
    </footer>
  );
}
