import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Accordion } from "rift-ds/components/Accordion/Accordion";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Table } from "rift-ds/components/Table/Table";
import { PACKAGE_NAME, SITE_URL } from "@/config/brand.generated";
import { THEME_IDS } from "rift-ds/tokens/values";
import { DEFAULT_THEME_LABEL, THEME_PRESETS } from "@/lib/theme/presets";
import s from "./page.module.css";

/* The schemas page, a short reference: where each published file is, the
   tokens' two forms. Every URL derives from SITE_URL; every count lives in the files themselves.
   A row that names one file links it, and the token files are linked theme
   by theme, so a crawler reaches every file from this page; a row that is a
   pattern (<slug>) stays text. */

const SCHEMA_URLS = [
  { what: "One component", where: `${SITE_URL}/schema/components/<slug>.json` },
  { what: "The index of every component schema", where: `${SITE_URL}/schema/components.json`, href: "/schema/components.json" },
  { what: "The meta-schema each component schema validates against", where: `${SITE_URL}/schema/component.schema.json`, href: "/schema/component.schema.json" },
  { what: "The meta-schema the index validates against", where: `${SITE_URL}/schema/components-index.schema.json`, href: "/schema/components-index.schema.json" },
  { what: "The tokens, one file per theme and mode (DTCG)", where: `${SITE_URL}/schema/tokens/<theme>.<mode>.tokens.json` },
  { what: "The list of every token file", where: `${SITE_URL}/schema/tokens/index.json`, href: "/schema/tokens/index.json" },
  { what: "The tokens resolved per theme, in the package", where: `${PACKAGE_NAME}/tokens/values` },
  { what: "The meta-schema the token values validate against", where: `${SITE_URL}/schema/token-values.schema.json`, href: "/schema/token-values.schema.json" },
] satisfies { what: string; where: string; href?: string }[];

/* Every shipped theme with its two token files, in the selector's order. */
const TOKEN_FILES = THEME_IDS.map((id) => ({
  id,
  label: THEME_PRESETS[id]?.label ?? DEFAULT_THEME_LABEL,
  light: `/schema/tokens/${id}.light.tokens.json`,
  dark: `/schema/tokens/${id}.dark.tokens.json`,
}));

const PROP_FIELDS = [
  { field: "name", what: "The prop name. Native attributes pass through every component and are not listed; only the component's own props are." },
  { field: "type", what: "The resolved TypeScript type as text, literal unions expanded." },
  { field: "typeKind", what: "The shape of the type, so a reader can branch without parsing TypeScript: enum, primitive, array, function, reference or other." },
  { field: "values", what: "The members of a literal union, present exactly when typeKind is enum. A prop typed through a named alias gets its members here too." },
  { field: "required", what: "Whether the prop must be passed." },
  { field: "description", what: "The prop's JSDoc description, present on every own prop by build rule." },
  { field: "default", what: "The default as a value: a number, a boolean, null, an enum member, or a string literal." },
  { field: "defaultExpression", what: "Any other default as source text: a function, a computed number, a template string or a reference to another prop." },
  { field: "deprecated", what: "Set when the prop carries a deprecation: the replacement guidance. The prop still works, because the published API only grows." },
  { field: "typeRefs", what: "The types in the file's types map that the prop's type names, so one prop's types can be read without the rest." },
];

const FETCH_SNIPPET = `curl ${SITE_URL}/schema/components/button.json | jq '.exports[0].props[] | {name, typeKind, values, default}'`;

const VALUES_SNIPPET = `import { tokenValue, THEME_IDS } from '${PACKAGE_NAME}/tokens/values';

tokenValue('--color-action-primary-bg', THEME_IDS[0], 'dark');`;

