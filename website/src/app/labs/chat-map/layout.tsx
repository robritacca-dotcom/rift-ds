import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: chat map",
  description: "Every card a chat on this site can draw, mapped to what a person says, the tool that runs and the chats that have it.",
  // Noindex by design: a labs test page, deliberately outside the IA: no
  // nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsChatMapLayout({ children }: { children: ReactNode }) {
  return children;
}
