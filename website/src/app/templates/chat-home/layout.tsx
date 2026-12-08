import { pageMetadata } from "@/config/navigation";

export const metadata = pageMetadata(
  "/templates/chat-home",
  "Rift AI, the site's own assistant, held full screen: the composer over a board of the system's own numbers, threads that keep their conversations for the visit, and charts that open beside the answer."
);

export default function ChatHomeTemplateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
