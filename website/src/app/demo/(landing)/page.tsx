import { Button } from "rift-ds/components/Button/Button";
import { sectionLandingMetadata } from "@/config/navigation";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import DemoShowcase from "./DemoShowcase";
import styles from "./page.module.css";

/**
 * /demo: the Rift demo's landing page, with the site's header and footer. No
 * sidebar and no card grid of screens: a screen's whole point is the full
 * view, so the page shows each one in a carousel (live, or as a still on a phone), and the preview is the
 * navigation. The app itself starts at /demo/dashboard, in the (rift) group
 * beside this one; the screens shown here come from its registry
 * (data/demos/registry.json, every page with a `tryThis`).
 */
// Page-level, so it never cascades to the sub-pages (see sectionLandingMetadata).
export const metadata = sectionLandingMetadata("/demo");

export default function DemoLandingPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Demo</h1>
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>One working app, with the AI already in it</p>
        <p className={styles.introBody}>
          The Rift demo is a store’s back office built from the library. You can change it by hand,
          ask Rift AI to change it, or connect your own agent and watch it work on the same records.
          The store and its customers are made up, so change anything you like.
        </p>
        <div className={styles.introActions}>
          <Button href="/demo/dashboard" variant="primary" label="Open the demo" iconRight="open_in_new" target="_blank" rel="noopener noreferrer" />
          <Button href="/demo/how-it-works/connect" variant="secondary" tone="neutral" label="Connect your agent" iconRight="open_in_new" target="_blank" rel="noopener noreferrer" />
        </div>
      </div>

      <div className={`${styles.showcaseSection} animate-in animate-delay-2`}>
        <DemoShowcase />
      </div>

    </div>
  );
}
