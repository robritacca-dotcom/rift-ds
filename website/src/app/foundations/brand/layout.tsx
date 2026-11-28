import { pageMetadata } from "@/config/navigation";

export const metadata = pageMetadata(
  "/foundations/brand",
  "The logo, the mark, the tagline, the icons and the share cards, each drawn from the file the site uses, in light and dark."
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
