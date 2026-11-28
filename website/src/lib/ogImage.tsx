import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { AUTHOR_NAME } from "@/config/brand.generated";

export const ogImageSize = { width: 1200, height: 630 };
export const ogImageContentType = "image/png";

/* The brand kit's two pieces, read once at build: a still of the highway
   the kit's own share card is drawn over (the road scene with no logo on
   it) and the kit's crisp wordmark. They sit beside this file in og/, and
   the cards are prerendered, so the read happens in the build, never on a
   request. */
const OG_DIR = join(process.cwd(), "src", "lib", "og");
const asDataUrl = (file: string, type: string) =>
  `data:${type};base64,${readFileSync(join(OG_DIR, file)).toString("base64")}`;
const ROAD = asDataUrl("road.jpg", "image/jpeg");
const LOGO = asDataUrl("logo.svg", "image/svg+xml");

/* The kit's colours, fixed: a share card is fetched by an unfurler that
   knows nothing of the visitor's theme, so it always shows the brand's own
   night. The title is the kit's halo, the line under it the beam's cyan and
   the credit the lettering's chrome. */
const KIT = { halo: "#F2F5FF", beam: "#12FEF8", chrome: "#B3BDEA" } as const;

/**
 * Renders a 1200x630 share card for a section of the site: the brand kit's
 * highway, the wordmark with the author credit across from it, the page's
 * name over the sky and a short line under it. The homepage and Overview
 * use the kit's own card as a static file instead (opengraph-image.jpg).
 */
export function buildOgImage(title: string, kicker: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "84px 72px",
          backgroundColor: "#050B03",
          backgroundImage: `url(${ROAD})`,
          backgroundSize: "1200px 630px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* The wordmark's view box is 1200 by 312. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} width={264} height={69} alt="" />
          <div style={{ display: "flex", fontSize: 30, fontWeight: 500, color: KIT.chrome }}>
            {`by ${AUTHOR_NAME}`}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 40,
            fontSize: title.length > 18 ? 88 : 108,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            color: KIT.halo,
            lineHeight: 1,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 38, fontWeight: 600, color: KIT.beam }}>
          {kicker}
        </div>
      </div>
    ),
    { ...ogImageSize }
  );
}
