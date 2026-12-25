import { pageMetadata } from "@/config/navigation";

export const metadata = pageMetadata(
  "/docs/agents",
  "Put an assistant in your app and let outside agents use it: the commands, the routes, permissions, MCP, and the chat over your own backend or UI."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
