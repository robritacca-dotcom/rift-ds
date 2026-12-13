/**
 * /demo/how-it-works/design-system: the system the Rift demo is drawn with. The
 * component list is read from the site's dependency graph at build time
 * (lib/demos/built-with.ts), so it is always what the demo really uses; the prose
 * is the owner's, so the page is in the chat corpus.
 */

import type { Metadata } from "next";
import NextLink from "next/link";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Link } from "rift-ds/components/Link/Link";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import { allDemoPages, demoById } from "@/data/demos";
import { demoBuiltWith } from "@/lib/demos/built-with";

export const metadata: Metadata = { title: "The design system" };

const demo = demoById("rift")!;

export default function DesignSystemPage() {
  const builtWith = demoBuiltWith();
  return (
    <>
      <DemoPageHeader
        title="The design system"
        description={allDemoPages(demo).find((page) => page.id === "design-system")!.description}
      />

      <Stack as="section" gap="400" aria-labelledby="tokens">
        <Heading level={2} tier="heading-3" id="tokens">
          Tokens and themes
        </Heading>
        <Prose>
          <p>
            Every colour, type size, space, corner and movement on these pages is a design token, never a value written by hand. Change the theme from the sidebar&apos;s Theme row, or light and dark from Mode, and every page follows, because each one asks for a role, such as the action colour, rather than a colour.
          </p>
        </Prose>
        <Stack direction="row" gap="400" wrap>
          <Link /* density: compact by design, a link list on a reading page */ href="/foundations/themes" variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
            Themes
          </Link>
          <Link /* density: compact by design, a link list on a reading page */ href="/foundations/colour-mode" variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
            Colour modes
          </Link>
        </Stack>
      </Stack>

      <Stack as="section" gap="400" aria-labelledby="shell">
        <Heading level={2} tier="heading-3" id="shell">
          The shell
        </Heading>
        <Prose>
          <p>
            The sidebar, the bar along the top and the docked assistant are one app shell, in one of three modes: flush, floating and inset. The sidebar&apos;s Layout row switches between them. A section opens its pages in the sidebar&apos;s side panel, its dashboard first.
          </p>
        </Prose>
        <Stack direction="row" gap="400" wrap>
          <Link /* density: compact by design, a link list on a reading page */ href="/components/app-layout" variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
            App layout
          </Link>
          <Link /* density: compact by design, a link list on a reading page */ href="/components/app-sidebar" variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
            App sidebar
          </Link>
        </Stack>
      </Stack>

      <Stack as="section" gap="400" aria-labelledby="components">
        <Heading level={2} tier="heading-3" id="components">
          The components
        </Heading>
        <Prose>
          <p>
            These are the library&apos;s components the demo draws with, read from the demo&apos;s own code each time the site is built, so the list is always what the pages really use. Each links to its documentation.
          </p>
        </Prose>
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
      </Stack>
    </>
  );
}
