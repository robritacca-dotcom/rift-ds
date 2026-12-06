# Usage card

An agent's budgets at a glance: context window and plan limits as meter rows with reset captions.

Generated from the rift-ds registry and prop JSDoc, version 1.47.1. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: ai
- Import: `import { UsageCard } from 'rift-ds';`
- Deep import: `import { UsageCard } from 'rift-ds/components/UsageCard/UsageCard';`
- Rendering: server-renderable (no 'use client')
- Size: 1.5 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/usage-card
- Schema: https://rift-ds.com/schema/components/usage-card.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## UsageCard props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| items | `UsageItem[]` | yes |  | The budgets to show, one meter row each |
| title | `string` | no |  | Card title in the shared chart-chrome header. Note: this shadows the native `title` tooltip attribute, which UsageCard does not expose. |
| subtitle | `string` | no |  | Supporting line under the title |
| thresholds | `{ warning?: number; error?: number; }` | no |  | Fractions of an item's max where its fill recolours to warning and then error |
| bare | `boolean` | no | `false` | Chrome off (no border, padding, or fill) for use inside a panel that supplies the surface |
| locale | `string` | no | `'en-US'` | The BCP 47 locale each meter's readout is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider. |
| loading | `boolean` | no | `false` | Holds a placeholder row per budget, a label line over a bar, while the usage is being fetched: as many as `items` holds, or two when it is empty. |
| loadingLabel | `string` | no | `'Loading'` | Accessible name announced while `loading`. |
| className | `string` | no | `''` | Additional CSS classes |

## Keyboard

Nothing here takes focus, so there are no keys. A test holds that.

## Types

### UsageItem

One budgeted quantity in the card — a meter row with an optional reset caption.

```ts
interface UsageItem {
  /** What is being budgeted, e.g. the context window or a weekly limit */
  label: string;
  /** Current level */
  value: number;
  /** Upper bound of the budget; defaults to 100 */
  max?: number;
  /** Readout override replacing the default percentage, e.g. a token count */
  valueText?: string;
  /** Caption under the bar's trailing edge, e.g. when the limit resets */
  resetLabel?: string;
  /** Status override; left unset, the fill recolours through the card's thresholds */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
}
```
