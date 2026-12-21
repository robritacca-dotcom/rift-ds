/**
 * /components/app-layout/stage: one app shell, full screen, in the layout and
 * with the chat and panel its query names (`?layout=inset&chat=docked&panel=open`).
 * Chromeless (CHROMELESS_ROUTES in src/config/chromeless.ts), because a docked
 * chat is fixed to the window: the App layout and Drawer pages show it in a
 * scaled frame (ShellPermutations.tsx), which is the only way to draw the real
 * shell inside a page. ShellStage.tsx owns the values a query may carry.
 */

import { Suspense } from "react";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import QueryStage from "./QueryStage";

export default function AppLayoutStagePage() {
  return (
    <>
      <HiddenBackground />
      {/* The query is read in the browser (QueryStage), so the route is static. */}
      <Suspense fallback={null}>
        <QueryStage />
      </Suspense>
    </>
  );
}
