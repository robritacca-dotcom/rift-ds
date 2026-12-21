/**
 * /demo/how-it-works/design-system: the system the Rift demo is drawn with, with
 * its themes and shells to press. The component list is read from the site's
 * dependency graph at build time (lib/demos/built-with.ts), so it is always what
 * the demo really uses; the prose is the owner's.
 */

import type { Metadata } from "next";
import NextLink from "next/link";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Link } from "rift-ds/components/Link/Link";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { GuideLinks, GuideSection } from "@/components/demos/guide";
import { ShellChooser, ThemeChooser } from "@/components/demos/guidePictures";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";
import { demoBuiltWith } from "@/lib/demos/built-with";

export const metadata: Metadata = { title: "The design system" };

const demo = demoById("rift")!;

export default function DesignSystemPage() {
  const builtWith = demoBuiltWith();
  return (
    <>
      <DemoPageHeader title="The design system" description={allDemoPages(demo).find((page) => page.id === "design-system")!.description} />

      <GuideSection id="tokens" title="Tokens and themes" lead="Every colour, size, space and corner here is a design token that names a role, such as the action colour. Press a theme and every page follows.">
        <ThemeChooser />
        <GuideLinks
          links={[
            { href: "/foundations/themes", label: "Themes" },
            { href: "/foundations/colour-mode", label: "Colour modes" },
          ]}
        />
      </GuideSection>

      <GuideSection id="shell" title="The shell" lead="The rail, the top bar and the docked assistant are one app shell, in one of three layouts.">
        <ShellChooser />
        <GuideLinks
          links={[
            { href: "/components/app-layout", label: "App layout" },
            { href: "/components/app-sidebar", label: "App sidebar" },
          ]}
        />
      </GuideSection>

      <GuideSection id="components" title="The components" lead="Read from the demo's own code each time the site is built, so this is always what the pages really use.">
        <Grid columns={2} minColumnWidth="15rem">
          <Panel bordered>
            <Stat icon="widgets" value={builtWith.componentCount} label="Components in use" />
          </Panel>
          <Panel bordered>
            <Stat icon="palette" value={builtWith.tokenCount} label="Design tokens in use" />
          </Panel>
        </Grid>
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          columns={[
            { key: "component", header: "Component", rowHeader: true },
            { key: "kind", header: "Kind" },
            { key: "does", header: "What it is" },
          ]}
          rows={builtWith.categories.flatMap((category) =>
            category.components.map((meta) => ({
              id: meta.slug,
              cells: {
                component: (
                  <Link /* density: an inline link in a table cell, at the cell's type */ href={`/components/${meta.slug}`} linkComponent={NextLink}>
                    {meta.label}
                  </Link>
                ),
                kind: category.label,
                does: meta.description,
              },
            })),
          )}
        />
      </GuideSection>
    </>
  );
}
