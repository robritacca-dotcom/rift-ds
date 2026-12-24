# Timeline

Ordered sequences: histories and steppers.

Generated from the rift-ds registry and prop JSDoc, version 1.62.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: data-display
- Import: `import { Timeline } from 'rift-ds';`
- Deep import: `import { Timeline } from 'rift-ds/components/Timeline/Timeline';`
- Rendering: server-renderable (no 'use client')
- Size: 1.9 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/timeline
- Schema: https://rift-ds.com/schema/components/timeline.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Stepper](https://rift-ds.com/components/stepper.md) instead when the steps track the reader’s progress through a flow.
- Use [Instructions](https://rift-ds.com/components/instructions.md) instead when the steps tell the reader what to do, each with a label and a description.

## Timeline props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| variant | `"default" \| "company"` | no |  | Which layout the timeline draws. Omitted or `default`: a flat sequence of steps or events with dot, number or icon markers. `company`: roles grouped under a company logo, for résumé and pipeline histories. |
| items | `TimelineItem[] \| TimelineCompany[]` | yes |  | The entries, in order. Their shape follows `variant`: in the default layout, steps or events (`TimelineItem`). In the `company` layout, companies with their roles (`TimelineCompany`). |
| orientation | `"horizontal" \| "vertical"` | no | `'vertical'` | `vertical` timeline (default) or `horizontal` stepper |
| numbered | `boolean` | no | `false` | Number the markers 1..n instead of dots |
| size | `"default" \| "compact"` | no | `'default'` | `compact` sets the titles and descriptions a step smaller and the entries closer, for a panel or a card. Default layout only: the `company` layout has one size. |
| locale | `string` | no | `'en-US'` | The BCP 47 locale the marker numbers are written in, such as `ar-EG`. Defaults to `en-US`. Timeline can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| loading | `boolean` | no | `false` | Holds placeholder entries, a marker beside two lines, while the entries are being fetched: as many as `items` holds, or three when it is empty. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |
| presentLabel | `string` | no | `'Present'` | Text shown in place of the end date for a role marked `present` |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### TimelineCompany

A company/tool entry grouping one or more roles under a logo (`company` variant).

```ts
interface TimelineCompany {
  /** What the entry groups under, shown beside its marker: a company or tool name, or a day. Pass a Heading to put it in the page's outline. */
  name: React.ReactNode;
  /** The marker at the top of the entry's stem, 32px: a logo image, or an Icon tile. With none, the marker is the plain dot the default layout draws, for a log grouped by day or period. */
  logo?: React.ReactNode;
  /** One or more roles nested under this entry */
  roles?: TimelineRole[];
  /** Anything else the entry holds beside its stem, after any roles: a day's list of changes. */
  content?: React.ReactNode;
}
```

### TimelineItem

```ts
interface TimelineItem {
  /** Step or event title */
  title: string;
  /** Small line above the title, e.g. a date range or stage tag */
  meta?: string;
  /** Body content under the title */
  description?: React.ReactNode;
  /** Icon shown in the marker (overrides dot/number) — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
}
```

### TimelineRole

A single role/position within a company entry (`company` variant).

```ts
interface TimelineRole {
  /** Role or position title */
  title: string;
  /** Secondary line under the title, e.g. the team, org, or product the role sat in */
  subtitle?: React.ReactNode;
  /** Start of the date range, e.g. "May 2024" (omit for entries with no dates) */
  start?: string;
  /** End of the date range, e.g. "Jan 2026" (ignored when `present` is set) */
  end?: string;
  /** Renders a green "Present" in place of `end` for current roles */
  present?: boolean;
  /** Optional summary paragraph under the role header */
  description?: React.ReactNode;
  /** Optional bullet points; each entry is rendered as an `<li>` */
  bullets?: React.ReactNode[];
}
```

Types from other packages: `ReactNode` (react).
