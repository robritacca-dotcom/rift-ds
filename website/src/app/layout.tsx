import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "rift-ds/tokens/tokens.css";
// Every generated data-brand preset theme (src/tokens/presets/): with the
// bundle loaded site-wide, setting data-brand="<id>" on <html> rethemes
// every page immediately, light and dark, with zero runtime JS.
import "rift-ds/tokens/presets/presets.css";
// Single source of the Material Symbols base styles and icon-size scale.
// Imported explicitly rather than relying on it arriving incidentally through
// a component import, so pages that use raw .material-symbols-rounded spans
// (e.g. /foundations/icons) are styled deterministically.
import "rift-ds/fonts/material-symbols.css";
import { Nunito_Sans } from "next/font/google";
import "./globals.css";
import { buildDesignSystemJsonLd, buildWebsiteJsonLd, SITE_URL } from "@/lib/structuredData";
import { AUTHOR_NAME, AUTHOR_URL, BRAND_NAME, BRAND_TAGLINE, GA_ID, TITLE_SUFFIX } from "@/config/brand.generated";
import { BASE_THEME_ID, BRAND_SCOPE_PATHS, BRAND_SCOPES, LEGACY_BASE_THEME_ID, SERVED_THEME_ID } from "@/lib/theme/brand";
import {
  BACKGROUND_ATTR,
  BACKGROUND_STORAGE_KEY,
  BACKGROUND_IDS,
  DEFAULT_BACKGROUND,
  SCENE_BACKGROUND_IDS,
} from "@/lib/shaders/background-storage";
import { colorModeScript } from "rift-ds/components/ThemeToggle/colorMode";
import { SiteChatProvider } from "@/components/SiteChat/SiteChatProvider";
import { SiteLinkProvider } from "@/components/SiteLinkProvider/SiteLinkProvider";
import { AppControlsProvider } from "rift-ds/behaviors/AppControls";
import { SiteChatMount } from "@/components/SiteChat/SiteChatMount";
import { SitePaletteMount } from "@/components/SitePalette/SitePaletteMount";
import { SiteFrameMount } from "@/components/SiteFrame/SiteFrameMount";
import { ClientNav } from "@/components/ClientNav/ClientNav";
import { NavScrollReset } from "@/components/ClientNav/NavScrollReset";
import { NavProgress } from "@/components/NavProgress/NavProgress";
import BlurBackground from "@/components/BlurBackground/BlurBackground";
import { DocumentThemeGuard } from "@/components/DocumentThemeGuard/DocumentThemeGuard";

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
  variable: "--font-nunito-sans",
});

// Kept under 160 characters so search results render it whole.
const SITE_DESCRIPTION = `${BRAND_NAME}: a free, open source React design system for AI products. Tokens, components, themes and templates, published to npm and enforced by the build.`;

const SITE_TITLE = `${BRAND_NAME} · ${BRAND_TAGLINE}`;

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: `%s · ${TITLE_SUFFIX}`,
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  // No root `alternates.canonical` — it would be inherited by every page,
  // canonicalising the whole site to the homepage. Each page sets its own
  // canonical (via pageMetadata/sectionMetadata or an explicit alternates
  // block); pages that set none self-canonicalise to their own URL.
  keywords: [
    BRAND_NAME,
    "design system",
    "design tokens",
    "React components",
    "component library",
    "open source design system",
    "MCP",
  ],
  // The person, not the product: the head's author/creator agree with the
  // JSON-LD Person node and the footer credit, from the same brand constants.
  authors: [{ name: AUTHOR_NAME, url: AUTHOR_URL }],
  creator: AUTHOR_NAME,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: BRAND_NAME,
    locale: "en_US",
    type: "website",
    // og:image (and the Twitter image) come from the file-convention
    // opengraph-image.tsx routes — the root one plus per-section overrides —
    // so every page gets a branded 1200×630 card, not one static Thumbnail.
  },
  twitter: {
    // Card type only, inherited by every page. No title/description here:
    // Twitter falls back to each page's og:title/og:description, so pages get
    // their own card text instead of inheriting the homepage's.
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // The software keyboard shrinks the layout viewport rather than covering
  // it, so 100dvh surfaces (the phone chat takeover) end above the keys.
  // Android Chrome honours this; Safari ignores it, and the phone takeover
  // is built not to need it (the package's ChatWidget.css).
  interactiveWidget: "resizes-content",
  // The page runs under the notch and the home indicator, and anything that
  // meets those edges (the header drawer's full-screen sheet on a phone)
  // keeps clear of them with env(safe-area-inset-*), which reads 0 without
  // this.
  viewportFit: "cover",
  // Matches the white-floor UI: the served theme's page colour, pure white in light and its night ground in dark.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#1A1A1A" },
  ],
};

