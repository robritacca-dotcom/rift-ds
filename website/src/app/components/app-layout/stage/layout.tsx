import type { Metadata } from "next";

/* A stage of placeholder content in a fictional product, drawn for the frames
   on the App layout and Drawer pages, so it is kept out of search (noindex,
   no canonical, no sitemap entry) and out of the chat corpus (EXCLUDED_ROUTES
   in scripts/generate-site-corpus.mjs). /components/app-layout is its indexed
   home. */
export const metadata: Metadata = {
  title: "App layout stage",
  description: "The app shell in one layout, with a docked chat, a floating chat or a docked panel.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
