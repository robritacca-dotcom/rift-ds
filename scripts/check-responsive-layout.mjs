#!/usr/bin/env node
/**
 * check-responsive-layout.mjs
 *
 * Sweeps every static page of the served website across the width ladder
 * and reports the layout breaks a script can measure: content running off
 * the viewport, text cut off by a box that hides its overflow, text
 * spilling out of its box, and controls drawn on top of each other. The
 * served-site checks in `verify` (hydration, axe, gestures) render at one
 * desktop width, apart from the hydration smoke's phone pass, which fails
 * only a page that scrolls sideways on its few routes, so an element that
 * breaks at a phone or tablet width reached no check; this is the check
 * that loads those widths and measures each element.
 * It is the instrument of the responsive-sweep skill
 * (`.claude/skills/responsive-sweep`), which judges what it reports.
 *
 * The routes are `staticSiteRoutes()` from site-routes.mjs, so a new page
 * is swept the day it exists. The widths are derived from the two
 * breakpoint modules: every width-axis step from `src/tokens/breakpoints.ts`
 * and `website/src/config/breakpoints.ts`, at its last px and the px after,
 * plus a small phone, a common phone and a wide desktop. Each page loads
 * once at the narrowest width and is resized up the ladder, in light
 * theme with reduced motion: geometry does not change with the theme, and
 * reduced motion settles entry animations before anything is measured.
 *
 * A page at rest shows none of its panels, so a second pass opens them:
 * each row of `scripts/responsive-states.json` is a route, the steps a
 * visitor takes there (`click`, a selector; `button`, a button's exact name)
 * and the widths it applies to (`minWidth`, `maxWidth`; every width without
 * them). Each is loaded afresh at each width, since what opens is not the
 * same thing on a phone, and reported as `/route (name)`. `floats` marks a
 * state that is a popover over the page, whose covering it is its job. A
 * step that finds nothing to press is an `error`, never skipped in silence.
 *
 * What each kind means:
 *   offscreen  an element reaches past the viewport's edge with nothing
 *              between it and the page that scrolls or clips it.
 *   clipped    text crosses the edge of an ancestor that hides overflow,
 *              with no ellipsis, so part of it is simply gone.
 *   truncated  the same, ended by an ellipsis, a line clamp or a mask that
 *              fades the text out at the cut. Often deliberate, so it is
 *              reported for review, never as an error.
 *   spill      text runs out of its own box while nothing clips it, so it
 *              draws over whatever sits beside it.
 *   overlap    two controls, neither inside the other, cover the same area.
 *              A control in a fixed or sticky layer floats by design and is
 *              left out, as is an empty stretched link under a card's own
 *              controls when a press on them reaches them.
 *   covered    a line of text is partly under something else: one end of it
 *              reads and the other does not, as when a panel laps the page's
 *              end. Measured on what is in the window. On a page at rest a
 *              fixed or sticky layer floats by design and is left out.
 *   error      the page failed to load or threw during the sweep, so
 *              nothing on it was measured. Reported first.
 *
 * Deliberately NOT part of `verify` or CI yet: it is a judgement aid, and a
 * finding is a lead until the skill has looked at its screenshot. Findings
 * the owner has accepted live in ACCEPTED below, each with its reason, so
 * later runs stop reporting them. Exit 1 when any finding other than
 * `truncated` survives ACCEPTED.
 *
 * Usage:
 *   node scripts/check-responsive-layout.mjs [options]
 *     --origin <url>        sweep a running site instead of booting the build
 *     --routes <a,b,...>    sweep only these routes (prefix match: /templates)
 *     --paths <a,b,...>     with --origin, sweep exactly these paths instead
 *                           of the site's routes: another app, such as a
 *                           consumer app built with the package
 *     --widths <a,b,...>    override the width ladder
 *     --quick               a five-step ladder instead of every breakpoint
 *     --states-only         only the states, for re-checking a panel
 *     --no-states           only the pages at rest
 *     --concurrency <n>     pages swept in parallel (default 4)
 *     --shots <dir>         save a marked screenshot of each finding there
 *     --json <file>         write the grouped findings as JSON
 *     --storage <k=v,...>   seed localStorage before every page loads, to
 *                           sweep a stored choice other than the served
 *                           default (an app shell mode, for one: the
 *                           templates' `template-layout`, the chat home's
 *                           `chat-layout` and `chat-backdrop`);
 *                           a sweep of record runs once per seeded state,
 *                           and once without, since the defaults are what
 *                           a first visit sees
 */
/* global document, getComputedStyle, NodeFilter, window -- inspect() runs in the browser */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { repoRoot, startServer } from './served-site.mjs';
import { staticSiteRoutes } from './site-routes.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const list = (value) => value?.split(',').map((s) => s.trim()).filter(Boolean);

