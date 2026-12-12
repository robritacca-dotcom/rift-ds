#!/usr/bin/env node
/**
 * Builds the MCP App views into single HTML documents for /api/mcp to serve.
 *
 * An MCP App is one HTML resource the host loads into a sandboxed iframe, so
 * everything the view runs (React, the rift-ds components, the token CSS) is
 * inlined here. The one thing left outside is the fonts: the icon font rift-ds
 * ships is the whole variable face, megabytes, so the view's HTML links Google
 * Fonts for Nunito Sans and the few icons the card draws, and the resource
 * declares that origin in its CSP. The @font-face in rift-ds's icon CSS is
 * stripped here, so the link's face (the same family name) is the one used.
 *
 * Output: website/mcp-apps/built/action-card.html, which /api/mcp reads from
 * disk (lib/demos/action-card-app.ts; next.config.ts traces the folder into
 * the route's function). It sits outside website/src on purpose: the
 * validators read src as site source, and this is a build of it.
 * EXPERIMENT: committed output, not yet a chain generator with surface().
 *
 *   node website/mcp-apps/build.mjs
 *   node website/mcp-apps/build.mjs --dev-host <file.html>   # also the local stand-in host (dev-host/), written to <file>
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const here = dirname(fileURLToPath(import.meta.url));
const website = join(here, "..");

/** Drops the icon font's @font-face: the view links the face instead of inlining megabytes. */
const stripIconFace = {
  name: "strip-icon-face",
  enforce: "pre",
  transform(code, id) {
    if (!id.includes("material-symbols.css")) return null;
    return code.replace(/@font-face\s*{[^}]*}/, "");
  },
};

const VIEWS = [{ dir: "action-card", out: join(here, "built/action-card.html") }];

/** One view's folder, built and inlined into a single HTML document. */
async function singleFile(dir) {
  const result = await build({
    root: join(here, dir),
    configFile: false,
    logLevel: "warn",
    plugins: [stripIconFace, react()],
    resolve: { alias: { "@": join(website, "src") } },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      write: false,
      cssCodeSplit: false,
      modulePreload: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });
  const output = (Array.isArray(result) ? result[0] : result).output;
  let html = String(output.find((file) => file.fileName.endsWith(".html")).source);
  for (const file of output) {
    if (file.type === "chunk") {
      const code = file.code.replace(/<\/script/gi, "<\\/script");
      html = html.replace(new RegExp(`<script[^>]*src="[^"]*${file.fileName}"[^>]*></script>`), () => `<script type="module">${code}</script>`);
    } else if (file.fileName.endsWith(".css")) {
      const css = String(file.source).replace(/<\/style/gi, "<\\/style");
      html = html.replace(new RegExp(`<link[^>]*href="[^"]*${file.fileName}"[^>]*>`), () => `<style>${css}</style>`);
    }
  }
  if (/src="\/assets|href="\/assets/.test(html)) throw new Error(`${dir}: an asset was left uninlined`);
  return html;
}

for (const view of VIEWS) {
  const html = await singleFile(view.dir);
  mkdirSync(dirname(view.out), { recursive: true });
  writeFileSync(view.out, `<!-- Built by website/mcp-apps/build.mjs from website/mcp-apps/${view.dir}/. Do not edit. -->\n${html}`);
  console.log(`${view.dir}: ${(html.length / 1024).toFixed(0)} KB -> ${view.out.replace(website + "/", "website/")}`);
}

const devHost = process.argv.indexOf("--dev-host");
if (devHost > -1) {
  const out = process.argv[devHost + 1];
  if (!out) throw new Error("--dev-host needs a file to write");
  writeFileSync(out, await singleFile("dev-host"));
  console.log(`dev-host -> ${out}`);
}
