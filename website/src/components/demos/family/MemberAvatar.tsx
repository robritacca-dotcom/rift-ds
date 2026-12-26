"use client";

import { useSyncExternalStore } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { PixelAvatar } from "rift-ds/components/PixelAvatar/PixelAvatar";
import { MEMBERS } from "@/data/family-ledger";
import type { MemberValues } from "@/lib/demos/family/features";
import { readPicture, subscribePictures } from "./avatarStore";
import styles from "./family.module.css";

/* Each member has a colour of their own, by their place in the family, so two parents side by side are never the same: picked from the name alone, two could land on one fill. */
const FILLS = [1, 4, 2, 5, 3, 6] as const;
const fillOf = (name: string) => FILLS[Math.max(0, MEMBERS.findIndex((member) => member.name === name)) % FILLS.length];

/** The picture a member uploaded on this device, or null. */
export const useMemberPicture = (id: string | null) => useSyncExternalStore(subscribePictures, () => (id ? readPicture(id) : null), () => null);

/**
 * A member of the family as they chose to be drawn (the app's Change avatar): their initials, a pixel character, or a picture kept on this device.
 * Every place that names a member draws them with this, so one choice shows everywhere. `style` draws a given choice, for the picker that offers them.
 */
export function MemberAvatar({ name, size = "sm", style }: { /** The member's full name, as the records hold it. */ name: string; /** `icon` fits an icon's seat, as in the rail. */ size?: "sm" | "md" | "icon"; style?: MemberValues["avatar"] }) {
  const { records } = useAppRecords<MemberValues>("members");
  const member = records?.find((row) => row.values.name === name);
  const picture = useMemberPicture(member?.id ?? null);
  const drawn = style ?? member?.values.avatar ?? "initials";
  /* One box whatever is drawn in it: the same size as the initials avatar, round, and opaque, so a row of members overlaps the same way whoever chose what. */
  return (
    <span className={`${styles.memberFace} ${size === "md" ? styles.memberFaceMd : size === "icon" ? styles.memberFaceIcon : ""}`}>
      {drawn === "pixel" ? <PixelAvatar name={member?.id ?? name} size="lg" variant="tile" round /> : drawn === "picture" && picture ? <Avatar src={picture} alt="" name={name} size={size === "md" ? "md" : "sm"} round /> : <Avatar name={name} fill={fillOf(name)} size={size === "md" ? "md" : "sm"} round />}
    </span>
  );
}

