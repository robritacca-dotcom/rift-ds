---
version: alpha
name: "Volt"
description: "The Volt theme of rift-ds: its colours, type, shape, space and depth, as the theme resolves them."

colors:
  primary: "#2b3139"
  primary-hover: "#1e2329"
  primary-active: "#181a20"
  on-primary: "#fcd535"
  primary-dark: "#fcd535"
  canvas-light: "#ffffff"
  canvas-dark: "#0f1216"
  surface: "#ffffff"
  surface-dark: "#1e2329"
  surface-soft: "#f5f5f5"
  ink: "#181a20"
  ink-dark: "#eaecef"
  display: "#181a20"
  display-dark: "#eaecef"
  heading: "#181a20"
  heading-dark: "#eaecef"
  logo: "#2b3139"
  logo-dark: "#fcd535"
  logo-end: "#181a20"
  logo-end-dark: "#fde789"
  text-secondary: "#474d57"
  text-tertiary: "#687180"
  border: "#eaecef"
  input: "#ffffff"
  error: "#cc3a4d"
  success: "#0b9d64"
  warning: "#c1682e"
  info: "#5995f7"
  accent-amber: "#f0b90b"
  accent-cobalt: "#3b82f6"
  accent-coral: "#f6465d"
  accent-gold: "#fcd535"
  accent-mint: "#0ecb81"
  accent-violet: "#2dbdb6"
  chart-1: "#fcd535"
  chart-2: "#0ecb81"
  chart-3: "#3b82f6"
  chart-4: "#f6465d"
  chart-5: "#2dbdb6"
  chart-6: "#f0b90b"

typography:
  display-lg:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 96px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: 0.01em
  display-md:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: 0.005em
  sub-display:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: 0.005em
  heading-1:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: 0.005em
  heading-2:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0.005em
  heading-3:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0.005em
  title:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.02em
  body-md:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: -0.01em
  body-emphasis:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.02em
  body-sm:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.01em
  caption:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: -0.01em
  overline:
    fontFamily: "'Manrope', sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.07em

rounded:
  xs: 1px
  sm: 2px
  md: 4px
  input: 6px
  lg: 8px
  card: 12px
  xl: 24px
  pill: 6px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 11px
  lg: 15px
  xl: 19px
  xxl: 38px

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  text-input:
    backgroundColor: "{colors.input}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
---

# Volt theme

Volt: Manrope throughout, #2b3139 for actions, buttons squared to 6px, 6px inputs and 12px cards. Flat: no shadows at all. Surfaces separate from the page by contrast alone.

Take it whole: `import 'rift-ds/tokens/presets/presets.css'` after the tokens, then set `data-brand="gold"` on `<html>`. Or take it as a starting point: any token your own CSS sets outranks the theme in light and dark, so keep its colours and change its face, say. See it at https://rift-ds.com/foundations/themes/gold.

## Colour

One action colour, kept for primary buttons, focus rings, the checked state of a control and the selected item of a set. Everything else is the neutral scale and five status roles. The logo wears the action colour (`logo`). Its mark is a gradient within that one colour (`logo-end`).

| Role | Light | Dark | Token |
| --- | --- | --- | --- |
| `primary` | `#2b3139` | `#fcd535` | `--color-action-primary-bg` |
| `primary-hover` | `#1e2329` | `#fddc57` | `--color-action-primary-bg-hover` |
| `primary-active` | `#181a20` | `#fde789` | `--color-action-primary-bg-active` |
| `on-primary` | `#fcd535` | `#0f1216` | `--color-action-primary-text` |
| `canvas-light` | `#ffffff` | `#0f1216` | `--color-bg-page-primary` |
| `surface` | `#ffffff` | `#1e2329` | `--color-bg-container-primary` |
| `surface-soft` | `#f5f5f5` | `#2b3139` | `--color-bg-container-secondary` |
| `ink` | `#181a20` | `#eaecef` | `--color-text-primary` |
| `display` | `#181a20` | `#eaecef` | `--color-text-display` |
| `heading` | `#181a20` | `#eaecef` | `--color-text-heading` |
| `logo` | `#2b3139` | `#fcd535` | `--color-brand-mark` |
| `logo-end` | `#181a20` | `#fde789` | `--color-brand-mark-end` |
| `text-secondary` | `#474d57` | `#b7bdc6` | `--color-text-secondary` |
| `text-tertiary` | `#687180` | `#929aa5` | `--color-text-tertiary` |
| `border` | `#eaecef` | `#2b3139` | `--color-bg-container-border` |
| `input` | `#ffffff` | `#1e2329` | `--color-input-bg-primary` |
| `error` | `#cc3a4d` | `#f76174` | `--color-status-error-icon` |
| `success` | `#0b9d64` | `#0ecb81` | `--color-status-positive-icon` |
| `warning` | `#c1682e` | `#ff8a3d` | `--color-status-warning-icon` |
| `info` | `#5995f7` | `#79a9f9` | `--color-status-info-icon` |

Accents, for charts and the background field: amber `#f0b90b`, cobalt `#3b82f6`, coral `#f6465d`, gold `#fcd535`, mint `#0ecb81`, violet `#2dbdb6`.

## Typography

Manrope throughout. Levels inside a tier share a weight and step by size. Every tier is set in the ink.

| Style | Face | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| `display-lg` | Manrope | 96px | 700 | 1.05 | 0.01em |
| `display-md` | Manrope | 64px | 700 | 1.1 | 0.005em |
| `sub-display` | Manrope | 30px | 700 | 44px | 0.005em |
| `heading-1` | Manrope | 30px | 600 | 44px | 0.005em |
| `heading-2` | Manrope | 26px | 600 | 32px | 0.005em |
| `heading-3` | Manrope | 22px | 600 | 28px | 0.005em |
| `title` | Manrope | 16px | 600 | 24px | -0.02em |
| `body-md` | Manrope | 16px | 400 | 24px | -0.01em |
| `body-emphasis` | Manrope | 16px | 500 | 24px | -0.02em |
| `body-sm` | Manrope | 14px | 400 | 20px | -0.01em |
| `caption` | Manrope | 12px | 400 | 16px | -0.01em |
| `overline` | Manrope | 14px | 600 | 20px | 0.07em |

## Shape

Buttons squared to 6px, 6px inputs and 12px cards. Radius belongs to the element type, never to one instance.

- `xs`: 1px (`--radius-050`)
- `sm`: 2px (`--radius-100`)
- `md`: 4px (`--radius-200`)
- `input`: 6px (`--radius-300`)
- `lg`: 8px (`--radius-400`)
- `card`: 12px (`--radius-600`)
- `xl`: 24px (`--radius-1200`)
- `pill`: 6px (`--radius-pill`)

## Space

- `xxs`: 2px (`--gap-050`)
- `xs`: 4px (`--gap-100`)
- `sm`: 8px (`--gap-200`)
- `md`: 11px (`--gap-300`)
- `lg`: 15px (`--gap-400`)
- `xl`: 19px (`--gap-500`)
- `xxl`: 38px (`--gap-1000`)

## Depth

Flat: no shadows at all. Surfaces separate from the page by contrast alone.

## Motion

- `fast`: 135ms
- `base`: 180ms
- `slow`: 270ms