export default function SchemasPage() {
  return (
    <>
        <div className={s.dsContent}>
          <PageBreadcrumb />

          <div className={`${s.pageHeader} animate-in`}>
            <h1 className={s.pageTitle}>Schemas</h1>
          </div>

          <div className={`${s.introSection} animate-in animate-delay-1`}>
            <p className={s.subDisplay}>Every component and token as a file a program can read</p>
            <p className={s.introBody}>
              Generated on every build, so they always match what the package ships. For one
              component, use the For agents button on its page.
            </p>
          </div>

          <section id="where" className={`${s.section} animate-in animate-delay-2`}>
            <SectionTitle title="Where they are" />
            <Table
              bordered
              size="compact"
              caption="Where each schema lives"
              captionHidden
              columns={[
                { key: "what", header: "What", width: "40%" },
                { key: "where", header: "Where" },
              ]}
              rows={SCHEMA_URLS.map((row) => ({
                id: row.what,
                cells: {
                  what: row.what,
                  where: row.href ? (
                    <a href={row.href}>
                      <code className={s.defKey}>{row.where}</code>
                    </a>
                  ) : (
                    <code className={s.defKey}>{row.where}</code>
                  ),
                },
              }))}
            />
            <p className={s.sectionNote}>
              Every type a component&apos;s props name is in its schema: defined under{" "}
              <code>types</code>, nested types included, or listed under <code>externalTypes</code>{" "}
              with the package that defines it, such as <code>ReactNode</code> from React. Another
              component&apos;s whole props are a pointer to that component&apos;s own schema instead.
            </p>
            <p className={s.sectionNote}>
              These properties sit beside the props. <code>keyboard</code> lists the keys the
              component is tested against, one entry per WAI-ARIA pattern it follows.{" "}
              <code>keys</code> says who owns its keys where no pattern covers them: the component
              itself, the platform, or no one, because nothing takes focus. <code>size</code> is
              what the import costs, as gzipped bytes. <code>alternatives</code> names the
              components it could be mistaken for, each with when to pick it instead.
            </p>
            <CodeBlock code={FETCH_SNIPPET} language="bash" showCopy />
            <Accordion
              items={[
                {
                  id: "prop-fields",
                  title: "What a prop holds in a component schema",
                  content: (
                    <Table
                      bordered
                      size="compact"
                      caption="The fields of a prop in a component schema"
                      captionHidden
                      columns={[
                        { key: "field", header: "Field", width: "28%" },
                        { key: "what", header: "What it holds" },
                      ]}
                      rows={PROP_FIELDS.map((row) => ({
                        id: row.field,
                        cells: { field: <code className={s.defKey}>{row.field}</code>, what: row.what },
                      }))}
                    />
                  ),
                },
              ]}
            />
          </section>

          <section id="design-tokens" className={`${s.section} animate-in animate-delay-3`}>
            <SectionTitle title="Design tokens" />
            <p className={s.sectionNote}>
              In code, <code>{PACKAGE_NAME}/tokens/values</code> gives every token&apos;s value for
              every theme in light and dark.
            </p>
            <CodeBlock code={VALUES_SNIPPET} language="ts" showCopy />
            <p className={s.sectionNote}>
              For design tools such as Figma, Style Dictionary or Tokens Studio, the same tokens are
              DTCG files under <code>/schema/tokens/</code>, one per theme and mode, with semantic
              tokens kept as aliases of their primitives.{" "}
              <a href="/schema/tokens/index.json" className={s.inlineLink}>index.json</a> lists them all.
            </p>
            <p className={s.sectionNote}>
              DTCG is the format of the{" "}
              <a href="https://www.designtokens.org/" className={s.inlineLink}>W3C Design Tokens Community Group</a>, and the
              files follow its
              2025.10 release. Every token carries its DTCG type: colour, dimension, number, font
              family and weight, shadow, duration or easing curve. Every semantic token also carries
              a description of its role: what it is for and where it is used, which its name alone
              does not say. Breakpoint overrides stay in{" "}
              <code>{PACKAGE_NAME}/tokens/values</code>, since DTCG has no way to say them.
            </p>
            <Table
              bordered
              size="compact"
              caption="The token files of each theme"
              captionHidden
              columns={[
                { key: "theme", header: "Theme", width: "40%", rowHeader: true },
                { key: "light", header: "Light" },
                { key: "dark", header: "Dark" },
              ]}
              rows={TOKEN_FILES.map((theme) => ({
                id: theme.id,
                cells: {
                  theme: theme.label,
                  light: <a href={theme.light}>{theme.light.split("/").pop()}</a>,
                  dark: <a href={theme.dark}>{theme.dark.split("/").pop()}</a>,
                },
              }))}
            />
          </section>
        </div>
    </>
  );
}
