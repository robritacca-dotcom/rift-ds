import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: sketchbook",
  description:
    "A dashboard drawn in marker on notebook paper: the library's components re-skinned by tokens alone, with a handwriting face and wobbly ink.",
  // Noindex by design: a labs theme experiment, deliberately outside the
  // IA: no nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsSketchbookLayout({ children }: { children: ReactNode }) {
  return children;
}
