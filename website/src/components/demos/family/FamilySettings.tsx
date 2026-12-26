"use client";

/**
 * The family demo's Appearance pages: Theme, Background, Mode and Layout, each the
 * shared Appearance page (demos/AppearanceSettings.tsx) under the family app's header,
 * so both demos offer the same choices the same way.
 */

import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { AppearanceSettings, type SettingsPage } from "@/components/demos/AppearanceSettings";

export function FamilySettings({ page }: { page: SettingsPage }) {
  return <AppearanceSettings page={page} header={<PageHeader title={page} breadcrumbFromBar />} />;
}
