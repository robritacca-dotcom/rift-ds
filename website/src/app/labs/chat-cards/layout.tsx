import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: chat cards",
  description: "Every card a chat reply can carry today, in each state a conversation shows it in, light and dark side by side.",
  // Noindex by design: a labs test page, deliberately outside the IA: no
  // nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsChatCardsLayout({ children }: { children: ReactNode }) {
  return children;
}