/** The --storage pairs, as entries to seed before each page's own scripts run. */
const storage = (list(option('storage')) ?? []).map((pair) => {
  const at = pair.indexOf('=');
  if (at < 1) throw new Error(`--storage expects key=value pairs, got "${pair}"`);
  return [pair.slice(0, at), pair.slice(at + 1)];
});

/** A browser context for the sweep, with any --storage seeded before each page loads. */
async function sweepContext(browser) {
  const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' });
  if (storage.length) {
    await context.addInitScript((entries) => {
      try {
        for (const [key, value] of entries) window.localStorage.setItem(key, value);
      } catch {
        /* a page with no storage sweeps its default */
      }
    }, storage);
  }
  return context;
}

/** Width-axis steps of one breakpoint module, read from its documented list. */
function breakpointWidths(rel) {
  const source = readFileSync(join(repoRoot, rel), 'utf8');
  const values = new Map(
    [...source.matchAll(/export const BREAKPOINT_([A-Z0-9_]+)_PX\s*=\s*(\d+)\s*;/g)].map((m) => [m[1], Number(m[2])]),
  );
  return [...source.matchAll(/px:\s*BREAKPOINT_([A-Z0-9_]+)_PX,\s*axis:\s*['"](\w+)['"]/g)]
    .filter((m) => m[2] === 'width')
    .map((m) => values.get(m[1]));
}

const SMALL_PHONE = 320;
const PHONE = 375;
const WIDE = 1920;
const QUICK_WIDTHS = [SMALL_PHONE, PHONE, 768, 1024, 1440];
const VIEWPORT_HEIGHT = 900;

function ladder() {
  if (option('widths')) return list(option('widths')).map(Number).sort((a, b) => a - b);
  if (flag('quick')) return QUICK_WIDTHS;
  const steps = [...breakpointWidths('src/tokens/breakpoints.ts'), ...breakpointWidths('website/src/config/breakpoints.ts')];
  return [...new Set([SMALL_PHONE, PHONE, WIDE, ...steps.flatMap((px) => [px, px + 1])])].sort((a, b) => a - b);
}

/**
 * Findings the owner has accepted. `kind` and `selector` match a finding
 * (selector as a substring of its label); `routes` optionally narrows it to
 * route prefixes. Every entry carries the reason it is not a defect.
 */
const ACCEPTED = [
  {
    kind: 'clipped',
    selector: 'div.ds-page-backdrop__scene > div.ds-world-map',
    routes: ['/blocks/analytics'],
    reason: 'The map fades out at its foot by design; a label that sits in the fade at the widest widths stays readable.',
  },
  {
    kind: 'truncated',
    selector: 'span.ds-thread-history__title',
    reason: 'A thread title ends in an ellipsis in a rail of fixed width; the full title is the row\'s accessible name.',
  },
  {
    kind: 'truncated',
    selector: 'span.ds-app-sidebar__btn-caption',
    reason: 'The collapsed rail\'s caption under each icon is cut by the rail\'s 72px width by design, on every route that draws the rail (src/components/AppSidebar/AppSidebar.css, "The caption"); the full label is the row\'s name.',
  },
  {
    kind: 'truncated',
    selector: 'h3.ds-heading.ds-heading--title-body',
    routes: ['/components/heading'],
    reason: 'The Heading page demonstrates `truncate`: the card title is meant to end in an ellipsis where it runs out of room (website/src/app/components/heading/page.tsx, "Tone and wrapping").',
  },
  {
    kind: 'truncated',
    selector: 'p.ds-text.ds-text--paragraph-sm',
    routes: ['/components/text'],
    reason: 'The Text page demonstrates `truncate` and `lines`: the address and the note are meant to end in an ellipsis (website/src/app/components/text/page.tsx, "Amounts and truncation").',
  },
  {
    kind: 'clipped',
    selector: 'section.collage > div.col',
    routes: ['/'],
    reason: 'The home collage is a fixed-height window onto escalator columns (page.module.css); cropping the cards is the design.',
  },
  {
    kind: 'clipped',
    selector: 'figure.demo > div.surface',
    routes: ['/components/progressive-blur'],
    reason: 'Each demo is a fixed-height window onto content scrolling under the bar (page.module.css); cropping that content is the demo.',
  },
  {
    kind: 'overlap',
    selector: 'div.ds-side-nav__row > a.ds-button',
    reason: 'A row with children is one shape: its link and its chevron toggle share one grid cell, the toggle painted above the link and taking the tap, and the link reserving the toggle\'s width so its text never runs under it (src/components/SideNav/SideNav.css, ROWS and TOGGLE).',
  },
  {
    kind: 'spill',
    selector: 'ds-contribution-graph__month-label',
    reason: 'A month label sits in its first week column and runs across the next ones by design, like every contribution calendar.',
  },
  // The 2026-12-21 sweep's layout findings, judged by eye and accepted by the owner.
  {
    kind: 'clipped',
    selector: 'span.ds-schedule-month__title',
    reason: 'A month chip narrower than 3rem cuts its title at its edge rather than spending the room on an ellipsis (src/components/ScheduleMonth/ScheduleMonth.css, `text-overflow: clip`).',
  },
  {
    kind: 'overlap',
    selector: 'button.ds-schedule-time-grid__event',
    routes: ['/blocks/calendar'],
    reason: 'A short event keeps a readable height and overhangs the slot below, so two back-to-back short events touch (src/components/ScheduleTimeGrid/ScheduleTimeGrid.css, the sizing comment).',
  },
  // The 2026-12-01 sweep's truncations, judged by eye and accepted by the owner.
  ...[
    ['ds-event-calendar__event-title', 'An event chip sits in a day cell of fixed width.'],
    ['ds-gantt__label', 'The label rail is a fixed column (--ds-gantt-label-width), sticky over the scrolling track; a long task name ends in an ellipsis there.'],
    ['ds-tool-call__summary', 'A tool call\'s header is one line; a long path or query ends in an ellipsis.'],
    ['ds-thread-tabs__label', 'A thread tab has a capped width, like a browser tab.'],
    ['ds-entity-switcher__', 'The page demonstrates a long name and description truncating in the trigger.', ['/components/entity-switcher']],
    ['ds-source-chip__title', 'A source chip is one line with a capped width.'],
    ['ds-source-trail__detail', 'A trail row\'s detail is one line beside its chip.'],
    ['ds-mega-menu__description', 'A menu description is clamped to keep rows even.'],
    ['ds-legend-tile__label-text', 'A legend tile is one line; the series name is the tile\'s name.'],
    ['ds-attachment-tile__name-head', 'The name truncates in its head and keeps its extension (middle truncation).'],
    ['ds-attachment-tile__excerpt', 'The excerpt is a clamped preview of the file.'],
    ['ds-notification-item__title', 'A notification\'s title is one line.'],
    ['ds-chat-widget__brand-name', 'The brand name gives way in a narrow chat header so the controls keep their place.'],
    ['ds-chat-header__title', 'A thread title ends in an ellipsis in the header row.'],
    ['ds-artifact-panel__', 'The page says so: the meta line gives way first, then the title truncates, and the controls keep their place.', ['/components/artifact-panel', '/components/artifact-card']],
    ['ds-artifact-card__title', 'A card title is one line.'],
    ['ds-code-block__filename', 'A long filename gives way to the header\'s Copy button on a phone.'],
    ['ds-codediff__filename', 'A long filename gives way in the diff header on a phone.'],
    ['ds-widget-row__', 'A widget row\'s title and description are one line each.'],
    ['ds-composer__context-text', 'The context line names the document in one line above the field.'],
    ['ds-chip__label', 'CLAUDE.md: a chip never wraps and ends in an ellipsis at a narrower container\'s edge.'],
    ['ds-bottom-nav__label', 'Five Android destinations at the small-phone width; the label gives way like the platform\'s own bar.', ['/components/bottom-nav']],
    ['ds-data-table__text--', 'The lab demonstrates the truncate and lines cell options.', ['/labs/tables']],
    ['ds-data-table__group-value', 'A group row\'s value is one line beside its count.'],
    ['ds-data-table__typed-name', 'A person cell\'s name sits beside the avatar in a column of set width.'],
    ['ds-rich-dropdown__detail', 'An option\'s detail line is one line.'],
    ['ds-resource-timeline__bar-label', 'A bar\'s label is cut by the bar\'s length, which is the time it spans.'],
    ['ds-bento-tile__body', 'The body fades out at its foot by design (a mask).'],
    ['ds-agent-status__label-text', 'The status line is one line in its column.'],
    ['ds-reasoning__summary', 'A long summary in a narrow column ends in an ellipsis (story LongLabelNarrow); a short one is never cut (story ShrinkWrapped).'],
    ['ds-thread-history__description', 'A thread\'s description ends in an ellipsis in a rail of fixed width, as its title does.'],
    ['div.paneList > span', 'The Bounded sidebar demo squeezes the pane to show minSplit; its labels truncating is the demo.', ['/components/split-pane']],
    ['div.colHead > small', 'A column\'s path and count; the counts are printed again in the Nodes legend.', ['/graph']],
    ['span.linkCaption > span.linkLabel', 'Lab chrome.', ['/labs/raceway-chat']],
    // The 2026-12-21 sweep's truncations, accepted by the owner.
    ['ds-schedule-month__title', 'A month bar or pill is one line in a day cell and ends in an ellipsis (ScheduleMonth.css).'],
    ['ds-schedule-time-grid__title', 'An event\'s title is one line in a column of set width and ends in an ellipsis (ScheduleTimeGrid.css).'],
    ['ds-schedule-timeline__title', 'A timeline event\'s title is cut by the event\'s length, which is the time it spans (ScheduleTimeline.css).'],
    ['ds-schedule-timeline__time', 'A timeline event\'s time is one line inside the event and gives way with its title (ScheduleTimeline.css).'],
    ['ds-schedule-toolbar__title', 'The lead takes the room and the title truncates from its end, folded or not (ScheduleToolbar.css).'],
    ['ds-tool-call__name', 'The name yields to the status when the row is short of room, ending in an ellipsis (ToolCall.css).'],
    ['ds-board__context', 'A card\'s context line is one line and ends in an ellipsis (Board.css).'],
    ['span.rankedName > span.rankedClient', 'A ranked row\'s client hint is one line beside the project name (components/demos/visuals.module.css, .rankedName).', ['/demo/studio']],
    ['span.activityText > span.rowHint', 'Lab bench: a home-page dashboard row\'s hint.', ['/labs/site-frame']],
  ].map(([selector, reason, routes]) => ({ kind: 'truncated', selector, reason, ...(routes && { routes }) })),
];

const accepted = (f) =>
  ACCEPTED.some(
    (a) =>
      a.kind === f.kind &&
      f.label.includes(a.selector) &&
      (!a.routes || a.routes.some((prefix) => f.route.startsWith(prefix))),
  );

/** Runs in the page: measures the current layout and returns its findings. */
function inspect(resting = false) {
  const vw = document.documentElement.clientWidth;
  const out = [];

  const label = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      // A CSS module class carries a per-file hash prefix (`T0sJXq_pageHeader`);
      // dropping it lets one break in a shared page shell group as one finding.
      const cls = [...n.classList]
        .filter((c) => !c.startsWith('animate'))
        .slice(0, 2)
        .map((c) => c.replace(/^_?[A-Za-z0-9-]{6}_(?=[a-z])/, ''));
      parts.unshift(n.tagName.toLowerCase() + (n.id ? `#${n.id}` : '') + (cls.length ? `.${cls.join('.')}` : ''));
    }
    return parts.join(' > ');
  };
  const path = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const parent = n.parentElement;
      const index = parent ? [...parent.children].filter((c) => c.tagName === n.tagName).indexOf(n) + 1 : 1;
      parts.unshift(`${n.tagName.toLowerCase()}:nth-of-type(${index})`);
    }
    return `html > ${parts.join(' > ')}`;
  };
  const record = (kind, el, detail) => out.push({ kind, label: label(el), path: path(el), detail });

  /* A TextSwap's leaving words (`.ds-text-swap__text--out`) are on their way
     out, laid over the words that replace them: they are not the layout. */
  const shown = (el) =>
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !el.closest('[inert], .ds-visually-hidden, .ds-text-swap__text--out');
  const isIcon = (el) => /Material Symbols/i.test(getComputedStyle(el).fontFamily);
  const tiny = (r) => r.width <= 2 || r.height <= 2;
  const isRoot = (el) => el === document.documentElement || el === document.body;
  /* Hidden whole by an ancestor that clips: a closed accordion's zero
     height, or a clip region the element sits entirely outside. Nothing of
     it is on screen, so nothing of it can be cut. */
  const clippedAway = (el) => {
    const r = el.getBoundingClientRect();
    for (let n = el.parentElement; n && !isRoot(n); n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (!['hidden', 'clip'].includes(cs.overflowX) && !['hidden', 'clip'].includes(cs.overflowY)) continue;
      const c = n.getBoundingClientRect();
      if (tiny(c) || r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom) return true;
    }
    return false;
  };

  /* offscreen: the outermost visible element past either viewport edge,
     with no scroller or clipper of its own between it and the page. */
  const past = (r) => r.right > vw + 1 || r.left < -1;
  const unclipped = (el) => {
    for (let n = el.parentElement; n && !isRoot(n); n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible') return false;
      if (cs.position === 'fixed') return false;
    }
    return true;
  };
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (tiny(r) || !past(r)) continue;
    if (getComputedStyle(el).position === 'fixed') continue;
    if (!shown(el) || !unclipped(el)) continue;
    const parent = el.parentElement;
    if (parent && !isRoot(parent) && past(parent.getBoundingClientRect())) continue;
    record('offscreen', el, `${Math.round(r.left)}..${Math.round(r.right)} of ${vw}`);
  }

  /* clipped, truncated, spill: judged per text node, against its own block
     box and then each ancestor up to the page. */
  const blockOf = (node) => {
    for (let n = node.parentElement; n; n = n.parentElement) {
      const d = getComputedStyle(n).display;
      if (d !== 'inline' && d !== 'contents') return n;
    }
    return document.body;
  };
  /* A mask-image on the text or any box up to the one that clips it is a
     deliberate fade at the cut (a title dissolving at its trailing edge, a
     tile's body fading at its foot), read like an ellipsis. */
  const fades = (from, to) => {
    for (let n = from; n; n = n.parentElement) {
      if (getComputedStyle(n).maskImage !== 'none') return true;
      if (n === to) break;
    }
    return false;
  };
  const seen = new Set();
  const cutBy = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const quote = (node) => `"${node.textContent.trim().slice(0, 40)}"`;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const host = node.parentElement;
    if (!host || seen.has(host) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION'].includes(host.tagName)) continue;
    if (!shown(host) || isIcon(host) || clippedAway(host)) continue;
    range.selectNodeContents(node);
    const t = range.getBoundingClientRect();
    if (tiny(t)) continue;
    const box = blockOf(node);
    // A glyph box is taller than a tight line box, so a vertical overrun
    // under this much of the font size is leading, not lost text.
    const slopY = Math.max(2, parseFloat(getComputedStyle(host).fontSize) * 0.35);
    for (let n = box; n && !isRoot(n); n = n.parentElement) {
      const cs = getComputedStyle(n);
      const r = n.getBoundingClientRect();
      if (tiny(r)) break;
      const padL = r.left + parseFloat(cs.borderLeftWidth);
      const padR = r.right - parseFloat(cs.borderRightWidth);
      const padT = r.top + parseFloat(cs.borderTopWidth);
      const padB = r.bottom - parseFloat(cs.borderBottomWidth);
      const overX = t.right > padR + 1 || t.left < padL - 1;
      const overY = t.bottom > padB + slopY || t.top < padT - slopY;
      const clipsX = ['hidden', 'clip'].includes(cs.overflowX);
      const clipsY = ['hidden', 'clip'].includes(cs.overflowY);
      const scrollsX = ['auto', 'scroll'].includes(cs.overflowX);
      const scrollsY = ['auto', 'scroll'].includes(cs.overflowY);
      if ((overX && scrollsX) || (overY && scrollsY)) break;
      if ((overX && clipsX) || (overY && clipsY)) {
        seen.add(host);
        if (n === box || n === host) {
          const hostCs = getComputedStyle(host);
          const ellipsis = cs.textOverflow === 'ellipsis' || hostCs.textOverflow === 'ellipsis';
          const clamp = cs.webkitLineClamp !== 'none' || hostCs.webkitLineClamp !== 'none';
          record(ellipsis || clamp || fades(host, n) ? 'truncated' : 'clipped', host, `${quote(node)} cut by its own box`);
        } else if (fades(host, n)) {
          // A box that fades its overflow out with a mask cuts on purpose,
          // like an ellipsis: one truncation about the box.
          record('truncated', n, `fades out ${quote(node)}`);
        } else {
          // Text cut by a container further out is one finding about the
          // container, however many texts it cuts.
          if (!cutBy.has(n)) cutBy.set(n, []);
          cutBy.get(n).push(quote(node));
        }
        break;
      }
      if (n === box && (overX || overY) && !clipsX && !clipsY) {
        seen.add(host);
        const by = overX ? `${Math.round(Math.max(t.right - padR, padL - t.left))}px wide` : `${Math.round(t.bottom - padB)}px low`;
        record('spill', host, `${quote(node)} runs ${by} out of its box`);
        break;
      }
      // A popover opens in the top layer, where no box around it cuts it.
      if (n.matches(':popover-open')) break;
    }
  }
  for (const [el, texts] of cutBy) {
    record('clipped', el, `cuts ${texts.length} text(s) inside it, e.g. ${texts.slice(0, 3).join(', ')}`);
  }

  /* overlap: controls, neither inside the other, covering the same area.
     Each is measured by the part of it left visible after every clipping
     ancestor, and anything under a fixed or sticky layer (the chat
     button, a drawer, a jump-to-latest button) is left out, since floating
     over the page is its job. */
  const floats = (cs) => cs.position === 'fixed' || cs.position === 'sticky';
  const visibleRect = (el) => {
    let { left, top, right, bottom } = el.getBoundingClientRect();
    for (let n = el.parentElement; n && !isRoot(n); n = n.parentElement) {
      const cs = getComputedStyle(n);
      // A sticky layer (a jump-to-latest button) floats over what scrolls
      // under it, which is its job, as a fixed one does.
      if (floats(cs)) return null;
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const r = n.getBoundingClientRect();
      left = Math.max(left, r.left);
      top = Math.max(top, r.top);
      right = Math.min(right, r.right);
      bottom = Math.min(bottom, r.bottom);
    }
    return right - left > 2 && bottom - top > 2 ? { left, top, right, bottom } : null;
  };
  const controls = [
    ...document.body.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"]',
    ),
  ]
    // An inline link that wraps has a bounding box spanning both lines, so
    // links in running prose are left out rather than reported as stacked.
    // A control that takes no pointer (a globe marker on the far side) can
    // be reached only by keyboard, so it cannot be pressed in error under
    // another, and is left out too.
    .filter((el) => {
      const cs = getComputedStyle(el);
      return shown(el) && !el.disabled && !floats(cs) && cs.display !== 'inline' && cs.pointerEvents !== 'none';
    })
    .map((el) => ({ el, r: visibleRect(el) }))
    .filter(({ r }) => r);
  const area = (r) => (r.right - r.left) * (r.bottom - r.top);
  /* A stretched link: an empty link (named by aria-label) laid over a whole
     card as its hit area, with the card's own controls stacked above it.
     When the other control is what a press at its centre reaches, the two
     are layered on purpose, not drawn over each other. */
  const stretchedUnder = (link, other) => {
    if (link.el.tagName !== 'A' || link.el.textContent.trim()) return false;
    // elementFromPoint sees only the viewport, so the page scrolls the
    // point into view for the probe and back again.
    const { scrollX, scrollY } = window;
    const r = other.el.getBoundingClientRect();
    window.scrollTo(scrollX, scrollY + (r.top + r.bottom) / 2 - window.innerHeight / 2);
    const now = other.el.getBoundingClientRect();
    // The whole stack at the point, not just its top: a fixed layer that
    // floats over both (a bench's panel, the chat button) would otherwise
    // hide which of the two is painted above the other.
    const stack = document.elementsFromPoint((now.left + now.right) / 2, (now.top + now.bottom) / 2);
    window.scrollTo(scrollX, scrollY);
    const otherAt = stack.findIndex((n) => other.el.contains(n));
    const linkAt = stack.indexOf(link.el);
    return otherAt !== -1 && (linkAt === -1 || otherAt < linkAt);
  };
  for (let i = 0; i < controls.length; i++) {
    for (let j = i + 1; j < controls.length; j++) {
      const a = controls[i];
      const b = controls[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w <= 0 || h <= 0) continue;
      const share = (w * h) / Math.min(area(a.r), area(b.r));
      if (share < 0.3) continue;
      if (stretchedUnder(a, b) || stretchedUnder(b, a)) continue;
      record('overlap', a.el, `covers ${label(b.el)} (${Math.round(share * 100)}%)`);
    }
  }

  /* covered: a line with one end readable and the other under something
     that is neither it nor what holds it. Whole lines under a bar or a dialog
     are simply behind it; a line cut through is a layer lapping the page. */
  const vh = window.innerHeight;
  /* A line a scroller or a clip already cuts is not covered there: what
     stands past the cut is beside it. */
  const cutBefore = (host, xs, y) => {
    for (let n = host; n && !isRoot(n); n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.position === 'fixed') return false;
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = n.getBoundingClientRect();
      if (xs[0] < c.left || xs[2] > c.right || y < c.top || y > c.bottom) return true;
    }
    return false;
  };
  /* A sticky cell or header over the rows its own scroller moves under it. */
  const sticksOver = (cover, host) => {
    for (let n = cover; n && !isRoot(n) && !n.contains(host); n = n.parentElement) if (getComputedStyle(n).position === 'sticky') return true;
    return false;
  };
  const lines = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const coveredBy = new Map();
  for (let node = lines.nextNode(); node; node = lines.nextNode()) {
    const host = node.parentElement;
    if (!node.textContent.trim() || !host || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION'].includes(host.tagName)) continue;
    if (!shown(host) || isIcon(host) || getComputedStyle(host).pointerEvents === 'none' || clippedAway(host)) continue;
    range.selectNodeContents(node);
    for (const t of range.getClientRects()) {
      if (t.width < 24 || t.height < 6) continue;
      const y = (t.top + t.bottom) / 2;
      const xs = [t.left + 2, (t.left + t.right) / 2, t.right - 2];
      if (y < 0 || y >= vh || xs[0] < 0 || xs[2] >= vw || cutBefore(host, xs, y)) continue;
      const over = xs.map((x) => document.elementFromPoint(x, y)).map((el) => (!el || el === host || host.contains(el) || el.contains(host) ? null : el));
      if (!over.some(Boolean) || over.every(Boolean)) continue;
      const cover = over.find(Boolean);
      if (sticksOver(cover, host) || cover.tagName === 'NEXTJS-PORTAL') continue;
      /* The layer the cover belongs to: its nearest positioned ancestor. */
      let layer = cover;
      while (layer.parentElement && !isRoot(layer.parentElement) && getComputedStyle(layer).position === 'static') layer = layer.parentElement;
      if (layer.contains(host)) continue;
      if (!coveredBy.has(layer)) coveredBy.set(layer, []);
      coveredBy.get(layer).push(quote(node));
      break;
    }
  }
  /* On a page at rest, what is fixed to the window (a launcher, a floating bar) stands over whatever scrolls by, and a line passing under its edge is not lost. Something a press opened is held to more. */
  const fixedToWindow = (el) => {
    for (let n = el; n && !isRoot(n); n = n.parentElement) if (floats(getComputedStyle(n))) return true;
    return false;
  };
  for (const [el, texts] of coveredBy) if (!resting || !fixedToWindow(el)) record('covered', el, `cuts through ${texts.length} line(s) under it, e.g. ${texts.slice(0, 3).join(', ')}`);

  return out;
}

