"use client";

/**
 * The Rift demo's Appearance: Theme, Background, Mode and Layout, every choice of how the app looks,
 * all in view. The choices and what each does are the shell's own Appearance section
 * (TemplateShell/appearance-section.tsx), which every other template lists in its rail,
 * so a choice added there is here once it has a row in ABOUT. They are drawn as the
 * settings block draws a page (SettingsRows), each choice a card with a picture of the
 * app wearing it (AppDrawing), and a theme by its swatch.
 */

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Alert } from "rift-ds/components/Alert/Alert";
import { Button } from "rift-ds/components/Button/Button";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import type { AppSidebarItem } from "rift-ds/components/AppSidebar/AppSidebar";
import { useAppearanceRailSection } from "@/components/templates/TemplateShell/appearance-section";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import type { TemplateDensity, TemplateLayout, TemplateWidth } from "@/lib/templateLayout";
import { DesignMdCard } from "@/components/ThemeSource/DesignMdCard";
import { ThemeSourceInvite } from "@/components/ThemeSource/ThemeSourceInvite";
import { wearDesignMdSample } from "@/lib/theme/design-md-samples";
import { forgetImportedTheme, keepImportedTheme, useImportedTheme } from "@/lib/theme/imported-theme";
import { useAppContext } from "@/lib/demos/engine/context";
import { SettingsGroup, SettingsGroups, SettingsRow } from "../../../../src/cli/templates/blocks/components/blocks/SettingsRows";
import { AppDrawing, type AppDrawingProps } from "./AppDrawing";
import { DemoPageHeader } from "./RiftDemo";

const ExportThemeDialog = dynamic(() => import("@/components/ThemeSource/ExportThemeDialog"));

/** What the file picker offers. */
const ACCEPT = ".md,.markdown,.txt";

type SettingsPage = "Theme" | "Background" | "Mode" | "Layout";

/** Each setting's page, its sentence, and what the picture on a choice shows, by its row's key in the Appearance section. A row with none here is not drawn. */
const ABOUT: Record<string, { page: SettingsPage; about: string; draw?: (value: string) => AppDrawingProps }> = {
  "appearance-theme": { page: "Theme", about: "The colours, type and corners of the whole app." },
  "appearance-mode": { page: "Mode", about: "Light, dark, or whatever your device is set to.", draw: (value) => ({ mode: value as AppDrawingProps["mode"] }) },
  "appearance-background": { page: "Background", about: "The light behind the dashboard. It shows in dark mode only.", draw: (value) => ({ mode: "dark", scene: value === "on" }) },
  "appearance-layout-Shell": { page: "Layout", about: "How the side rail and the page sit together.", draw: (value) => ({ shell: value as TemplateLayout }) },
  "appearance-layout-Density": { page: "Layout", about: "The size of every control and table row.", draw: (value) => ({ density: value as TemplateDensity }) },
  "appearance-layout-Content width": { page: "Layout", about: "How wide the page runs on a large screen.", draw: (value) => ({ width: value as TemplateWidth }) },
};
/** The rail shortens this one to fit its row. */
const labelOf = (row: AppSidebarItem) => (row.label === "Content" ? "Content width" : row.label);
/** A choice's own value, which ends its key (`mode-dark`). */
const valueOf = (key: string) => key.slice(key.lastIndexOf("-") + 1);

/**
 * The visitor's own DESIGN.md, as the playground takes one and with its own pieces: the
 * drop area, then, once a file is worn, the card with how each part of it was matched.
 * The engine that reads it loads with the first file, and the export when it is asked for.
 */
function DesignMdDrop() {
  const size = useTemplateDensity();
  const kept = useImportedTheme();
  const picker = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [exported, setExported] = useState("");
  const [exporting, setExporting] = useState(false);
  const read = async (file: File) => {
    if (busy) return;
    setBusy(true);
    try {
      const { importDesignMd } = await import("@/lib/theme/import-design-md");
      const result = await importDesignMd(file);
      if ("error" in result) setError(result.error);
      else setError(keepImportedTheme(result.theme) ? "" : "This browser is not keeping settings, so the theme could not be applied.");
    } catch {
      setError("The file could not be read. Try again.");
    }
    setBusy(false);
  };
  const sample = async (id: string) => {
    setBusy(true);
    setError((await wearDesignMdSample(id)) ?? "");
    setBusy(false);
  };
  const theme = kept?.on ? kept.theme : null;
  if (!theme)
    return (
      <ThemeSourceInvite
        banner
        size={size}
        title="See the demo in your brand"
        note="Drop your DESIGN.md here. Nothing is uploaded."
        accept={ACCEPT}
        busy={busy}
        error={error}
        onFile={(file) => void read(file)}
        onSample={(id) => void sample(id)}
      />
    );
  const openExport = async () => {
    const { exportImportedTheme } = await import("@/lib/theme/import-design-md");
    setExported(await exportImportedTheme(theme));
    setExporting(true);
  };
  return (
    <Stack /* person only: the file is on their own device, which no assistant holds */
      gap="300"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) void read(file);
      }}
    >
      <DesignMdCard source={theme.source} onExport={() => void openExport()} onReplace={() => picker.current?.click()} onReset={() => forgetImportedTheme()} />
      {error ? <Alert size={size} variant="error" title="The theme is as it was" description={error} /> : null}
      <input /* person only: the file is on their own device, which no assistant holds */
        ref={picker}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }}
      />
      {exported ? <ExportThemeDialog open={exporting} onOpenChange={setExporting} agents={exported} surface="demo_export" /> : null}
    </Stack>
  );
}

function Setting({ row }: { row: AppSidebarItem }) {
  const size = useTemplateDensity();
  const { page, about, draw } = ABOUT[row.key];
  /* A choice is picked here; an entry that leads elsewhere (the playground) is a link beside them. */
  const choices = (row.children ?? []).filter((choice) => !choice.href);
  const links = (row.children ?? []).filter((choice) => choice.href);
  const label = labelOf(row);
  return (
    <SettingsRow
      /* A page of one setting is named by its title. */
      label={label === page ? undefined : label}
      description={about}
      control={links.length ? links.map(({ key, label: words, href }) => <Button key={key} size={size} variant="secondary" tone="neutral" label={words} iconRight="open_in_new" href={href} target="_blank" />) : undefined}
      below={
        <Stack gap="500">
          {row.key === "appearance-theme" ? <DesignMdDrop /> : null}
          <SelectionCard /* reach: control appearance.theme, control appearance.mode, control appearance.background, control appearance.shell, control appearance.density, control appearance.content */
            aria-label={label}
            layout="grid"
            options={choices.map(({ key, label: name, description, icon }) => ({ value: key, label: name, description, disabled: row.disabled, ...(draw ? { media: <AppDrawing {...draw(valueOf(key))} /> } : { icon }) }))}
            value={choices.find((choice) => choice.selected)?.key ?? ""}
            onValueChange={(next) => choices.find((choice) => choice.key === next)?.onClick?.()}
          />
        </Stack>
      }
    />
  );
}

function RiftSettings({ page }: { page: SettingsPage }) {
  /* The shell registers these as controls already, so an assistant finds each once. */
  const { items } = useAppearanceRailSection({ menus: true, background: true, importedTheme: true, registered: false });
  return (
    <>
      <DemoPageHeader title={page} />
      <SettingsGroups>
        <SettingsGroup label={page} roomy>
          {items.filter((row) => ABOUT[row.key]?.page === page).map((row) => (
            <Setting key={row.key} row={row} />
          ))}
        </SettingsGroup>
      </SettingsGroups>
    </>
  );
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
