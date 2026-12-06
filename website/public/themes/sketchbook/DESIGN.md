---
version: alpha
name: "Sketchbook"
description: "The Sketchbook theme of rift-ds: its colours, type, shape, space and depth, as the theme resolves them."

colors:
  primary: "#1d6527"
  primary-hover: "#164e1e"
  primary-active: "#103816"
  on-primary: "#cdddd0"
  primary-dark: "#3dc750"
  canvas-light: "#fdf6e6"
  canvas-dark: "#24201d"
  surface: "#fffdf6"
  surface-dark: "rgba(46, 42, 38, 0.8)"
  surface-soft: "#fdf6e6"
  ink: "#24201d"
  ink-dark: "#fdf6e6"
  display: "#24201d"
  display-dark: "#fdf6e6"
  heading: "#24201d"
  heading-dark: "#fdf6e6"
  logo: "#24201d"
  logo-dark: "#fdf6e6"
  logo-end: "#24201d"
  logo-end-dark: "#fdf6e6"
  text-secondary: "#5c5148"
  text-tertiary: "#74685d"
  border: "#24201d"
  input: "#fffdf6"
  error: "#c93a5c"
  success: "#164e1e"
  warning: "#c65e33"
  info: "#345ac4"
  accent-amber: "#c9721c"
  accent-cobalt: "#4483da"
  accent-coral: "#d9483b"
  accent-gold: "#a88a0e"
  accent-mint: "#2e8c5a"
  accent-violet: "#9670db"
  chart-1: "#1d6527"
  chart-2: "#2e8c5a"
  chart-3: "#a88a0e"
  chart-4: "#d9483b"
  chart-5: "#9670db"
  chart-6: "#c9721c"

typography:
  display-lg:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 106px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0.02em
  display-md:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 70px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0.015em
  sub-display:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 33px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: 0.015em
  heading-1:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 33px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: 0.015em
  heading-2:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 29px
    fontWeight: 400
    lineHeight: 35px
    letterSpacing: 0.015em
  heading-3:
    fontFamily: "'Caveat Brush', cursive"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 31px
    letterSpacing: 0.015em
  title:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.01em
  body-md:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0
  body-emphasis:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: -0.01em
  body-sm:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0
  caption:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0
  overline:
    fontFamily: "'Patrick Hand', cursive"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.08em

rounded:
  xs: 3px
  sm: 6px
  md: 11px
  input: 17px
  lg: 22px
  card: 34px
  xl: 67px
  pill: 999px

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
    height: 42px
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

# Sketchbook theme

Sketchbook: Caveat Brush headings over Patrick Hand text, #1d6527 for actions, pill buttons, 17px inputs and 34px cards. Soft shadows, kept for what floats: menus, popovers and dialogs.

Take it whole: `import 'rift-ds/tokens/presets/presets.css'` after the tokens, then set `data-brand="sketchbook"` on `<html>`. Or take it as a starting point: any token your own CSS sets outranks the theme in light and dark, so keep its colours and change its face, say. See it at https://rift-ds.com/foundations/themes/sketchbook.

## Colour

One action colour, kept for primary buttons, focus rings, the checked state of a control and the selected item of a set. Everything else is the neutral scale and five status roles. The logo has a colour of its own (`logo`), apart from the action colour. Its mark is a gradient within that one colour (`logo-end`).

| Role | Light | Dark | Token |
| --- | --- | --- | --- |
| `primary` | `#1d6527` | `#3dc750` | `--color-action-primary-bg` |
| `primary-hover` | `#164e1e` | `#59cf69` | `--color-action-primary-bg-hover` |
| `primary-active` | `#103816` | `#6dd57b` | `--color-action-primary-bg-active` |
| `on-primary` | `#cdddd0` | `#0f3214` | `--color-action-primary-text` |
| `canvas-light` | `#fdf6e6` | `#24201d` | `--color-bg-page-primary` |
| `surface` | `#fffdf6` | `rgba(46, 42, 38, 0.8)` | `--color-bg-container-primary` |
| `surface-soft` | `#fdf6e6` | `#5c5148` | `--color-bg-container-secondary` |
| `ink` | `#24201d` | `#fdf6e6` | `--color-text-primary` |
| `display` | `#24201d` | `#fdf6e6` | `--color-text-display` |
| `heading` | `#24201d` | `#fdf6e6` | `--color-text-heading` |
| `logo` | `#24201d` | `#fdf6e6` | `--color-brand-mark` |
| `logo-end` | `#24201d` | `#fdf6e6` | `--color-brand-mark-end` |
| `text-secondary` | `#5c5148` | `#d8ccb4` | `--color-text-secondary` |
| `text-tertiary` | `#74685d` | `#b5a893` | `--color-text-tertiary` |
| `border` | `#24201d` | `#eadfc7` | `--color-bg-container-border` |
| `input` | `#fffdf6` | `#24201d` | `--color-input-bg-primary` |
| `error` | `#c93a5c` | `#f16385` | `--color-status-error-icon` |
| `success` | `#164e1e` | `#3dc750` | `--color-status-positive-icon` |
| `warning` | `#c65e33` | `#ef8247` | `--color-status-warning-icon` |
| `info` | `#345ac4` | `#5475d4` | `--color-status-info-icon` |

Accents, for charts and the background field: amber `#c9721c`, cobalt `#4483da`, coral `#d9483b`, gold `#a88a0e`, mint `#2e8c5a`, violet `#9670db`.

## Typography

Caveat Brush headings over Patrick Hand text. Levels inside a tier share a weight and step by size. Every tier is set in the ink.

| Style | Face | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| `display-lg` | Caveat Brush | 106px | 400 | 1.05 | 0.02em |
| `display-md` | Caveat Brush | 70px | 400 | 1.1 | 0.015em |
| `sub-display` | Caveat Brush | 33px | 400 | 48px | 0.015em |
| `heading-1` | Caveat Brush | 33px | 400 | 48px | 0.015em |
| `heading-2` | Caveat Brush | 29px | 400 | 35px | 0.015em |
| `heading-3` | Caveat Brush | 24px | 400 | 31px | 0.015em |
| `title` | Patrick Hand | 18px | 400 | 26px | -0.01em |
| `body-md` | Patrick Hand | 18px | 400 | 26px | 0 |
| `body-emphasis` | Patrick Hand | 18px | 500 | 26px | -0.01em |
| `body-sm` | Patrick Hand | 15px | 400 | 22px | 0 |
| `caption` | Patrick Hand | 13px | 400 | 18px | 0 |
| `overline` | Patrick Hand | 15px | 600 | 22px | 0.08em |

## Shape

Pill buttons, 17px inputs and 34px cards. Radius belongs to the element type, never to one instance.

- `xs`: 3px (`--radius-050`)
- `sm`: 6px (`--radius-100`)
- `md`: 11px (`--radius-200`)
- `input`: 17px (`--radius-300`)
- `lg`: 22px (`--radius-400`)
- `card`: 34px (`--radius-600`)
- `xl`: 67px (`--radius-1200`)
- `pill`: 999px (`--radius-pill`)

## Space

- `xxs`: 2px (`--gap-050`)
- `xs`: 4px (`--gap-100`)
- `sm`: 8px (`--gap-200`)
- `md`: 12px (`--gap-300`)
- `lg`: 16px (`--gap-400`)
- `xl`: 20px (`--gap-500`)
- `xxl`: 40px (`--gap-1000`)

## Depth

Soft shadows, kept for what floats: menus, popovers and dialogs.

## Motion

- `fast`: 150ms
- `base`: 200ms
- `slow`: 300ms
