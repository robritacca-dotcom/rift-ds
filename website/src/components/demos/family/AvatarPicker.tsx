"use client";

import { useState } from "react";
import { useAppConnection } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { FileInput } from "rift-ds/components/FileInput/FileInput";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { Stack } from "rift-ds/components/Stack/Stack";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import type { MemberValues } from "@/lib/demos/family/features";
import { makeChange } from "./act";
import { keepPicture } from "./avatarStore";
import { MemberAvatar, useMemberPicture } from "./MemberAvatar";

type Style = MemberValues["avatar"];

/**
 * How a member is drawn: their initials, a pixel character, or a picture. The choice is the app's own Change avatar, so Rift AI and an agent can
 * make it too; the picture itself is read here in the browser and stays on this device.
 */
export function AvatarPicker({ id, name, current, open, onOpenChange }: { id: string; name: string; current: Style; open: boolean; onOpenChange: (open: boolean) => void }) {
  const size = useTemplateDensity();
  const connection = useAppConnection();
  const kept = useMemberPicture(id);
  const [style, setStyle] = useState<Style>(current);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const first = name.split(" ")[0];
  const save = async () => {
    if (style === "picture" && !file && !kept) return setProblem("Choose a picture first.");
    setBusy(true);
    setProblem(null);
    try {
      if (style === "picture" && file) await keepPicture(id, file);
      if (style !== current) await makeChange(connection, "set-avatar", [id], { style });
      onOpenChange(false);
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : "That picture could not be read.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${first}’s avatar`}
      description="Shown wherever they are named: the rail, an account's admins and viewers, their own page."
      footer={
        <>
          <Button /* reach: action set-avatar */ size={size} variant="secondary" tone="neutral" label="Cancel" onClick={() => onOpenChange(false)} />
          <Button /* reach: action set-avatar */ size={size} variant="primary" label="Save" loading={busy} onClick={() => void save()} />
        </>
      }
    >
      <Stack gap="400">
        {problem ? <Banner variant="error" title={problem} /> : null}
        <SelectionCard /* reach: action set-avatar */
          aria-label="Avatar"
          mode="radio"
          layout="grid"
          value={style}
          onValueChange={(value) => setStyle(String(value) as Style)}
          options={[
            { value: "initials", label: "Initials", media: <MemberAvatar name={name} size="md" style="initials" /> },
            { value: "pixel", label: "Pixel art", media: <MemberAvatar name={name} size="md" style="pixel" /> },
            { value: "picture", label: "Picture", media: <MemberAvatar name={name} size="md" style="picture" /> },
          ]}
        />
        {style === "picture" ? (
          <FileInput /* person only: the picture is read in this browser and never leaves the device, so no assistant can supply one */
            size={size}
            label="Picture"
            accept="image/*"
            helperText="A photo or a drawing. It is cropped to a square and stays on this device."
            onFilesSelected={(files) => setFile(files[0] ?? null)}
          />
        ) : null}
      </Stack>
    </Dialog>
  );
}
