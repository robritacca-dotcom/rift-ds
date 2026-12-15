import type { ReactNode } from "react";

export const metadata = {
  title: "Labs: MCP button",
  description: "The Rift demo's MCP button as an AiButton: an outside agent's logo at full icon size, its state on the button's ring, in four ring styles.",
  // Noindex by design: a labs test page, deliberately outside the IA: no
  // nav, no sitemap, no corpus (see EXCLUDED_ROUTES in
  // scripts/generate-site-corpus.mjs).
  robots: { index: false, follow: false },
};

export default function LabsMcpButtonLayout({ children }: { children: ReactNode }) {
  return children;
}
