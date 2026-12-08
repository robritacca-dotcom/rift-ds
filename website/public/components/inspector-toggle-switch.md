# Inspector toggle switch

One-row switch for inspector panels, where the whole bar toggles and the track sits at its end.

Generated from the rift-ds registry and prop JSDoc, version 1.48.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: inspector
- Import: `import { InspectorToggleSwitch } from 'rift-ds';`
- Deep import: `import { InspectorToggleSwitch } from 'rift-ds/components/Inspector/InspectorToggleSwitch';`
- Rendering: client component (declares 'use client')
- Size: 2.6 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/inspector-toggle-switch
- Schema: https://rift-ds.com/schema/components/inspector-toggle-switch.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Toggle switch](https://rift-ds.com/components/toggle-switch.md) instead when the switch sits on a page or in a form rather than in an inspector panel’s row.

## InspectorToggleSwitch props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  | The setting's name, drawn inside the bar on the left. Also the switch's accessible name. |
| size | `"default" \| "compact"` | no | `'default'` | Component size, matching Button: `default` is 40px tall, `compact` 32px (not the native character-width `size` attribute). |
| onCheckedChange | `((checked: boolean) => void)` | no |  | Convenience callback receiving the checked state directly. Fires alongside `onChange`, which keeps the standard React event signature. |
| className | `string` | no | `''` | Additional CSS classes, applied to the bar rather than the <input>. |

## Keyboard

Every row is pressed by an automated test, in a left-to-right and a right-to-left layout.

Follows the WAI-ARIA switch pattern (https://www.w3.org/WAI/ARIA/apg/patterns/switch/).

| Key | What it does |
| --- | --- |
| Space | Turns the switch on, or off when it is on. |
