"use client";

/**
 * The Rift demo's Appearance pages: Theme, Background, Mode and Layout, each the shared
 * Appearance page (AppearanceSettings.tsx) under the Rift demo's own header.
 */

import { useAppContext } from "@/lib/demos/engine/context";
import { AppearanceSettings, type SettingsPage } from "./AppearanceSettings";
import { DemoPageHeader } from "./RiftDemo";

function RiftSettings({ page }: { page: SettingsPage }) {
  return <AppearanceSettings page={page} header={<DemoPageHeader title={page} />} />;
}

export function RiftDemoAppearance() {
  useAppContext("appearance");
  return <RiftSettings page="Theme" />;
}

export function RiftDemoBackground() {
  useAppContext("background");
  return <RiftSettings page="Background" />;
}

export function RiftDemoMode() {
  useAppContext("mode");
  return <RiftSettings page="Mode" />;
}

export function RiftDemoLayout() {
  useAppContext("layout");
  return <RiftSettings page="Layout" />;
}
