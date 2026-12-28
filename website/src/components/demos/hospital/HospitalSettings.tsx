"use client";

/** The hospital demo's Appearance pages: the shared Appearance page under this app's header, so every demo offers the same choices the same way. */

import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { AppearanceSettings, type SettingsPage } from "@/components/demos/AppearanceSettings";

export function HospitalSettings({ page }: { page: SettingsPage }) {
  return <AppearanceSettings page={page} header={<PageHeader title={page} breadcrumbFromBar />} />;
}
