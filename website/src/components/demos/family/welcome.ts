/**
 * The Family demo's welcome, said once: the Dashboard's greeting and the
 * chat panel's read the same two lines.
 */
import { SIGNED_IN } from "@/lib/demos/family/features";

export const FAMILY_WELCOME = {
  tagline: `Good morning, ${SIGNED_IN.name.split(" ")[0]}`,
  description: "What do you want to know about the family's money?",
} as const;
