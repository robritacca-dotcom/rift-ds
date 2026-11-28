import Image from "next/image";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import PageLinks from "@/components/PageLinks/PageLinks";
import RiftLogo from "@/components/RiftLogo/RiftLogo";
import BrandMark from "@/components/BrandMark/BrandMark";
import { AiButton } from "rift-ds/components/AiButton/AiButton";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Table } from "rift-ds/components/Table/Table";
import { ASSISTANT_NAME, BRAND_NAME, BRAND_TAGLINE, REPOSITORY_URL } from "@/config/brand.generated";
import s from "./page.module.css";

/* The brand page: every place the brand shows, drawn from the files that
   draw it on the site. Nothing here is a picture of the brand. The logo,
   the mark and the chat button are the live components, the icons and the
   share cards are the files the site serves, and the tagline is
   BRAND_TAGLINE, so changing any source changes this page with it. The
   Sources section names each file. */

/* The two modes side by side. Each panel pins its mode with data-theme, so
   the tokens inside it resolve as that mode does, under the theme that is on.
   Each panel draws its own copy (`render` runs once per mode): one element
   rendered twice would share its gradient ids, and the second panel would
   paint with the first one's colours. */
function ModePair({ render, label }: { render: () => React.ReactNode; label: string }) {
  return (
    <div className={s.modePair} role="group" aria-label={label}>
      {(["light", "dark"] as const).map((mode) => (
        <div key={mode} className={s.modePanel} data-theme={mode}>
          <div className={s.modeStage}>{render()}</div>
          <span className={s.modeLabel}>{mode === "light" ? "Light" : "Dark"}</span>
        </div>
      ))}
    </div>
  );
}

/* The files the site serves for the browser, the home screen and an
   installed app. Their paths are the routes Next serves them at. */
const ICONS = [
  { src: "/icon2.svg", size: 32, label: "Browser tab", note: "icon2.svg, with icon1.png for browsers that take no SVG" },
  { src: "/apple-icon.png", size: 90, label: "Home screen", note: "apple-icon.png, 180 pixels square" },
  { src: "/icons/app-icon-512.png", size: 128, label: "Installed app", note: "app-icon-512.png, named in the web manifest" },
] as const;

/* Every share card the site serves, by the route it covers. */
const SHARE_CARDS = [
  { src: "/opengraph-image.jpg", label: "Home and every page without its own card" },
  { src: "/overview/opengraph-image.jpg", label: "Overview" },
  { src: "/components/opengraph-image", label: "Components" },
  { src: "/foundations/opengraph-image", label: "Foundations" },
] as const;

const SOURCES = [
  { what: "The logo", where: "website/src/components/RiftLogo/ (paths.ts holds the drawing)" },
  { what: "The mark", where: "website/src/config/brand-mark.ts, drawn by website/src/components/BrandMark/" },
  { what: "The logo and mark colour", where: "The brand mark tokens, --color-brand-mark and --color-brand-mark-end, set by each theme" },
  { what: "The tagline and the names", where: "BRAND_TAGLINE, BRAND_NAME and ASSISTANT_NAME in scripts/brand.mjs" },
  { what: "The browser and app icons", where: "website/src/app/favicon.ico, icon1.png, icon2.svg and apple-icon.png, and website/public/icons/" },
  { what: "The homepage share card", where: "website/src/app/opengraph-image.jpg, with its description in opengraph-image.alt.txt" },
  { what: "The section share cards", where: "website/src/lib/ogImage.tsx, with the highway and the logo beside it in og/" },
  { what: "The Figma kit", where: "The Brand page of the Rift DS kit, linked from the Figma button above" },
];

