import type { Metadata } from "next";
import { pageOpenGraph } from "@/config/navigation";

// /feedback is a standalone top-level page like /privacy: it lives in no
// sidebar array and is linked from the footer only, so its metadata is a
// literal rather than pageMetadata().
const title = "Feedback";
const description =
  "Send feedback or a request about a component, a template or the site, or join the Discord.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/feedback" },
  openGraph: pageOpenGraph(title, description, "/feedback"),
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
