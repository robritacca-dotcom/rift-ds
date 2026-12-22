import { SECTION_LANDINGS, sectionMetadata } from "@/config/navigation";

const { label, description } = SECTION_LANDINGS["/blocks"];

export const metadata = sectionMetadata(label, description);

export default function BlocksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