const SETTLE_MS = 250;
const STEP_MS = 8_000;
const STATES = JSON.parse(readFileSync(join(repoRoot, 'scripts/responsive-states.json'), 'utf8')).states;

async function sweepRoute(context, origin, route, widths) {
  const page = await context.newPage();
  const found = [];
  try {
    await page.setViewportSize({ width: widths[0], height: VIEWPORT_HEIGHT });
    await page.goto(origin + route, { waitUntil: 'load', timeout: 45_000 });
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.setAttribute('data-theme-setting', 'light');
      return document.fonts.ready;
    });
    await page.waitForTimeout(SETTLE_MS * 2);
    for (const width of widths) {
      await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
      await page.waitForTimeout(SETTLE_MS);
      let seen = await page.evaluate(inspect, true);
      /* A layout a ResizeObserver sets (a toolbar's fold, a chart's width)
         can land after the settle on a heavy page, so a first measure can
         see the last width's layout. A layout finding is kept only when a
         second measure, after a longer wait, still finds it. At the width
         the page loads at, that holds for a truncation too: a page that
         fetches before it draws can be measured while a table is still the
         server's wide one, with a header its phone card layout never draws. */
      const loading = width === widths[0];
      if (seen.some((f) => loading || f.kind !== 'truncated')) {
        await page.waitForTimeout(SETTLE_MS * 4);
        const again = new Set((await page.evaluate(inspect, true)).map((f) => `${f.kind}|${f.label}|${f.path}`));
        seen = seen.filter((f) => (f.kind === 'truncated' && !loading) || again.has(`${f.kind}|${f.label}|${f.path}`));
      }
      for (const f of seen) found.push({ ...f, route, width });
    }
  } catch (err) {
    found.push({ kind: 'error', label: 'page', path: '', detail: err.message.split('\n')[0], route, width: 0 });
  } finally {
    await page.close();
  }
  return found;
}

