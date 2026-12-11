import { pageMetadata } from "@/config/navigation";

export const metadata = pageMetadata(
  "/templates/workspace",
  "A team's workspace from the design system alone: the calendar in every view, the people timeline, and the calendars to show in a pane beside them."
);

export default function WorkspaceTemplateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
