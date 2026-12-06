import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: sketchbook merchant sales",
  description:
    "The merchant sales template, working as it does on its own page, drawn in the sketchbook's hand-drawn theme.",
  // Noindex by design: a labs theme experiment, deliberately outside the
  // IA: no nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsSketchbookMerchantLayout({ children }: { children: ReactNode }) {
  return children;
}
