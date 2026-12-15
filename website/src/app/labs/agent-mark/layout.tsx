import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: agent mark",
  description: "The connected agent's mark: a third-party agent's logo with a ring that shows the same states as the first-party AgentStatus.",
  // Noindex by design: a labs test page, deliberately outside the IA: no
  // nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsAgentMarkLayout({ children }: { children: ReactNode }) {
  return children;
}
