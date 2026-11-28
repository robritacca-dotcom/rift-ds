import type { MetadataRoute } from "next";
import { BRAND_NAME, BRAND_SHORT, BRAND_TAGLINE } from "@/config/brand.generated";

/* The installed app wears the brand kit's dark tile, so its colours are
   the kit's night ground, not a theme's: an installed icon cannot know
   which theme its visitor picked. */
const KIT_NIGHT = "#050B03";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} · ${BRAND_TAGLINE}`,
    short_name: BRAND_SHORT,
    description:
      "A free, open source React design system for AI products: tokens, components, themes and templates.",
    start_url: "/",
    display: "standalone",
    background_color: KIT_NIGHT,
    theme_color: KIT_NIGHT,
    icons: [
      {
        src: "/icon1.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icons/app-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
