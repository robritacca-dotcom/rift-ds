"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { deferComponent, usePreloadWhenIdle } from "rift-ds/behaviors/deferComponent";
import Image from "next/image";
import Link from "next/link";
import { ExtendedBackground } from "../components/BlurBackground/BlurBackground";
import FadeDivider from "../components/FadeDivider/FadeDivider";
import styles from "./page.module.css";
import HomeBento from "@/components/HomeBento/HomeBento";
import HomeFaq from "@/components/HomeFaq/HomeFaq";
import HomeChatFrame from "@/components/HomeChatFrame/HomeChatFrame";
import HomeDashboardFrame from "@/components/HomeDashboardFrame/HomeDashboardFrame";
import { AUTHOR_NAME, AUTHOR_URL, BRAND_TAGLINE, FIGMA_URL, NPM_URL, REPOSITORY_URL, STORYBOOK_URL } from "@/config/brand.generated";
import { THEME_SELECTOR_ORDER, themeSelectorTiles } from "@/lib/theme/presets";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { applyBrand, readBrand, SERVED_THEME_ID, subscribeBrand } from "@/lib/theme/brand";
import { SHOW_FIGMA_LINKS } from "@/config/social";
import { STORY_COUNT } from "@/data/a11y-coverage";
import {
  SITE_BACKGROUNDS,
  setSiteBackground,
  useBackgroundsShown,
  useSiteBackground,
} from "@/lib/shaders/background";
import { loadShaderScene } from "@/lib/shaders/lazy-scene";
import { AnimatedNumber } from "rift-ds/components/AnimatedNumber/AnimatedNumber";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Button } from "rift-ds/components/Button/Button";
import { ButtonGroup } from "rift-ds/components/ButtonGroup/ButtonGroup";
import { FigmaIcon, GitHubIcon, NpmIcon, StorybookIcon } from "../components/BrandIcons/BrandIcons";
import { Stat } from "rift-ds/components/Stat/Stat";
import { COMPONENT_COUNT } from "rift-ds/components/registry";
import { TOKEN_COUNT } from "rift-ds/tokens/registry";
import { DOCS_MCP_TOOLS } from "@/lib/mcp-tools";

const BUILT_WITH: readonly {
  name: string;
  logo?: string;
  logoDark?: string;
  placeholderIcon?: string;
}[] = [
  { name: "React", logo: "/logos/React.svg" },
  { name: "TypeScript", placeholderIcon: "code" },
  { name: "Vite", logo: "/logos/vite.svg" },
  { name: "Next.js", logo: "/logos/nextjs black.svg", logoDark: "/logos/nextjs white.svg" },
  { name: "Recharts", placeholderIcon: "show_chart" },
  { name: "TanStack", placeholderIcon: "table_chart" },
];

/* ---------- page ---------- */

/* The collage of live demos, out of the page's first load (HomeCollage.tsx
   owns why); the page preloads it once interactive and renders it as its
   window nears the screen. */
const collage = deferComponent(() => import("./HomeCollage").then((module) => module.default));
const DeferredCollage = collage.Component;

/* The step-07 swatches from the shared theme levers, plus the shipped
   default. Selecting one re-points the action tokens for the whole page —
   the same actionColorPlan the playground applies, on the same :root
   mechanism, so every live demo below re-tints without re-rendering. */
/* ---------- the theme selector ----------
   The hero's tile row is the primary way a visitor picks a theme: one
   tile per shipped look, in THEME_SELECTOR_ORDER, applied by swapping
   the data-brand attribute on <html> — the same one-attribute contract
   the package documents, exercised by the site itself. Each tile is a
   portrait — swatch, name in the theme's own heading face, and the font
   pairing — so the scale of what a pick changes is visible before the
   click. BASE_THEME_ID is the base look (attribute removed, the raw
   token files); the server ships SERVED_THEME_ID, so that is what a
   visitor lands on and its tile wakes up ringed. */

// Matches the SSR value of data-brand on <html> in layout.tsx.
const getServerBrand = () => SERVED_THEME_ID;

