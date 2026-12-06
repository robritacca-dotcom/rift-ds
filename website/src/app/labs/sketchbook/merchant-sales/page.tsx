/**
 * Labs: the Sketchbook theme over a working product. The merchant sales
 * template, unchanged, with the real Sketchbook theme switched on, to see
 * whether the hand-drawn look survives a dense screen people work in: a
 * KPI band, two charts, a wired order table, the live assistant and its
 * cards. The one lab-only addition is the wobbly pencil retrace over the
 * KPI and chart surfaces.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs).
 */

import MerchantSales from "@/components/templates/MerchantSales/MerchantSales";
import { SketchTheme } from "../_theme/SketchTheme";
import styles from "./SketchMerchant.module.css";

export default function LabsSketchbookMerchantPage() {
  return (
    <SketchTheme wobble className={styles.page}>
      <MerchantSales />
    </SketchTheme>
  );
}
