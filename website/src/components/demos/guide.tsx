/**
 * The layout the Rift demo's How it works pages share: sections a rule apart, and
 * rows that set a few words beside a picture of what they describe. The pictures
 * are guidePictures.tsx, the library's own components at the moment described.
 */
import type { ReactNode } from "react";
import NextLink from "next/link";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Link } from "rift-ds/components/Link/Link";
import { Prose } from "rift-ds/components/Prose/Prose";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import styles from "./guide.module.css";

/**
 * One section of a guide page, set the way the documentation's pages set theirs (design.md, Section Dividers): the
 * library's SectionTitle, whose heading carries the rule beneath it, a line or two under that, then the content. No
 * rule is drawn between sections: the heading's own is the only separator. A section inside another (`level` 3) wears
 * the documentation's sub-heading and no rule: it is a part of its section, not a new one.
 */
export function GuideSection({ id, title, lead, children, level = 2 }: { id: string; title: string; lead?: ReactNode; children?: ReactNode; /** 2 for a section of the page, 3 for one inside a section. */ level?: 2 | 3 }) {
  return (
    <section className={level === 2 ? styles.section : styles.subsection} aria-labelledby={id}>
      {level === 2 ? (
        <SectionTitle title={title} anchor={id} />
      ) : (
        <h3 className={styles.partTitle} id={id}>
          {title}
        </h3>
      )}
      {lead && <p className={styles.lead}>{lead}</p>}
      {children}
    </section>
  );
}

/** A label over a part of a section: what a list or a table under it is. */
export function GuideLabel({ children }: { children: ReactNode }) {
  return <h4 className={styles.label}>{children}</h4>;
}

export interface GuideRow {
  id: string;
  title: string;
  /** What it means, in a sentence or two. */
  text: ReactNode;
  /** What stands beside the words. */
  aside: ReactNode;
  links?: readonly { href: string; label: string }[];
}

/** Words beside pictures, a rule between rows. `numbered` when the order matters. */
export function GuideRows({ label, rows, numbered = false, level = 2 }: { /** The rows' heading level: 3 inside a section. */ level?: 2 | 3; /** The list's accessible name. */ label: string; rows: readonly GuideRow[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className={styles.rows} aria-label={label}>
      {rows.map((row, at) => (
        <li key={row.id} className={styles.rowItem}>
          <div className={styles.words}>
            {numbered && (
              <span className={styles.number} aria-hidden="true">
                {at + 1}
              </span>
            )}
            <div className={styles.wordsBody}>
              <Heading level={level} tier="heading-3" id={row.id}>
                {row.title}
              </Heading>
              <Prose>{typeof row.text === "string" ? <p>{row.text}</p> : row.text}</Prose>
              {row.links && <GuideLinks links={row.links} />}
            </div>
          </div>
          <div className={styles.aside}>{row.aside}</div>
        </li>
      ))}
    </List>
  );
}

/** The pages that go deeper. */
export function GuideLinks({ links }: { links: readonly { href: string; label: string }[] }) {
  return (
    <div className={styles.links}>
      {links.map((link) => (
        <Link /* density: compact by design, a link list on a reading page */ key={link.href} href={link.href} variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
          {link.label}
        </Link>
      ))}
    </div>
  );
}