export default function BrandPage() {
  return (
    <div className={s.dsContent}>
      <PageBreadcrumb />

      <div className={`${s.pageHeader} animate-in`}>
        <h1 className={s.pageTitle}>Brand</h1>
        <PageLinks />
      </div>

      <div className={`${s.introSection} animate-in animate-delay-1`}>
        <p className={s.subDisplay}>Every place the brand shows, in one view</p>
        <p className={s.introBody}>
          The logo, the mark, the tagline, the icons and the share cards, each drawn from the
          file the site uses, so this page changes when they do. Pick another theme in the
          header and the logo and the mark follow it; the icons and the share cards keep the
          brand&rsquo;s own dark, since a browser tab or a link preview can&rsquo;t know which
          theme a visitor picked.
        </p>
      </div>

      <section id="logo" className={`${s.section} animate-in animate-delay-2`}>
        <SectionTitle title="Logo" />
        <p className={s.body}>
          The header wears it. The lettering takes the theme&rsquo;s logo colour; the light
          running off it is the brand&rsquo;s own, bright on dark and in deeper tones on light,
          where the bright cyan would vanish.
        </p>
        <ModePair
          label="The logo in light and dark"
          render={() => (
            <RiftLogo className={s.logoLarge} label={BRAND_NAME} />
          )}
        />
      </section>

      <section id="mark" className={s.section}>
        <SectionTitle title="Mark" />
        <p className={s.body}>
          The small form, for the footer, the chat and anywhere the logo has no room. It is
          drawn whole in the theme&rsquo;s logo colour, in a square box with the same margin an
          icon keeps inside its own, so it sits beside text and in a button exactly as an icon
          does and never spills past its box.
        </p>
        <ModePair
          label="The mark in light and dark"
          render={() => (
            <div className={s.markRow}>
              <BrandMark size={64} />
              <BrandMark size={32} />
              <span className={s.markWithName}>
                <BrandMark />
                <span>{BRAND_NAME}</span>
              </span>
            </div>
          )}
        />
      </section>

      <section id="tagline" className={s.section}>
        <SectionTitle title="Tagline" />
        <p className={s.body}>
          The home page&rsquo;s heading, the site&rsquo;s title in search results and tabs,
          the installed app&rsquo;s name and the homepage share card&rsquo;s description all
          read it.
        </p>
        <p className={s.tagline}>{BRAND_TAGLINE}</p>
      </section>

      <section id="chat" className={s.section}>
        <SectionTitle title="Chat" />
        <p className={s.body}>
          {ASSISTANT_NAME} wears the mark on the button that opens it and in its header, so the
          button and the panel it opens read as the brand.
        </p>
        <ModePair
          label="The chat button and header in light and dark"
          render={() => (
            <div className={s.chatRow}>
              <AiButton icon={<BrandMark />} label={`Ask ${ASSISTANT_NAME}`} />
              <span className={s.chatBrand}>
                <BrandMark />
                <span className={s.chatName}>{ASSISTANT_NAME}</span>
              </span>
            </div>
          )}
        />
      </section>

      <section id="icons" className={s.section}>
        <SectionTitle title="Icons" />
        <p className={s.body}>
          The brand kit&rsquo;s mark on its dark tile, the same in every theme. Each is the file
          the site serves.
        </p>
        <div className={s.iconRow}>
          {ICONS.map((icon) => (
            <figure key={icon.src} className={s.iconFigure}>
              <div className={s.iconStage}>
                <Image src={icon.src} alt={`${BRAND_NAME} ${icon.label.toLowerCase()} icon`} width={icon.size} height={icon.size} unoptimized />
              </div>
              <figcaption className={s.caption}>
                <span className={s.captionTitle}>{icon.label}</span>
                <span>{icon.note}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="share-cards" className={s.section}>
        <SectionTitle title="Share cards" />
        <p className={s.body}>
          What a link preview shows when someone pastes a page into a chat or a post. The
          homepage card is the brand kit&rsquo;s; the section cards are drawn at build time on
          the same highway, with the logo and the section&rsquo;s name.
        </p>
        <div className={s.cardGrid}>
          {SHARE_CARDS.map((card) => (
            <figure key={card.src} className={s.cardFigure}>
              <Image
                className={s.cardImage}
                src={card.src}
                alt={`The share card for ${card.label}`}
                width={1200}
                height={630}
                unoptimized
              />
              <figcaption className={s.caption}>{card.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="using" className={s.section}>
        <SectionTitle title="Using the brand" />
        <p className={s.body}>
          The package is MIT, so build anything with it. The {BRAND_NAME} name, the logo, the
          mark and everything on this page are not licensed with it: a fork or a product needs a
          name and a logo of its own, and saying it is built with {BRAND_NAME} is fine. The{" "}
          <a className={s.inlineLink} href={`${REPOSITORY_URL}/blob/main/TRADEMARKS.md`}>
            trademark notice
          </a>{" "}
          has the details.
        </p>
      </section>

      <section id="sources" className={s.section}>
        <SectionTitle title="Sources" />
        <p className={s.body}>Where each piece lives. Change it there and every surface above follows.</p>
        <Table
          bordered
          size="compact"
          caption="Where each piece of the brand lives"
          captionHidden
          columns={[
            { key: "what", header: "Piece", width: "30%" },
            { key: "where", header: "Source" },
          ]}
          rows={SOURCES.map((row) => ({ id: row.what, cells: { what: row.what, where: row.where } }))}
        />
      </section>
    </div>
  );
}