function ThemeSwitcher() {
  const theme = useSiteTheme();
  /* The attribute is the truth (it survives navigation, and anything may
     set it: the header switcher, the playground). Subscribing to it, the
     way BrandSwitcher does, keeps the two selectors in step both ways. */
  const active = useSyncExternalStore(subscribeBrand, readBrand, getServerBrand);
  const tiles = themeSelectorTiles(theme === "dark" ? "dark" : "light");

  /* The tile names render in their themes' own faces, which need no
     loading here: every shipped face has self-hosted @font-face blocks
     in its preset's generated stylesheet, imported site-wide. The shared
     helper owns the attribute and persistence; the subscription above
     picks the change up. */
  const pick = (id: string) => applyBrand(id);

  return (
    <div className={styles.accentRow} role="group" aria-label="Theme">
      {tiles.map((tile, index) => (
        <span key={tile.value} className={styles.swatchWrap}>
          <button
            type="button"
            className={`${styles.accentSwatch} ${active === tile.value ? styles.accentSwatchActive : ""}`}
            style={{ backgroundColor: tile.color, "--swatch-i": index } as React.CSSProperties}
            aria-pressed={active === tile.value}
            aria-label={`${tile.label} (${tile.description})`}
            onClick={() => pick(tile.value)}
          />
          {/* The card names the look before the click: theme name in its
              own heading face, the pairing underneath in its body face.
              Hidden from the tree — the button's label carries both. */}
          <span className={styles.swatchTip} aria-hidden="true">
            <span className={styles.swatchTipName} style={{ fontFamily: tile.headingFont }}>
              {tile.label}
            </span>
            <span className={styles.swatchTipFont} style={{ fontFamily: tile.bodyFont }}>
              {tile.description}
            </span>
          </span>
        </span>
      ))}
      {/* The row ends where a new theme would begin: the dashed dot opens
          the playground, where a visitor builds their own. */}
      <span className={styles.swatchWrap}>
        <Link
          href="/playground"
          className={styles.accentSwatchAdd}
          style={{ "--swatch-i": tiles.length } as React.CSSProperties}
          aria-label="Make your own theme in the playground"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            add
          </span>
        </Link>
        <span className={styles.swatchTip} aria-hidden="true">
          <span className={styles.swatchTipName}>Make your own</span>
          <span className={styles.swatchTipFont}>Opens the playground</span>
        </span>
      </span>
    </div>
  );
}

/* ---------- the scene selector ----------
   A second row under the theme row, in its form: one dot per background
   in SITE_BACKGROUNDS, wearing the scene's icon, picked through the same
   helper the header's BackgroundSwitcher uses, so the two stay in step.
   The off row is left out: the hero shows off what can be painted, and
   the header menu still offers None. A hover or focus starts loading the
   scene code, as the header does.

   Backgrounds are dark-mode only (lib/shaders/background), so the row sits
   in a reveal that folds it away in light mode: page.module.css keys the
   fold on `data-theme` itself, so a light landing never shows the row and
   a switch animates it out and back; the hook only makes the folded row
   inert, so its dots leave the tab order and the accessibility tree. */
const preloadScenes = () => {
  loadShaderScene().catch(() => {});
};

const SHOWCASE_BACKGROUNDS = SITE_BACKGROUNDS.filter((entry) => !entry.off);

function SceneSwitcher() {
  const active = useSiteBackground();
  const shown = useBackgroundsShown();
  return (
    <div className={styles.sceneReveal} inert={!shown}>
    <div className={styles.sceneFold}>
    <div className={`${styles.accentRow} ${styles.sceneRow}`} role="group" aria-label="Background">
      {SHOWCASE_BACKGROUNDS.map((entry, index) => (
        <span key={entry.id} className={styles.swatchWrap}>
          <button
            type="button"
            className={`${styles.accentSwatch} ${styles.sceneSwatch} ${active === entry.id ? styles.accentSwatchActive : ""}`}
            style={{ "--swatch-i": index } as React.CSSProperties}
            aria-pressed={active === entry.id}
            aria-label={`${entry.label} (${entry.description})`}
            onPointerEnter={preloadScenes}
            onFocus={preloadScenes}
            onClick={() => setSiteBackground(entry.id)}
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              {entry.icon}
            </span>
          </button>
          <span className={styles.swatchTip} aria-hidden="true">
            <span className={styles.swatchTipName}>{entry.label}</span>
            <span className={styles.swatchTipFont}>{entry.description}</span>
          </span>
        </span>
      ))}
      <span className={styles.swatchWrap}>
        <Link
          href="/playground?view=shaders"
          className={styles.accentSwatchAdd}
          style={{ "--swatch-i": SHOWCASE_BACKGROUNDS.length } as React.CSSProperties}
          aria-label="Tune a scene in the playground"
        >
          <span className="material-symbols-rounded" aria-hidden="true">
            tune
          </span>
        </Link>
        <span className={styles.swatchTip} aria-hidden="true">
          <span className={styles.swatchTipName}>Tune a scene</span>
          <span className={styles.swatchTipFont}>Opens the playground</span>
        </span>
      </span>
    </div>
    </div>
    </div>
  );
}

