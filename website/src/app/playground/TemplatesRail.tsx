"use client";

import Image from "next/image";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { blockPreviewPath, catalogueBlocks } from "@/data/blocks";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { FloatingRail } from "./FloatingRail";
import styles from "./TemplatesRail.module.css";
import layout from "./page.module.css";

/* ============================================
   The Blocks view's own panel: a picture of every block to pick the one
   the stage runs.

   The pictures are stills, not live previews, on purpose. A live preview
   is the whole page running in a frame of its own (its document, React,
   its charts and data), so a rail of them would run every page at once
   to show a strip of thumbnails. A still costs one small image, lazy-loaded
   and resized by next/image, and only the picked one runs, in the
   stage's one frame, where the levers reach it. A duotone in the stylesheet
   carries the levers' page and action colours onto the stills; their shapes
   and faces stay the served theme's.
   scripts/capture-template-thumbnails.mjs shoots them, and
   validate-template-thumbnails.mjs holds the folder to this list.
   ============================================ */

/** One page the stage can run. */
interface StageScreen {
  /** Its name in ?block= and in its still's file name. */
  slug: string;
  /** The full-screen route the frame loads. */
  href: string;
  label: string;
  description?: string;
}

/** Every page the stage can run: the catalogue's blocks. */
export const STAGE_SCREENS: StageScreen[] = catalogueBlocks.map(({ name, label, description }) => ({
  slug: name,
  href: blockPreviewPath(name),
  label,
  description,
}));

/** The blocks that took a template's place, so a link to the template still lands. */
const REPLACED: Record<string, string> = {
  "merchant-sales": "dashboard",
  "landing-page": "landing",
  workspace: "calendar",
  "chat-home": "chat",
  "household-accounts": "list",
  "roadmap-planner": "roadmap",
};

export const stageScreen = (slug: string) => STAGE_SCREENS.find((screen) => screen.slug === (REPLACED[slug] ?? slug));

/** The page the view opens on: the fullest of the blocks. */
export const DEFAULT_SCREEN_HREF = (stageScreen("dashboard") ?? STAGE_SCREENS[0]).href;

const thumbnail = (slug: string, mode: string) =>
  `/images/templates/${slug}-${mode === "light" ? "light" : "dark"}.jpg`;

export default function TemplatesRail({
  variant,
  value,
  onValueChange,
  collapsed = false,
  onCollapsedChange,
}: {
  /** The right rail on desktop, or bare content inside the compact Drawer. */
  variant: "panel" | "drawer";
  /** The staged page's href. */
  value: string;
  /** Called with the href of the page picked. */
  onValueChange: (href: string) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}) {
  const mode = useSiteTheme();

  const list = (
    /* One list and nothing beside it, so no section header: a heading
       over the panel's only section would restate the panel's title. */
    <ul className={styles.list}>
        {STAGE_SCREENS.map((screen) => {
          const current = screen.href === value;
          return (
            <li key={screen.href}>
              {/* The chat's rich-content card (MessageCard: the picture
                  inset, the name beneath), wrapped in the button that
                  picks it, since the card itself is not a control. */}
              <button
                type="button"
                className={styles.tile}
                aria-current={current || undefined}
                aria-label={screen.label}
                onClick={() => onValueChange(screen.href)}
              >
                <MessageCard
                  className={styles.card}
                  media={
                    <span className={styles.still} data-mode={mode === "light" ? "light" : "dark"}>
                      <Image
                        src={thumbnail(screen.slug, mode)}
                        alt=""
                        width={720}
                        height={450}
                        sizes="244px"
                        className={styles.image}
                      />
                    </span>
                  }
                  title={screen.label}
                  meta={screen.description}
                />
              </button>
            </li>
          );
        })}
    </ul>
  );

  if (variant === "drawer") {
    return <div className={layout.drawerControls}>{list}</div>;
  }

  return (
    <FloatingRail
      side="right"
      label="Block picker"
      title="Blocks"
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange ?? (() => {})}
      onReset={() => onValueChange(DEFAULT_SCREEN_HREF)}
      resetLabel="Back to the dashboard"
      resetDisabled={value === DEFAULT_SCREEN_HREF}
    >
      {list}
    </FloatingRail>
  );
}