/* Opens what a state opens, as a visitor would. */
async function takeSteps(page, steps) {
  for (const step of steps) {
    const target = step.button ? page.getByRole('button', { name: step.button, exact: true }) : page.locator(step.click);
    /* A bar's fold can hold the same button more than once: the one drawn. */
    await target.filter({ visible: true }).first().click({ timeout: STEP_MS });
    await page.waitForTimeout(SETTLE_MS * 2);
  }
}

async function loadLight(page, origin, route) {
  await page.goto(origin + route, { waitUntil: 'load', timeout: 45_000 });
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-theme-setting', 'light');
    return document.fonts.ready;
  });
  await page.waitForTimeout(SETTLE_MS * 4);
}

const stateRoute = (state) => `${state.route} (${state.name})`;

async function sweepState(context, origin, state, width) {
  const page = await context.newPage();
  const route = stateRoute(state);
  try {
    await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
    await loadLight(page, origin, state.route);
    await takeSteps(page, state.steps);
    await page.waitForTimeout(SETTLE_MS * 2);
    const first = await page.evaluate(inspect);
    if (!first.length) return [];
    await page.waitForTimeout(SETTLE_MS * 2);
    const again = new Set((await page.evaluate(inspect)).map((f) => `${f.kind}|${f.label}|${f.path}`));
    return first.filter((f) => again.has(`${f.kind}|${f.label}|${f.path}`) && !(state.floats && f.kind === 'covered')).map((f) => ({ ...f, route, width }));
  } catch (err) {
    return [{ kind: 'error', label: `state: ${state.name}`, path: '', detail: err.message.split('\n')[0], route, width }];
  } finally {
    await page.close();
  }
}

