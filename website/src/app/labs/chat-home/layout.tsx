import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: the agent as a page",
  description:
    "The merchant sales screen with an Agent page in its nav: the chat as the page, its history the secondary nav beside the app rail.",
  // Noindex by design: a labs test page outside the IA, no nav, no
  // sitemap, no corpus (see EXCLUDED_ROUTES in scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsChatHomeLayout({ children }: { children: ReactNode }) {
  return children;
}