/* The hero's rotating subtitle. The tagline above it is static; this
   line cycles, one point per sweep. SUBTITLE_FULL is the whole pitch as
   one sentence: it is what assistive technology reads and what shows
   with motion reduced, so the rotating phrases are visual only. The
   rotation has no timer of its own: each phrase's CSS animation is its
   sweep in plus its hold, and the animation ending is what brings the
   next phrase on. */
const SUBTITLE_FULL =
  "Open source and fully themeable, built for AI products and coding agents.";

/* One headline per reason to pick the system, held to a similar length
   so every sweep covers about the same ground. The component figure is
   the registry's count, never a typed number. The Figma kit's line shows
   only while the site links to Figma. */
const SUBTITLE_PHRASES = [
  `${COMPONENT_COUNT} components, from icons to complex charts.`,
  "Swap complete themes with one attribute.",
  "Theme it from a DESIGN.md or any image.",
  "Three tiers of tokens, in the W3C DTCG format.",
  "Agent skills plus a keyless MCP endpoint.",
  "AI chat patterns and templates, ready to ship.",
  "Accessible by default, tested on every story.",
  ...(SHOW_FIGMA_LINKS ? ["A Figma kit that mirrors every component."] : []),
  "MIT licensed. Install via npm, shadcn or git.",
];

function RotatingSubtitle() {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);

  const advance = (event: React.AnimationEvent<HTMLSpanElement>) => {
    // The leaving phrase's animation ends too; only the arriving one's
    // end (its hold running out) moves the rotation on.
    if (event.currentTarget.dataset.phrase !== String(current)) return;
    setPrevious(current);
    setCurrent((current + 1) % SUBTITLE_PHRASES.length);
  };

  return (
    <p className={`${styles.subDisplay} ${styles.subRotating}`}>
      <span className={styles.subFull}>{SUBTITLE_FULL}</span>
      {SUBTITLE_PHRASES.map((phrase, index) => {
        /* The first phrase is already in place on load (painted from the
           server, so the line is never empty while the page arrives) and
           holds for the rest of its cycle; every later phrase sweeps in. */
        const state =
          index === current
            ? previous === null
              ? styles.subPhraseStill
              : styles.subPhraseIn
            : index === previous
              ? styles.subPhraseOut
              : "";
        return (
          <span
            key={phrase}
            data-phrase={index}
            className={`${styles.subPhrase} ${state}`}
            aria-hidden="true"
            onAnimationEnd={advance}
          >
            {phrase}
          </span>
        );
      })}
    </p>
  );
}

/**
 * The home page's article. The site frame (SiteFrameMount in the root
 * layout) brings the header and the main region around it.
 */
