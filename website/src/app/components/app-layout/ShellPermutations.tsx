"use client";

/**
 * The app shell drawn live in a frame, with a switch for the layout and one
 * for what sits beside the page: the real shell, on its stage route
 * (stage/page.tsx), in the scaled window the templates gallery uses. A docked
 * chat is fixed to the window, so a frame with a window of its own is the only
 * honest way to show it inside a page. The picture links to the stage full
 * screen, where everything in it works.
 */

import { useState } from "react";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { TemplateFrame } from "@/components/TemplateFrame/TemplateFrame";
import { stageHref, type Stage, type StageLayout } from "./stage/stage";
import styles from "./page.module.css";

const LAYOUTS: { value: StageLayout; label: string }[] = [
  { value: "flush", label: "Flush" },
  { value: "floating", label: "Floating" },
  { value: "inset", label: "Inset" },
];

export type ShellView = { value: string; label: string } & Pick<Stage, "chat" | "panel">;

export function ShellPermutations({ views, title, viewsLabel }: { /** What the second switch offers; the first is shown at mount. */ views: ShellView[]; /** Names the frame, and the full-screen link. */ title: string; /** The second switch's accessible name. */ viewsLabel: string }) {
  const [layout, setLayout] = useState<StageLayout>("inset");
  const [view, setView] = useState(views[0].value);
  const shown = views.find((row) => row.value === view) ?? views[0];
  return (
    <div className={styles.permutations}>
      <div className={styles.permutationSwitches}>
        <SegmentedControl size="compact" aria-label="Layout" segments={LAYOUTS} value={layout} onValueChange={(next) => setLayout(next as StageLayout)} />
        {views.length > 1 && <SegmentedControl size="compact" aria-label={viewsLabel} segments={views.map(({ value, label }) => ({ value, label }))} value={view} onValueChange={setView} />}
      </div>
      <TemplateFrame href={stageHref({ layout, chat: shown.chat, panel: shown.panel })} title={title} device="desktop" />
    </div>
  );
}
