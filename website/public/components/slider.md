# Slider

Range input for selecting a value between a minimum and maximum, in default and compact sizes.

Generated from the rift-ds registry and prop JSDoc, version 1.47.0. The same data ships in the package's .d.ts and is served by the MCP endpoint at https://rift-ds.com/api/mcp.

- Category: forms
- Import: `import { Slider } from 'rift-ds';`
- Deep import: `import { Slider } from 'rift-ds/components/Slider/Slider';`
- Rendering: client component (declares 'use client')
- Size: 1.1 kB gzipped with everything it imports, peer dependencies not counted
- Live docs: https://rift-ds.com/components/slider
- Schema: https://rift-ds.com/schema/components/slider.json (JSON, validates against https://rift-ds.com/schema/component.schema.json)

## Alternatives

- Use [Inspector slider](https://rift-ds.com/components/inspector-slider.md) instead when the slider is one labelled row of an inspector panel, where the whole bar is the control.

## Slider props

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| label | `string` | no |  | Label text rendered above the slider, which names it. Without one the slider is named by the native `aria-label`, then the deprecated `ariaLabel`, and defaults to "Slider" so it is never nameless. |
| helperText | `string` | no |  | Helper or error message rendered below the slider |
| error | `boolean` | no | `false` | Error state — recolours the helper text and marks the slider invalid |
| required | `boolean` | no | `false` | Marks the slider required and renders the required marker on its label |
| showValue | `boolean` | no | `false` | Shows the current value opposite the helper line |
| value | `number` | no |  | Current value (controlled). Leave it undefined for an uncontrolled slider, which keeps its own state seeded from `defaultValue`. |
| defaultValue | `number` | no | `50` | Initial value when uncontrolled (`value` undefined). Defaults to 50. |
| min | `number` | no | `0` | Minimum value |
| max | `number` | no | `100` | Maximum value |
| step | `number` | no | `1` | Step increment |
| size | `"default" \| "compact"` | no | `'default'` | Component size (not the native character-width `size` attribute) |
| onValueChange | `((value: number) => void)` | no |  | Convenience callback receiving the numeric value directly. Fires alongside `onChange`, which keeps the standard React event signature so form libraries work unmodified. |
| className | `string` | no | `''` | Additional CSS classes — applied to the wrapper, not the <input> |
| ariaLabel | `string` | no |  | Legacy accessible-name prop. Deprecated: Pass the native `aria-label` attribute instead. |

## Keyboard

A native range input: the browser’s own arrow, Home, End and Page keys move it. Those keys belong to the platform, so no test of this library presses them.