// Light and dark come from the package's own colorModeScript, the same
// pre-paint script a consumer renders, so the site and a stranger's app can
// never apply the mode differently. The site adds its own three facts after
// it: the stored theme preset, the stored background pick, and the ready mark.
const themeScript = `
${colorModeScript()}
(function() {
  var root = document.documentElement;
  /* The visitor's theme pick (the hero's dot row) rides the same pre-paint
     path as light/dark: the stored brand replaces the server's served theme
     before first render, so a returning visitor never flashes the wrong
     theme. The base theme's id (or its legacy one) means the raw token
     files' look (attribute off);
     storage being unavailable (private mode) leaves the served theme.
     A demo keeps a pick of its own and opens on its own theme
     (lib/theme/brand owns the table), unless it is framed in another page. */
  var scope = null;
  try {
    if (window.parent === window) {
      var paths = ${JSON.stringify(BRAND_SCOPE_PATHS)};
      for (var i = 0; i < paths.length && !scope; i++) if (location.pathname.indexOf(paths[i][0]) === 0) scope = paths[i][1];
    }
  } catch (e) {}
  if (scope) root.setAttribute('data-brand', ${JSON.stringify(BRAND_SCOPES)}[scope]);
  try {
    var brand = localStorage.getItem(scope ? 'brand:' + scope : 'brand');
    if (brand === '${BASE_THEME_ID}' || brand === '${LEGACY_BASE_THEME_ID}') root.removeAttribute('data-brand');
    else if (brand) root.setAttribute('data-brand', brand);
    /* The background pick (the header's switcher) rides the same path, so
       a visitor who chose a scene, or none, never sees the field first;
       lib/shaders/background-storage owns the key, the attribute and the
       list of ids the attribute carries. */
    var background = localStorage.getItem('${BACKGROUND_STORAGE_KEY}');
  } catch (e) {}
  /* Nothing valid stored (a first visit, or private mode) is the served
     default, so a first visit paints the default scene, never the field
     first. */
  if (${JSON.stringify(BACKGROUND_IDS)}.indexOf(background) === -1) background = '${DEFAULT_BACKGROUND}';
  if (${JSON.stringify(SCENE_BACKGROUND_IDS)}.indexOf(background) !== -1) root.setAttribute('${BACKGROUND_ATTR}', background);
  /* An attribute, not a class: React owns <html>'s className (the
     next/font variable class). Neither survives a hydration failure that
     reaches the root, though: React then strips every attribute on <html>
     before setting the ones it renders, so DocumentThemeGuard puts the
     mark, the mode and the theme pick back after that commit. */
  root.setAttribute('data-theme-ready', '');
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The next/font variable class lives on <html>, not <body>: globals.css
  // feeds var(--font-nunito-sans) into the design system's
  // --font-family-primary token at :root, and a custom property resolves its
  // var() references on the element that declares it — on <body> the variable
  // would be invisible to :root and the token would go invalid.
  return (
    // The served theme (SERVED_THEME_ID, its one home) rides its generated
    // stylesheet: data-brand on the server-rendered html. Every theme dot
    // swaps this attribute; the base theme's dot removes it (falling back
    // to the raw token files).
    <html
      lang="en"
      data-brand={SERVED_THEME_ID}
      data-theme="dark"
      data-theme-setting="system"
      className={nunitoSans.variable}
      suppressHydrationWarning
    >
      <head>
        {/* The page stays hidden until the script below marks the theme
            ready, so without JavaScript nothing would ever show it. */}
        <noscript>
          <style>{"html{visibility:visible!important}"}</style>
        </noscript>
        {/* The theme presets' faces load through the preset stylesheets
            themselves: each generated sheet carries self-hosted @font-face
            blocks for exactly the families its preset declares
            (src/fonts/presets/, shipped in the package), and the browser
            downloads a face only when a theme actually renders it. No
            Google Fonts request at runtime — the playground's typeface
            picker is the one surface that still loads its wider roster
            from Google, on mount, for faces the presets do not ship. */}
        {/* Material Symbols is self-hosted, never fetched from Google: the
            site draws icons from its own cut of the font, declared in
            globals.css (scripts/generate-site-icons.mjs writes it), with the
            design system's bundled @font-face (src/fonts/material-symbols.css,
            imported above) behind it as the fallback.

            The Google Fonts <link> that used to sit here is deliberately gone.
            Besides the duplicate request, that stylesheet ships its own
            `.material-symbols-rounded { font-size: 24px }` rule, which tied on
            specificity with the design system's token-driven sizing and — being
            a <link> in <head> — won, pinning every icon to 24px regardless of
            --icon-size. Re-adding it would silently break the icon-size scale.

            Nunito Sans comes from next/font/google, which self-hosts at build
            time, so no preconnect to fonts.googleapis.com is needed either. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildDesignSystemJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebsiteJsonLd()) }}
        />
        {/* Analytics runs only while GA_ID has a value; emptying it in the
            brand module is the off switch. A framed page (a template preview,
            which iframes a site page) skips the config, so a visit counts once.
            The advertising consents are denied before the tag starts, and Google
            signals and ad personalisation are off: /privacy promises no
            advertising, and the policy in next.config.ts blocks the ad hosts. */}
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
                gtag('set', 'allow_google_signals', false);
                gtag('js', new Date());
                if (window.self === window.top) gtag('config', '${GA_ID}', { allow_google_signals: false, allow_ad_personalization_signals: false });
              `}
            </Script>
          </>
        )}
      </head>
      <body>
        {/* Must run before first paint (html stays visibility:hidden until
            data-theme-ready lands). Emitted as raw HTML in a hidden div, not a React
            <script> element: parser-inserted scripts still execute, while
            React-rendered ones are inert on client render and trigger a dev
            warning ("Encountered a script tag while rendering…"). */}
        <div
          hidden
          dangerouslySetInnerHTML={{ __html: `<script>${themeScript}</script>` }}
        />
        {/* Restores what the script above wrote, if a client re-render of
            the root strips it from <html>. */}
        <DocumentThemeGuard />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {/* Site chrome, mounted once for the same reason the chat provider is:
            the root layout never remounts on client-side navigation. That is
            load-bearing here rather than tidy. Rendered per page, every route
            change destroyed the canvas and with it the GL context, forcing a
            fresh context, shader compile, link and reveal fade on every
            navigation — a context cannot outlive the canvas it was created
            from. Mounted here it is built once per session and navigation
            costs nothing. Pages that want the full-viewport variant say so
            with FullBleedBackground; see globals.css. */}
        <BlurBackground />
        {/* The line across the top of the window while a navigation is in
            flight: the old page stays up until the new one is ready, and
            this is what answers the click meanwhile. */}
        <NavProgress />
        {/* The chat provider lives here because the root layout never
            remounts on client-side navigation: the transcript, a stream in
            flight, and the draft all survive route changes. The panel mounts
            after {children} so it sits last in the tab order. */}
        {/* Next's Link for every library link on the site, the chat's
            answer links included (see SiteLinkProvider). */}
        <SiteLinkProvider>
        {/* The site's own controls (the header's theme, colour mode and
            background), registered by what draws them, so the site chat reads
            and sets them through the engine's use_control as any app's
            assistant does. The page gets a provider of its own inside the
            frame: a component page's live demos draw the same controls, and
            a demo's must never answer for the site's. */}
        <AppControlsProvider>
        <SiteChatProvider>
          {/* Internal plain-anchor clicks become client-side navigations, so
              the providers above (and an open chat) survive card links. */}
          <ClientNav />
          <NavScrollReset />
          {/* The site frame (header, sidebar, rail and footer), mounted once
              here around every page with the site's chrome, so it never
              remounts on navigation; each page renders only its article.
              The chat panel stays after it, last in the tab order. */}
          <SiteFrameMount>
            <AppControlsProvider>{children}</AppControlsProvider>
          </SiteFrameMount>
          <SiteChatMount />
          {/* The global command palette (an experiment): mounted once beside
              the chat, so Cmd+K and the header's search button work on every
              chrome-bearing page. Inside the chat provider because the
              palette both opens the panel and can hand it a typed query as
              a question (the ask row's send). */}
          <SitePaletteMount />
        </SiteChatProvider>
        </AppControlsProvider>
        </SiteLinkProvider>
      </body>
    </html>
  );
}
