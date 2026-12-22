"use client";

/* A block built on the app shell, in its phone preview: the iOS app dressing
   (components/templates/AppFrame) drawn from the shell's own navigation, in
   place of the shell's toolbar and menu button. Everywhere else, the block's
   own full-screen page included, it is the block as shipped. */

import type { ReactNode } from "react";
import { AppFrameHeader, AppFrameTabBar, useAppFrame } from "@/components/templates/AppFrame/AppFrame";
import { NAV_SECTIONS, PRODUCT_NAME, PROFILE } from "../../../../src/cli/templates/blocks/components/blocks/AppShell";
import s from "./preview.module.css";

export function BlockPhone({ activeKey, children }: { /** The shell's item for this page. */ activeKey: string; children: ReactNode }) {
  const app = useAppFrame();
  return (
    <div className={app ? s.phone : undefined}>
      {app && <AppFrameHeader title={PRODUCT_NAME} menu={{ title: PRODUCT_NAME, sections: NAV_SECTIONS, activeKey, profile: PROFILE }} />}
      {children}
      {app && <AppFrameTabBar sections={NAV_SECTIONS} activeKey={activeKey} productName={PRODUCT_NAME} />}
    </div>
  );
}
