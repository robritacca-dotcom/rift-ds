/**
 * Labs: scheduling, as an app. The scheduling lab's calendar and people
 * timeline inside the template family's app shell (TemplateShell: the
 * rail, the app bar, the docked mock assistant), so the views can be judged
 * as a product screen rather than as cards on a bench. The rail's Calendar
 * and People rows switch the main area between the two.
 *
 * Like the bench, this route is noindex, chromeless (CHROMELESS_ROUTES) and
 * excluded from the chat corpus (EXCLUDED_ROUTES in generate-site-corpus.mjs).
 * Every name and event is fictional.
 */

import { SchedulingApp } from "./SchedulingApp";

export const metadata = {
  title: "Labs: scheduling app",
  description: "The scheduling lab's calendar and people timeline inside an app shell.",
  // Noindex by design: a labs test page, outside the nav, sitemap and corpus.
  robots: { index: false, follow: false },
};

export default function LabsSchedulingAppPage() {
  return <SchedulingApp />;
}
