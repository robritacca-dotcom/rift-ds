import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import PageLinks from "@/components/PageLinks/PageLinks";
import Link from "next/link";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { sectionLandingMetadata } from "@/config/navigation";
import { blockCategories, catalogueBlocks } from "@/data/blocks";
import { BlockCardGrid } from "./BlockCardGrid";
import s from "./page.module.css";

// Page-level, so it never cascades to the sub-pages (see sectionLandingMetadata).
export const metadata = sectionLandingMetadata("/blocks");

const ADD_SNIPPET = `npx ${PACKAGE_NAME} init block dashboard`;

/* The blocks index: every block in the catalogue, grouped the way the
   registry (src/cli/templates/blocks/registry.json) groups them, each card
   a picture of the page it opens. */
export default function BlocksPage() {
  return (
    <div className={s.dsContent}>
      <PageBreadcrumb />

      <div className={`${s.pageHeader} animate-in`}>
        <h1 className={s.pageTitle}>Blocks</h1>
        <PageLinks storybookPath="/?path=/story/blocks-pages--dashboard" />
      </div>

      <div className={`${s.introSection} animate-in animate-delay-1`}>
        <p className={s.subDisplay}>Starting pages with the layout already done</p>
        <p className={s.introBody}>
          A block is a whole page for a Next.js app, built from the components and laid out for a phone as well as a
          desktop. One command copies its files into your app. From then on they are yours to change, and a file you
          already have is never overwritten.
        </p>
        <p className={s.introBody}>
          Each one is a part and a page. The part takes your rows and tells you what changed. The page fills it with
          sample data, so you can see it work before you connect your own. To see blocks like these with an assistant
          and an agent working in them, open the{" "}
          <Link href="/demo" className={s.inlineLink}>demo</Link>.
        </p>
        <CodeBlock code={ADD_SNIPPET} language="bash" showCopy />
        <p className={s.sectionNote}>
          New app? Follow <Link href="/docs/get-started" className={s.inlineLink}>Get started</Link> first, so the
          tokens, the font and the colour mode are in place.
        </p>
      </div>

      <div className={`${s.categorySections} animate-in animate-delay-2`}>
        {blockCategories.map((category) => {
          const members = catalogueBlocks.filter((block) => block.category === category.id);
          return (
            <section key={category.id} id={category.id} className={s.section}>
              <SectionTitle title={category.label} trailing={`${members.length}`} divider={false} />
              <p className={s.sectionNote}>{category.description}</p>
              <BlockCardGrid blocks={members} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
