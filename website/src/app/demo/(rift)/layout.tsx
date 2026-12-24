/**
 * The Rift demo's routes (data/demos/registry.json lists the pages). Chromeless
 * (src/config/chromeless.ts): the demo brings its own app shell, the library's
 * AppLayout, so the site's header, footer and chat would sit inside the app being
 * shown. The providers and the frame here (the store, the edits, the chat, the
 * rail and its panel) carry across the demo's pages, which render only their content. Kept out of search until the demo is complete.
 */

import type { Metadata } from "next";
import { demoById } from "@/data/demos";
import { importedThemeScript } from "@/lib/theme/imported-theme-script";
import { RiftDemoFrame, RiftDemoProviders } from "@/components/demos/RiftDemo";

const demo = demoById("rift")!;

export const metadata: Metadata = {
  title: { default: demo.label, template: `%s · ${demo.label}` },
  description: demo.pitch,
  robots: { index: false, follow: false },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <RiftDemoProviders>
      {/* As the root layout's own pre-paint script is: raw HTML, so it runs as the page is parsed and React leaves it alone. */}
      <div hidden dangerouslySetInnerHTML={{ __html: `<script>${importedThemeScript}</script>` }} />
      <RiftDemoFrame>{children}</RiftDemoFrame>
    </RiftDemoProviders>
  );
}
