import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: home chat",
  description:
    "The AI chat frame the home page used to play, kept so it can go back.",
  // Noindex by design: a labs test page, deliberately outside the IA — no
  // nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsHomeChatLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
