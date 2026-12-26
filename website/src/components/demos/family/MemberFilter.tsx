"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import dates from "@/components/demos/StatsDates.module.css";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MEMBERS } from "@/data/family-ledger";

/**
 * A page narrowed to one member of the family. The page keeps its own name;
 * the narrowing is a filter, a picker that is always in the page's header, and kept in the
 * address (`?member=`), so a link from a member's dashboard arrives filtered.
 * Registered, so Rift AI and an agent narrow a page as a person does.
 */
export function useMemberFilter(page: string) {
  const size = useTemplateDensity();
  const router = useRouter();
  const pathname = usePathname();
  const asked = useSearchParams().get("member");
  const member = MEMBERS.find((row) => row.id === asked) ?? null;
  const set = (id: string) => router.push(id === "everyone" ? pathname : `${pathname}?member=${id}`);
  useAppControl({ id: `${page}.member`, label: `${page}: family member`, does: `Narrows ${page} to one member of the family, or shows everyone.`, values: ["everyone", ...MEMBERS.map((row) => row.id)], value: member?.id ?? "everyone", set });
  const first = member?.name.split(" ")[0] ?? null;
  /* Always in the page's header, set or not, so the way back to everyone is where the filter was set (owner, 2026-12-26). */
  const picker = (
    <Dropdown /* reach: control accounts.member */
      aria-label="Family member"
      className={dates.dates}
      size={size}
      options={[{ value: "everyone", label: "Everyone" }, ...MEMBERS.map((row) => ({ value: row.id, label: row.name.split(" ")[0] }))]}
      value={member?.id ?? "everyone"}
      onValueChange={set}
    />
  );
  return { member, first, picker };
}
