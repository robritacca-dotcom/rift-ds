"use client";

/**
 * A record beside the page, for every demo (design.md's Drawer spec: a record
 * opens beside the page, and its page is the same record). A demo describes
 * each kind of record once, as `RecordParts`; its docked panel draws them one
 * under another (RecordStack) or under tabs (RecordTabs), and its page in two
 * columns (RecordColumns).
 * `useRecordPanel` holds what is open, the trail through it, and the way the
 * reader came when a record goes on to its full page. Links that open one are
 * RecordLink's.
 */

import React, { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { stepInto, trailTo } from "rift-ds/behaviors/useTrail";
import { Alert } from "rift-ds/components/Alert/Alert";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { Arrives, arrivalBlock } from "./arrival";
import styles from "./records.module.css";

type Size = "default" | "compact";

/** A record's drawn parts. In the panel they follow one another in this order; on the page those marked `aside` stand in a column beside the rest. */
export type RecordParts = {
  title: string;
  description: string;
  banner?: { variant: "info" | "positive" | "warning" | "error" | "neutral"; title: string; description: string } | null;
  sections: { id: string; title?: string; /** The panel's tab it sits under, for a panel drawn with RecordTabs; sections naming the same one share it. */ tab?: string; aside?: boolean; /** On a card of its own on the page. */ boxed?: boolean; body: React.ReactNode }[];
};

/** A record by the page that lists its kind, and its id. */
export type PanelRecord = { page: string; id: string };

/** The way the reader clicked to a record's page. */
export type RecordWay<R extends PanelRecord> = { /** The page the reader set out from, by its id. */ root: string; steps: readonly R[] };

export interface RecordPanelState<R extends PanelRecord> {
  /** The record open in the panel beside the page: the chat says it is looking at it, and "this invoice" means it. */
  beside: R | null;
  /**
   * Opens a record in the panel, or closes it with null. `open`, the default, starts the trail afresh, as a link on the page does.
   * `into` is a link pressed inside the panel: it adds the record to the trail, or steps back to it when the trail already holds it.
   */
  setBeside: (record: R | null, how?: "open" | "into") => void;
  /** The way to the record in the panel: every record opened from inside it, in order, ending on the one in view. */
  besideTrail: readonly R[];
  /**
   * The way the reader clicked to the record page on screen, when they came through the panel: the page they set out from, then every record on the way,
   * ending on this one. Null on any other page, and after a press on the rail, which starts again.
   */
  way: RecordWay<R> | null;
  /** Called as the panel's record goes on to its full page: the way so far, with the panel's trail added, goes with it. */
  carryWay: () => void;
  /** Opens the record an address names, from the page (`open`) or from inside the panel (`into`); false when it names none, or is the page on screen. */
  openRecord: (href: string, how?: "open" | "into") => boolean;
}

const NO_TRAIL: readonly never[] = [];
/** Two steps of a trail are the same record, whatever else they carry (opened to be edited, say). */
const sameRecord = (a: PanelRecord, b: PanelRecord) => a.page === b.page && a.id === b.id;

/** What is open beside the page. `recordAt` reads the record whose own page an address is, and `pageAt` the id of the page an address belongs to; both are stable functions. */
export function useRecordPanel<R extends PanelRecord>({ recordAt, pageAt }: { recordAt: (path: string) => R | null; pageAt: (path: string) => string }): RecordPanelState<R> {
  const pathname = usePathname();
  /* The panel belongs to the page it was opened on, so moving page closes it. */
  const [opened, setOpened] = React.useState<{ trail: readonly R[]; path: string } | null>(null);
  const besideTrail = useMemo<readonly R[]>(() => (opened?.path === pathname ? opened.trail : NO_TRAIL), [opened, pathname]);
  const beside = besideTrail.at(-1) ?? null;
  const setBeside = React.useCallback<RecordPanelState<R>["setBeside"]>(
    (record, how = "open") =>
      setOpened((was) => {
        if (!record) return null;
        const trail: readonly R[] = was?.path === pathname ? was.trail : NO_TRAIL;
        return { trail: how === "open" ? [record] : stepInto(trail, record, sameRecord), path: pathname };
      }),
    [pathname],
  );
  /* The way to a record's page lasts while the reader stays on record pages it holds; any other page (a press on the rail) ends it. */
  const [journey, setJourney] = React.useState<(RecordWay<R> & { /** The page it was carried from, where it waits for the record's page to arrive. */ from: string }) | null>(null);
  const onRecord = useMemo(() => recordAt(pathname), [recordAt, pathname]);
  if (journey && !onRecord && pathname !== journey.from) setJourney(null);
  const way = useMemo(() => {
    if (!journey || !onRecord) return null;
    const steps = trailTo(journey.steps, onRecord, sameRecord);
    return steps && { root: journey.root, steps };
  }, [journey, onRecord]);
  const carryWay = React.useCallback(() => {
    const base: RecordWay<R> = way ?? (onRecord ? { root: onRecord.page, steps: [onRecord] } : { root: pageAt(pathname), steps: [] });
    setJourney({ root: base.root, steps: [...base.steps, ...besideTrail], from: pathname });
  }, [way, onRecord, pageAt, pathname, besideTrail]);
  const openRecord = React.useCallback(
    (href: string, how: "open" | "into" = "open") => {
      const record = href === pathname ? null : recordAt(href);
      if (!record) return false;
      setBeside(record, how);
      return true;
    },
    [pathname, recordAt, setBeside],
  );
  return useMemo(() => ({ beside, setBeside, besideTrail, way, carryWay, openRecord }), [beside, setBeside, besideTrail, way, carryWay, openRecord]);
}

/** A record's parts in the panel: its banner, then every section under the last. */
export function RecordStack({ parts, size }: { parts: RecordParts; size: Size }) {
  return (
    <div className={styles.column}>
      {parts.banner ? <Alert size={size} {...parts.banner} /> : null}
      {parts.sections.map(({ id, title, body }, i) => (
        <section key={id} className={styles.section}>
          {/* The panel's own title names the section it opens on. */}
          {title && i > 0 ? (
            <Heading level={3} tier="title-body">
              {title}
            </Heading>
          ) : null}
          {body}
        </section>
      ))}
    </div>
  );
}

/**
 * A record's parts in the panel, under tabs: its banner stays over them, since it matters whichever is open. A section's title
 * shows only where the tab does not already say it. The host holds the tab picked, so the next record opens on the same one;
 * a record without it opens on its first. One tab's worth of parts is drawn as the stack.
 */
export function RecordTabs({ parts, size, tab, onTabChange }: { parts: RecordParts; size: Size; tab: string | null; onTabChange: (tab: string) => void }) {
  const names = [...new Set(parts.sections.flatMap((section) => section.tab ?? []))];
  const current = tab && names.includes(tab) ? tab : names[0];
  const tabbed = names.length > 1;
  /* Registered, so Rift AI and an agent turn to a tab as the reader does. */
  useAppControl(tabbed ? { id: "record.tab", label: "Record panel: tab", does: "Turns the open record's panel to one of its tabs.", values: names, value: current, set: onTabChange } : null);
  if (!tabbed) return <RecordStack parts={parts} size={size} />;
  return (
    <div className={styles.column}>
      {parts.banner ? <Alert size={size} {...parts.banner} /> : null}
      <div>
        <Tabs
          aria-label={`${parts.title}, sections`}
          size={size}
          value={current}
          onValueChange={onTabChange}
          tabs={names.map((name) => ({
            value: name,
            label: name,
            content: (
              <div className={styles.column}>
                {parts.sections
                  .filter((section) => section.tab === name)
                  .map(({ id, title, body }) => (
                    <section key={id} className={styles.section}>
                      {title && title !== name ? (
                        <Heading level={3} tier="title-body">
                          {title}
                        </Heading>
                      ) : null}
                      {body}
                    </section>
                  ))}
              </div>
            ),
          }))}
        />
      </div>
    </div>
  );
}

/** A record's parts on its own page: its banner, then two columns, what it is made of beside its facts. `empty` stands in when it is made of nothing yet. */
export function RecordColumns({ parts, held, size, empty }: { /** The same sections drawn loading, held in place until each arrives (arrival.tsx). */ held?: RecordParts; parts: RecordParts; size: Size; empty: string }) {
  const draw = (sections: RecordParts["sections"]) =>
    sections.map((section) => {
      const order = parts.sections.indexOf(section);
      const waiting = held?.sections[order];
      return waiting ? <Arrives key={section.id} order={order}>{(loading) => drawSection(loading ? waiting : section)}</Arrives> : drawSection(section);
    });
  const drawSection = ({ id, title, boxed, body }: RecordParts["sections"][number]) => {
      const content = (
        <>
          {title ? (
            <Heading level={2} tier="title-body">
              {title}
            </Heading>
          ) : null}
          {body}
        </>
      );
      return boxed ? (
        <Panel key={id} bordered>
          {content}
        </Panel>
      ) : (
        <section key={id} className={styles.section}>
          {content}
        </section>
      );
    };
  const main = parts.sections.filter((section) => !section.aside);
  return (
    <>
      {parts.banner ? <Alert size={size} {...parts.banner} /> : null}
      <Grid columns={2} minColumnWidth="20rem" className={styles.columns} {...(held ? arrivalBlock : {})}>
        <div className={styles.column}>{main.length ? draw(main) : <EmptyState icon="inbox" title="Nothing here yet" description={empty} size={size} />}</div>
        <div className={styles.column}>{draw(parts.sections.filter((section) => section.aside))}</div>
      </Grid>
    </>
  );
}

/** The two-column grid of a record's page, for a page that fills the columns itself (an editor). */
export const recordColumnsClass = styles.columns;

/** A value with a quieter line under it: what the page's table gives a column of its own, kept in the panel's narrower one. */
export function Under({ children, line, end = false }: { children: React.ReactNode; line?: React.ReactNode; /** In a column that aligns to the end. */ end?: boolean }) {
  return (
    <span className={styles.stacked} data-end={end || undefined}>
      {children}
      {line ? <span className={styles.under}>{line}</span> : null}
    </span>
  );
}

/**
 * A record's facts as the chat's cards list theirs: a quiet label, its value beside it, left-aligned, no rules between.
 * `columns` is for the panel's narrower column: `facts` gives the labels a third of it, so a two-word one keeps to its line, and
 * `amounts` half, with the figures at the far edge, under the totals of a table above.
 */
export const recordFacts = (size: Size, items: { term: string; details: React.ReactNode }[], loading = false, columns?: "facts" | "amounts") => (
  <DescriptionList loading={loading} size={size} layout="inline" termWidth={columns === "amounts" ? "wide" : columns === "facts" ? "default" : "narrow"} align={columns === "amounts" ? "end" : "start"} items={items} />
);