/**
 * Groups raw findings by kind and label, so one defect in shared chrome
 * reads as one line with the routes and widths it shows at, not hundreds.
 */
function group(findings) {
  const groups = new Map();
  for (const f of findings) {
    const key = `${f.kind}|${f.label}`;
    if (!groups.has(key)) groups.set(key, { kind: f.kind, label: f.label, detail: f.detail, routes: new Map(), first: f });
    const g = groups.get(key);
    if (!g.routes.has(f.route)) g.routes.set(f.route, new Set());
    g.routes.get(f.route).add(f.width);
    if (f.width < g.first.width) g.first = f;
  }
  const order = ['error', 'offscreen', 'clipped', 'covered', 'spill', 'overlap', 'truncated'];
  return [...groups.values()]
    .map((g) => ({
      kind: g.kind,
      label: g.label,
      detail: g.detail,
      routes: [...g.routes].map(([route, ws]) => ({ route, widths: [...ws].sort((a, b) => a - b) })),
      example: { route: g.first.route, width: g.first.width, path: g.first.path },
    }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.routes.length - a.routes.length);
}

async function shoot(browser, origin, groups, dir) {
  mkdirSync(dir, { recursive: true });
  const context = await sweepContext(browser);
  const page = await context.newPage();
  let n = 0;
  for (const g of groups) {
    if (!g.example.path) continue;
    n += 1;
    const file = join(dir, `${String(n).padStart(3, '0')}-${g.kind}.png`);
    try {
      await page.setViewportSize({ width: g.example.width, height: VIEWPORT_HEIGHT });
      const state = STATES.find((row) => stateRoute(row) === g.example.route);
      await loadLight(page, origin, state?.route ?? g.example.route);
      if (state) await takeSteps(page, state.steps);
      const handle = await page.$(g.example.path);
      if (!handle) continue;
      await handle.evaluate((el) => {
        /* Not scrollIntoView: it also scrolls every ancestor that hides its
           overflow, which a person cannot scroll, so the picture would show
           a layout nobody sees (a clipped trail slid along, a cropped window
           moved). Only what really scrolls is scrolled: each scroller
           between the element and the page, then the page. */
        for (let n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          const cs = getComputedStyle(n);
          const r = el.getBoundingClientRect();
          const c = n.getBoundingClientRect();
          if (['auto', 'scroll'].includes(cs.overflowY)) n.scrollTop += (r.top + r.bottom) / 2 - (c.top + c.bottom) / 2;
          if (['auto', 'scroll'].includes(cs.overflowX)) {
            if (r.right > c.right) n.scrollLeft += r.right - c.right;
            else if (r.left < c.left) n.scrollLeft += r.left - c.left;
          }
        }
        const r = el.getBoundingClientRect();
        window.scrollBy(0, (r.top + r.bottom) / 2 - window.innerHeight / 2);
        el.style.outline = '2px solid red';
        el.style.outlineOffset = '1px';
      });
      await page.waitForTimeout(SETTLE_MS);
      await page.screenshot({ path: file });
      g.screenshot = file;
    } catch {
      /* the finding stands without its picture */
    }
  }
  await context.close();
}

async function main() {
  const widths = ladder();
  const only = list(option('routes'));
  const paths = list(option('paths'));
  if (paths && !option('origin')) throw new Error('--paths sweeps another app, so it needs --origin');
  const wanted = (r) => !only || only.some((p) => r === p || r.startsWith(`${p}/`));
  const routes = flag('states-only') ? [] : (paths ?? staticSiteRoutes().filter(wanted));
  const states = paths || flag('no-states') ? [] : STATES.filter((state) => wanted(state.route)).flatMap((state) => widths.filter((w) => w >= (state.minWidth ?? 0) && w <= (state.maxWidth ?? Infinity)).map((width) => ({ state, width })));
  const concurrency = Number(option('concurrency') ?? 4);
  const server = option('origin') ? { origin: option('origin').replace(/\/$/, ''), stop: () => {} } : await startServer();
  const browser = await chromium.launch();
  const started = Date.now();
  console.log(`Sweeping ${routes.length} route(s) at ${widths.length} width(s): ${widths.join(', ')}`);
  if (states.length) console.log(`  and ${new Set(states.map(({ state }) => stateRoute(state))).size} open state(s), ${states.length} loads`);
  if (storage.length) console.log(`  with stored: ${storage.map(([k, v]) => `${k}=${v}`).join(', ')}`);
  try {
    const context = await sweepContext(browser);
    const queue = [...routes];
    const findings = [];
    let done = 0;
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        for (let route = queue.shift(); route; route = queue.shift()) {
          findings.push(...(await sweepRoute(context, server.origin, route, widths)));
          done += 1;
          if (done % 20 === 0) console.log(`  ${done}/${routes.length}`);
        }
        for (let next = states.shift(); next; next = states.shift()) findings.push(...(await sweepState(context, server.origin, next.state, next.width)));
      }),
    );
    await context.close();

    const kept = findings.filter((f) => !accepted(f));
    const groups = group(kept);
    if (option('shots')) await shoot(browser, server.origin, groups, option('shots'));
    if (option('json')) writeFileSync(option('json'), JSON.stringify({ widths, routes: routes.length, groups }, null, 2));

    for (const g of groups) {
      const where = g.routes.length === 1 ? g.routes[0].route : `${g.routes.length} routes, e.g. ${g.routes[0].route}`;
      const ws = [...new Set(g.routes.flatMap((r) => r.widths))].sort((a, b) => a - b);
      console.log(`\n[${g.kind}] ${g.label}\n  ${g.detail}\n  ${where} at ${ws.join(', ')}${g.screenshot ? `\n  ${g.screenshot}` : ''}`);
    }
    const errors = groups.filter((g) => g.kind !== 'truncated');
    const accepts = findings.length - kept.length;
    console.log(
      `\n${errors.length} layout finding(s), ${groups.length - errors.length} truncation(s) to review${accepts ? `, ${accepts} accepted occurrence(s) skipped` : ''}, in ${Math.round((Date.now() - started) / 1000)}s.`,
    );
    process.exitCode = errors.length ? 1 : 0;
  } finally {
    await browser.close();
    server.stop();
  }
}

await main();
