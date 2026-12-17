---
version: alpha
name: "Smoke"
description: "The Smoke theme of rift-ds: its colours, type, shape, space and depth, as the theme resolves them."

colors:
  primary: "#212121"
  primary-hover: "#1a1a1a"
  primary-active: "#161616"
  on-primary: "#eaeaea"
  primary-dark: "#f1f1f1"
  canvas-light: "#ffffff"
  canvas-dark: "#1b1b1b"
  surface: "#f5f5f5"
  surface-dark: "rgba(34, 34, 34, 0.8)"
  surface-soft: "#eaeaea"
  ink: "#1a1a1a"
  ink-dark: "#f1f1f1"
  display: "#1a1a1a"
  display-dark: "#f1f1f1"
  heading: "#1a1a1a"
  heading-dark: "#f1f1f1"
  logo: "#212121"
  logo-dark: "#f1f1f1"
  logo-end: "#161616"
  logo-end-dark: "#bcbcbc"
  text-secondary: "#303030"
  text-tertiary: "#6d6d6d"
  border: "rgba(234, 234, 234, 0.5)"
  input: "#ffffff"
  error: "#b61131"
  success: "#0a7553"
  warning: "#a53e08"
  info: "#527df2"
  accent-amber: "#ff8e4a"
  accent-cobalt: "#4a7bff"
  accent-coral: "#f2506f"
  accent-gold: "#f4cf5e"
  accent-mint: "#3eddb0"
  accent-violet: "#9a6bff"
  chart-1: "#3366f0"
  chart-2: "#12c98e"
  chart-3: "#f2c440"
  chart-4: "#ee4566"
  chart-5: "#8f55f5"
  chart-6: "#f57a3a"

typography:
  display-lg:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 96px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0.02em
  display-md:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0.015em
  sub-display:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 30px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: 0.015em
  heading-1:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: 0.015em
  heading-2:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0.015em
  heading-3:
    fontFamily: "'Montserrat', sans-serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0.015em
  title:
    fontFamily: "'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.01em
  body-md:
    fontFamily: "'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0
  body-emphasis:
    fontFamily: "'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.01em
  body-sm:
    fontFamily: "'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0
  caption:
    fontFamily: "'Inter', sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0
  overline:
    fontFamily: "'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.08em

rounded:
  xs: 1px
  sm: 2px
  md: 3px
  input: 5px
  lg: 6px
  card: 10px
  xl: 19px
  pill: 5px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 40px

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

# Smoke theme

Smoke: Montserrat headings over Inter text, #212121 for actions, buttons squared to 5px, 5px inputs and 10px cards. Flat: no shadows at all. Surfaces separate from the page by contrast alone.

Take it whole: `import 'rift-ds/tokens/presets/presets.css'` after the tokens, then set `data-brand="mono"` on `<html>`. Or take it as a starting point: any token your own CSS sets outranks the theme in light and dark, so keep its colours and change its face, say. See it at https://rift-ds.com/foundations/themes/mono.

## Colour

One action colour, kept for primary buttons, focus rings, the checked state of a control and the selected item of a set. Everything else is the neutral scale and five status roles. The logo wears the action colour (`logo`). Its mark is a gradient within that one colour (`logo-end`).

| Role | Light | Dark | Token |
| --- | --- | --- | --- |
| `primary` | `#212121` | `#f1f1f1` | `--color-action-primary-bg` |
| `primary-hover` | `#1a1a1a` | `#d6d6d6` | `--color-action-primary-bg-hover` |
| `primary-active` | `#161616` | `#bcbcbc` | `--color-action-primary-bg-active` |
| `on-primary` | `#eaeaea` | `#2b2b2b` | `--color-action-primary-text` |
| `canvas-light` | `#ffffff` | `#1b1b1b` | `--color-bg-page-primary` |
| `surface` | `#f5f5f5` | `rgba(34, 34, 34, 0.8)` | `--color-bg-container-primary` |
| `surface-soft` | `#eaeaea` | `#303030` | `--color-bg-container-secondary` |
| `ink` | `#1a1a1a` | `#f1f1f1` | `--color-text-primary` |
| `display` | `#1a1a1a` | `#f1f1f1` | `--color-text-display` |
| `heading` | `#1a1a1a` | `#f1f1f1` | `--color-text-heading` |
| `logo` | `#212121` | `#f1f1f1` | `--color-brand-mark` |
| `logo-end` | `#161616` | `#bcbcbc` | `--color-brand-mark-end` |
| `text-secondary` | `#303030` | `#bcbcbc` | `--color-text-secondary` |
| `text-tertiary` | `#6d6d6d` | `#a2a2a2` | `--color-text-tertiary` |
| `border` | `rgba(234, 234, 234, 0.5)` | `#2b2b2b` | `--color-bg-container-border` |
| `input` | `#ffffff` | `#1b1b1b` | `--color-input-bg-primary` |
| `error` | `#b61131` | `#f0607c` | `--color-status-error-icon` |
| `success` | `#0a7553` | `#12c98e` | `--color-status-positive-icon` |
| `warning` | `#a53e08` | `#f57a3a` | `--color-status-warning-icon` |
| `info` | `#527df2` | `#7396f5` | `--color-status-info-icon` |

Accents, for charts and the background field: amber `#ff8e4a`, cobalt `#4a7bff`, coral `#f2506f`, gold `#f4cf5e`, mint `#3eddb0`, violet `#9a6bff`.

## Typography

Montserrat headings over Inter text. Levels inside a tier share a weight and step by size. Every tier is set in the ink.

| Style | Face | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| `display-lg` | Montserrat | 96px | 400 | 1.05 | 0.02em |
| `display-md` | Montserrat | 64px | 400 | 1.1 | 0.015em |
| `sub-display` | Montserrat | 30px | 400 | 44px | 0.015em |
| `heading-1` | Montserrat | 30px | 600 | 44px | 0.015em |
| `heading-2` | Montserrat | 26px | 600 | 32px | 0.015em |
| `heading-3` | Montserrat | 22px | 600 | 28px | 0.015em |
| `title` | Inter | 16px | 600 | 24px | -0.01em |
| `body-md` | Inter | 16px | 400 | 24px | 0 |
| `body-emphasis` | Inter | 16px | 500 | 24px | -0.01em |
| `body-sm` | Inter | 14px | 400 | 20px | 0 |
| `caption` | Inter | 12px | 400 | 16px | 0 |
| `overline` | Inter | 14px | 600 | 20px | 0.08em |

## Shape

Buttons squared to 5px, 5px inputs and 10px cards. Radius belongs to the element type, never to one instance.

- `xs`: 1px (`--radius-050`)
- `sm`: 2px (`--radius-100`)
- `md`: 3px (`--radius-200`)
- `input`: 5px (`--radius-300`)
- `lg`: 6px (`--radius-400`)
- `card`: 10px (`--radius-600`)
- `xl`: 19px (`--radius-1200`)
- `pill`: 5px (`--radius-pill`)

## Space

- `xxs`: 2px (`--gap-050`)
- `xs`: 4px (`--gap-100`)
- `sm`: 8px (`--gap-200`)
- `md`: 12px (`--gap-300`)
- `lg`: 16px (`--gap-400`)
- `xl`: 20px (`--gap-500`)
- `xxl`: 40px (`--gap-1000`)

## Depth

Flat: no shadows at all. Surfaces separate from the page by contrast alone.

## Motion

- `fast`: 150ms
- `base`: 200ms
- `slow`: 300ms
