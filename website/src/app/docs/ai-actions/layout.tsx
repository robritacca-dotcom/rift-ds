import { pageMetadata } from "@/config/navigation";

export const metadata = pageMetadata(
  "/docs/ai-actions",
  "Declare a feature, and the chat, MCP, permissions and the activity log come with it: what it takes, and what every change holds to."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