export default function DesignSystemLanding({
  npmDownloads = null,
}: {
  /** The package's npm installs to date, read by the page on the server; null leaves the figure out of the band. */
  npmDownloads?: number | null;
}) {
  /* The collage loads after the page is interactive and once it nears the
     screen (HomeCollage.tsx owns why), and its window keeps its height
     until then, so nothing below it moves. */
  usePreloadWhenIdle(collage.preload);
  const collageRef = useRef<HTMLElement>(null);
  const [collageReady, setCollageReady] = useState(false);
  useEffect(() => {
    const el = collageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCollageReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <ExtendedBackground />

      {/* data-site-landing keeps the site frame's phone tightening (SiteFrame.module.css) off the landing, whose hero sets its own air. */}
      <div className={styles.page} data-site-landing="">
        {/* ---------- page header (deliberately light: this is the index of
             the design-system section, so it carries the tagline, the
             section links, the accent swatches and the registry-counted
             metrics band — nothing else. Figma, Storybook, GitHub and npm live in
             the resources strip below the collage, plus the footer and the
             Install card.) ---------- */}
        <section className={styles.hero} aria-label="About the design system">
          {/* The theme row opens the hero: picking a look comes first, and
              everything beneath it answers in that look. It enters by
              opacity alone, outside the animated wrapper below. The scene
              row under it is the header's background pick (BackgroundSwitcher)
              given a seat in the hero; both write the same attribute. */}
          <div className={styles.heroThemes}>
            <ThemeSwitcher />
            <SceneSwitcher />
          </div>
          {/* The entrance animation lives on this wrapper, NOT the section,
              and is opacity alone (page.module.css): .animate-in's
              will-change would make it a layer and a backdrop root, which
              stops the labels and the rule blending with the background
              and the glass buttons frosting it. */}
          <div className={styles.heroInner}>
          {/* The tagline is the h1: the nav wordmark owns the name. */}
          <h1 className={styles.pageTitle}>{BRAND_TAGLINE}</h1>
          <RotatingSubtitle />
          <FadeDivider className={styles.heroDivider} />
          {/* The counts, under a rule: every figure imports from the registry export that
              owns it, so the band can never overstate. The one live figure, the npm
              installs, comes from npm's API through the page and is left out when npm
              could not be read. */}
          <div className={styles.statStrip} role="group" aria-label="What the system counts today">
            <Stat value={<AnimatedNumber value={COMPONENT_COUNT} />} label="Components" />
            {/* Left out on a phone, where the band is a three-column grid. */}
            <Stat
              className={styles.phoneHidden}
              value={<AnimatedNumber value={TOKEN_COUNT} />}
              label="Semantic tokens"
            />
            <Stat value={<AnimatedNumber value={THEME_SELECTOR_ORDER.length} />} label="Themes" />
            <Stat value={<AnimatedNumber value={DOCS_MCP_TOOLS.length} />} label="MCP tools" />
            <Stat value={<AnimatedNumber value={STORY_COUNT} />} label="Accessibility tests" />
            {npmDownloads !== null && (
              <Stat value={<AnimatedNumber value={npmDownloads} />} label="npm installs" />
            )}
            <Stat
              value={<AnimatedNumber value={0} format={(v) => `$${Math.round(v)}`} />}
              label="Cost"
            />
          </div>
          <ButtonGroup
            aria-label="Explore the system"
            buttons={[
              { label: "Playground", variant: "primary" as const, size: "compact" as const, href: "/playground", iconLeft: "palette", iconRight: "arrow_forward" },
              { label: "Templates", variant: "secondary" as const, tone: "neutral" as const, size: "compact" as const, glass: true, href: "/templates", iconLeft: "dashboard", iconRight: "arrow_forward" },
              ...(SHOW_FIGMA_LINKS
                ? [
                    {
                      label: "Figma kit",
                      className: styles.phoneHidden,
                      variant: "secondary" as const,
                      tone: "neutral" as const,
                      size: "compact" as const,
                      glass: true,
                      iconLeft: <FigmaIcon />,
                      iconRight: "arrow_forward",
                      href: "/docs/figma",
                    },
                  ]
                : []),
            ]}
          />
          </div>
        </section>

        {/* ---------- the chat widget, framed and playing a scripted
             finance review; the whole frame opens the playground's Chat
             view ---------- */}
        <section
          className={`${styles.chatFrame} animate-in animate-delay-1`}
          aria-label="The AI chat playground"
        >
          <HomeChatFrame layout="inset" />
        </section>

        {/* ---------- the collage's own header and its one call to action;
             the columns below show the things the hero counts ---------- */}
        <header className={styles.collageHeader}>
          <h2 className={styles.collageTitle}>Components you don’t have to build</h2>
          <p className={styles.collageSub}>
            Typed, keyboard-ready and checked with axe. Every card below is live in your theme.
          </p>
        </header>
        <div className={styles.statsCta}>
          <Button
            label="Components"
            variant="secondary"
            tone="neutral"
            href="/components"
            iconLeft="category"
            iconRight="arrow_forward"
          />
        </div>

        {/* ---------- collage: three curated columns of live demos + nav; one
             column below the breakpoint, so phones get the same drift ---------- */}
        <section
          className={`${styles.collage} animate-in animate-delay-1`}
          aria-label="Live component examples"
          ref={collageRef}
        >
          <Suspense fallback={null}>
            {collageReady && <DeferredCollage />}
          </Suspense>
        </section>

        {/* ---------- those components assembled: a whole template, framed
             and playing a scripted session; the frame opens the template ---------- */}
        <header className={`${styles.collageHeader} ${styles.screensHeader}`}>
          <h2 className={styles.collageTitle}>Skip the blank page</h2>
          <p className={styles.collageSub}>
            Start from a template: a whole product screen, made from the same components, in your theme.
          </p>
        </header>
        <div className={styles.statsCta}>
          <Button
            label="Templates"
            variant="secondary"
            tone="neutral"
            href="/templates"
            iconLeft="dashboard"
            iconRight="arrow_forward"
          />
        </div>
        <section className={styles.chatFrame} aria-label="The analytics template">
          <HomeDashboardFrame />
        </section>

        {/* ---------- three tiles: the look, the agent, the install ---------- */}
        <HomeBento />

        {/* ---------- what a stranger asks before installing ---------- */}
        <HomeFaq />

        {/* ---------- where the system lives, and what it is built on ---------- */}
        <section
          className={`${styles.resourcesStrip} animate-in animate-delay-1`}
          aria-label="Resources and stack"
        >
          <ButtonGroup
            aria-label="External resources"
            buttons={[
              ...(SHOW_FIGMA_LINKS
                ? [
                    {
                      label: "Figma",
                      variant: "tertiary" as const,
                      iconLeft: <FigmaIcon />,
                      iconRight: "open_in_new",
                      href: FIGMA_URL,
                      target: "_blank",
                      rel: "noopener noreferrer",
                    },
                  ]
                : []),
              {
                label: "Storybook",
                variant: "tertiary" as const,
                iconLeft: <StorybookIcon />,
                iconRight: "open_in_new",
                href: STORYBOOK_URL,
                target: "_blank",
                rel: "noopener noreferrer",
              },
              {
                label: "GitHub",
                variant: "tertiary" as const,
                iconLeft: <GitHubIcon />,
                iconRight: "open_in_new",
                href: REPOSITORY_URL,
                target: "_blank",
                rel: "noopener noreferrer",
              },
              {
                label: "npm",
                variant: "tertiary" as const,
                iconLeft: <NpmIcon />,
                iconRight: "open_in_new",
                href: NPM_URL,
                target: "_blank",
                rel: "noopener noreferrer",
              },
              /* The endpoint answers a browser with its own landing page:
                 the tools, a connect snippet, a live preview. */
              {
                label: "MCP",
                variant: "tertiary" as const,
                iconLeft: "hub",
                iconRight: "open_in_new",
                href: "/api/mcp",
                target: "_blank",
                rel: "noopener noreferrer",
              },
              {
                label: "shadcn registry",
                variant: "tertiary" as const,
                iconLeft: "terminal",
                iconRight: "arrow_forward",
                href: "/docs/get-started#shadcn-registry",
              },
            ]}
          />
          <ul className={styles.builtWith} aria-label="Built with">
            {BUILT_WITH.map((item) => (
              <li key={item.name} className={styles.builtWithItem}>
                {item.logo ? (
                  <>
                    <Image
                      src={item.logo}
                      alt=""
                      width={24}
                      height={24}
                      className={`${styles.builtWithLogo} ${item.logoDark ? styles.builtWithLogoLight : ""}`}
                    />
                    {item.logoDark && (
                      <Image
                        src={item.logoDark}
                        alt=""
                        width={24}
                        height={24}
                        className={`${styles.builtWithLogo} ${styles.builtWithLogoDark}`}
                      />
                    )}
                  </>
                ) : (
                  <span className={`material-symbols-rounded ${styles.builtWithPlaceholder}`} aria-hidden="true">
                    {item.placeholderIcon}
                  </span>
                )}
                {item.name}
              </li>
            ))}
          </ul>
          {/* Experiment: a quiet maker's mark closing the page, pointing
              at the portfolio. AUTHOR_NAME/AUTHOR_URL own the values. */}
          <a
            href={AUTHOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.heroCredit}
          >
            <Avatar name={AUTHOR_NAME} size="sm" fill="neutral" />
            <span>Built by {AUTHOR_NAME}</span>
            <span className={`material-symbols-rounded ${styles.heroCreditIcon}`} aria-hidden="true">
              arrow_outward
            </span>
          </a>
        </section>
      </div>

    </>
  );
}
