import type { Metadata } from "next";
import { AppActivity } from "../../../../../../src/cli/templates/blocks/components/blocks/AppActivity";

export const metadata: Metadata = { title: "Activity" };

/** Every change and every undo, whoever made it: the activity block over the family's own app. */
export default function FamilyActivityPage() {
  return <AppActivity />;
}
