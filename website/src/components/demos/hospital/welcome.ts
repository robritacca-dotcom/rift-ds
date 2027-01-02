/**
 * The Hospital demo's welcome, said once: the Dashboard's greeting and the
 * chat panel's read the same two lines. The evening is the demo's own (its
 * one fictional evening), so the greeting never follows the visitor's clock.
 */
import { SIGNED_IN } from "@/lib/demos/hospital/features";

export const HOSPITAL_WELCOME = {
  tagline: `Good evening, ${SIGNED_IN.name.split(" ")[0]}`,
  description: "What do you need at the desk?",
} as const;
