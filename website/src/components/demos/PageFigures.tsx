"use client";

/**
 * What the Rift demo's Orders, Customers and Products pages open with: Key stats,
 * the four figures that matter most there, small enough that the table stays in
 * view, under a filter of their own that says which dates they cover (the table
 * below keeps its own filters). Each card is a figure with its move on the dates
 * before, one fact that explains it, and twelve months to the end of those dates
 * as a line (or, for the open orders, their share of all of them).
 * They run four across, two by two, never three and one. Every number comes from
 * lib/demos/rollups.ts over the ledger with the page's edits laid on it, so a
 * change made anywhere moves them. The Dashboard draws the same data larger (RiftVisuals.tsx).
 */
import { useId, useMemo } from "react";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Sparkline } from "rift-ds/components/Sparkline/Sparkline";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Stat } from "rift-ds/components/Stat/Stat";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { PAGE_FIGURES, STATS_PERIOD_CONTROL, type PageFigure, type PageFiguresPart } from "@/lib/demos/rollups";
import { ordersFrom } from "@/lib/demos/storefronts";
import { Arrives, arrivalBlock, arrivalHead } from "./arrival";
import { useEditedRows } from "./StatBand";
import { useStatsDates } from "./StatsDates";
import styles from "./PageFigures.module.css";

const LOCALE = "en-US";

function FigureCard({ figure: { label, value, delta, trend, good, fact, months, share }, dates, loading }: { loading: boolean; figure: PageFigure; /** The dates it covers, for its drawing's name. */ dates: string }) {
  const density = useTemplateDensity();
  return (
    <Panel bordered className={styles.card} data-chat-source={label}>
      <Heading level={3} tier="title-body">
        {label}
      </Heading>
      <Stat value={value} label={loading ? "\u00a0" : fact} loading={loading} delta={delta} trend={trend} sentiment={trend === good ? "positive" : "negative"} deltaPlacement="auto" />
      <div className={styles.drawing}>
        {months ? <Sparkline data={months} loading={loading} tone={trend === good ? "positive" : trend === "up" || trend === "down" ? "error" : "neutral"} strokeWidth={1} width={200} height={28} className={styles.line} label={`${label}, 12 months to the end of ${dates}`} /> : null}
        {share ? <Meter size={density} variant="info" className={styles.bar} aria-label={`${label}, out of the ${share.max.toLocaleString(LOCALE)} placed in ${dates}`} value={share.value} max={share.max} locale={LOCALE} /> : null}
      </div>
    </Panel>
  );
}

function PageFigures({ part, storefront = null }: { /** The registry part the row is, reported to the assistant as on screen. */ part: PageFiguresPart; /** The one storefront its orders were bought on, as the Orders table is narrowed to it; every order otherwise. */ storefront?: string | null }) {
  useAppContext(part);
  const title = useId();
  const every = useEditedRows();
  const rows = useMemo(() => ordersFrom(every, storefront), [every, storefront]);
  const { period, filter } = useStatsDates({ control: STATS_PERIOD_CONTROL, name: "Key stats", does: "Which dates the page's four key stats cover. The table below keeps its own filters." });
  const cards = useMemo(() => PAGE_FIGURES[part](rows, period), [part, rows, period]).map((figure, at) => (
    <Arrives key={figure.label} order={at}>
      {(loading) => <FigureCard figure={figure} dates={period.dates} loading={loading} />}
    </Arrives>
  ));
  return (
    <Stack as="section" gap="400" aria-labelledby={title} {...arrivalBlock}>
      <Stack direction="row" justify="between" align="center" gap="300" className={arrivalHead}>
        <Heading level={2} tier="heading-3" id={title}>
          {storefront ? `Key stats: ${storefront}` : "Key stats"}
        </Heading>
        {filter}
      </Stack>
      <Grid columns={2} minColumnWidth="26rem">
        <Grid columns={2} minColumnWidth="9rem">{cards.slice(0, 2)}</Grid>
        <Grid columns={2} minColumnWidth="9rem">{cards.slice(2)}</Grid>
      </Grid>
    </Stack>
  );
}

export const OrdersFigures = ({ storefront }: { storefront: string | null }) => <PageFigures part="order-page-kpis" storefront={storefront} />;
export const CustomersFigures = () => <PageFigures part="customer-page-kpis" />;
export const ProductsFigures = () => <PageFigures part="product-page-kpis" />;
