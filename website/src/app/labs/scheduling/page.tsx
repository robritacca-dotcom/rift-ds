/**
 * Labs: scheduling. The workbench for the calendar and scheduling uplift:
 * a shared engine (engine/: wall-clock time, the overlap layout, free and
 * busy, locale formats, the clock) and, phase by phase, the views built on
 * it (a vertical time grid, a horizontal people timeline, month, year,
 * agenda) until the pieces settle enough to become library components.
 *
 * Phase 0 draws the engine's raw output, so the layout maths can be judged
 * by eye before any view is built on it.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs). Every name and event
 * in it is fictional.
 */

import { SchedulingBench } from "./SchedulingBench";

export const metadata = {
  title: "Labs: scheduling",
  description:
    "The scheduling bench: a shared engine for time grids, people timelines and free time, and the views built on it.",
  // Noindex by design: a labs test page, outside the nav, sitemap and corpus.
  robots: { index: false, follow: false },
};

export default function LabsSchedulingPage() {
  return <SchedulingBench />;
}
