import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import PageLinks from "@/components/PageLinks/PageLinks";
import ComponentCardGrid from "@/components/ComponentCardGrid/ComponentCardGrid";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { pageOpenGraph, TITLE_TEMPLATE } from "@/config/navigation";
import { blockPages, blockPath, blockPreviewPath, blockStoryPath, catalogueBlocks } from "@/data/blocks";
import { BLOCK_GUIDES } from "@/data/block-guides";
import { blockComponents, blockSources } from "@/data/block-sources";
import { BlockPreview } from "../BlockPreview";
import s from "../page.module.css";

/**
 * One block's page: the page it writes, live, the command that adds it, what
 * to connect to make it live, its source and the components it is made of.
 * Everything but the "Make it live" steps (data/block-guides.ts) comes from
 * the blocks registry and the block's own files.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return catalogueBlocks.map(({ name }) => ({ name }));
}

type Params = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { name } = await params;
  const block = catalogueBlocks.find((entry) => entry.name === name);
  if (!block) return {};
  const title = `${block.label} block`;
  return {
    title: { absolute: TITLE_TEMPLATE.replace("%s", title) },
    description: block.description,
    alternates: { canonical: blockPath(name) },
    openGraph: pageOpenGraph(title, block.description, blockPath(name)),
  };
}

export default async function BlockPage({ params }: Params) {
  const { name } = await params;
  const block = catalogueBlocks.find((entry) => entry.name === name);
  if (!block) notFound();
  const pages = blockPages(block);

  return (
    <div className={s.dsContent}>
      <PageBreadcrumb />

      <div className={`${s.pageHeader} animate-in`}>
        <h1 className={s.pageTitle}>{block.label}</h1>
        <PageLinks storybookPath={blockStoryPath(block.name)} />
      </div>

      <div className={`${s.introSection} animate-in animate-delay-1`}>
        <p className={s.introBody}>{block.description}</p>
        <CodeBlock code={`npx ${PACKAGE_NAME} init block ${block.name}`} language="bash" showCopy />
      </div>

      <section id="preview" className={`${s.section} animate-in animate-delay-2`}>
        <SectionTitle title="Preview" />
        <BlockPreview
          title={block.label}
          pages={pages.map((page) => ({ key: page.key, label: page.label, src: blockPreviewPath(block.name, page.route) }))}
        />
        {block.demo && (
          <p className={s.sectionNote}>
            See the same kind of page with an assistant and an agent working in it, in{" "}
            <Link href={block.demo} className={s.inlineLink} target="_blank" rel="noopener noreferrer">the demo</Link>.
          </p>
        )}
      </section>

      <section id="make-it-live" className={s.section}>
        <SectionTitle title="Make it live" />
        <p className={s.sectionNote}>The block runs on sample data. Connect your own in the files it wrote:</p>
        <ol className={s.steps}>
          {BLOCK_GUIDES[block.name].map((step) => (
            <li key={step.names[0]}>
              {step.names.map((identifier, i) => (
                <span key={identifier}>
                  {i > 0 && ", "}
                  <code>{identifier}</code>
                </span>
              ))}
              : {step.text}
            </li>
          ))}
        </ol>
        <p className={s.sectionNote}>
          To add an assistant that can read and change the page, follow{" "}
          <Link href="/docs/ai-actions" className={s.inlineLink}>AI actions</Link>.
        </p>
      </section>

      <section id="source" className={s.section}>
        <SectionTitle title="Source" />
        <CodeBlock
          tabs={blockSources(block).map(({ file, code }) => ({ value: file, label: file.split("/").slice(-2).join("/"), code }))}
          language="tsx"
          showCopy
          collapsible
        />
        <p className={s.sectionNote}>Everything the command writes, with the pages its own links open:</p>
        <CodeBlock code={block.files.join("\n")} language="text" />
      </section>

      <section id="components" className={s.section}>
        <SectionTitle title="Components it uses" />
        <ComponentCardGrid components={blockComponents(block)} />
      </section>
    </div>
  );
}
