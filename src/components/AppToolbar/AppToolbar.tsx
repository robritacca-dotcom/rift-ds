'use client';

import React from 'react';
import { AiButton } from '../AiButton/AiButton';
import type { AgentStatusState } from '../AgentStatus/AgentStatusPatterns';
import { Button } from '../Button/Button';
import { CommandPaletteTrigger } from '../CommandPaletteTrigger/CommandPaletteTrigger';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import { IconButton } from '../IconButton/IconButton';
import { Popover } from '../Popover/Popover';
import { Skeleton } from '../Skeleton/Skeleton';
import type { Shortcut } from '../../behaviors/shortcut-keys';
import type { LinkComponent } from '../../behaviors/LinkProvider';
import { useAppShellSize } from '../../behaviors/AppShellSize';
import { useAppControl } from '../../behaviors/AppControls';
import { headingSlug } from '../../behaviors/headingSlug';
import '../../behaviors/direction.css';
import '../../behaviors/visually-hidden.css';
import './AppToolbar.css';

/** One of the bar's icon controls, drawn as a borderless IconButton. */
export interface AppToolbarAction {
  /** Stable id for the action. */
  id: string;
  /** Material Symbol name (string) or custom element. */
  icon: string | React.ReactNode;
  /** What the action does: the button's accessible name, its tooltip, and its row in the More menu. */
  label: string;
  /** Runs the action. Not called when the action has a `menu` or a `panel`, which its press opens instead. */
  onSelect?: () => void;
  /**
   * Makes the control a link to this address instead, such as the settings
   * page. A link never folds into the More menu, since a menu row is not a
   * link.
   */
  href?: string;
  /**
   * A panel the button opens below it, such as a NotificationCenter. The
   * panel draws its own surface; the bar gives it the floating edge. An
   * action with a panel never folds into the More menu, since a menu row
   * cannot open one.
   */
  panel?: React.ReactNode;
  /**
   * Choices the button opens in a DropdownMenu below it, for a setting picked
   * from the bar (the theme, the colour mode, a layout). Folded into the More
   * menu, they are its row's sub-menu. The bar does not register the choices
   * for an app's assistant: whatever owns the setting does, with
   * `useAppControl`. Ignored when the action has a `panel` or an `href`.
   */
  menu?: DropdownMenuEntry[];
  /** Holds the action unavailable, in its seat or as its row in the More menu. */
  disabled?: boolean;
  /** A count or dot on the button, such as unread notifications. */
  badge?: number | string | true;
}

/** The bar's one primary action: a primary Button with a leading icon, last in the row. */
export interface AppToolbarPrimaryAction {
  /** What the action does: the button's label, and its name when the bar folds it to its icon. */
  label: string;
  /** Material Symbol name (string) or custom element, leading the label. */
  icon: string | React.ReactNode;
  /** Runs the action. */
  onSelect?: () => void;
}

/**
 * The bar's one secondary action: a secondary Button with a leading icon,
 * before the AI button, for a control the page offers beside its assistant
 * (connecting an outside agent, say). With `panel` it opens that panel below
 * it, as an icon control's does.
 */
export interface AppToolbarSecondaryAction {
  /** What the action does: the button's label, and its name when the bar folds it to its icon. */
  label: string;
  /** Material Symbol name (string) or custom element, leading the label. */
  icon: string | React.ReactNode;
  /** Runs the action. */
  onSelect?: () => void;
  /** Content the button opens in a Popover below it, padded by the popover as any popover's content is (unlike an icon control's panel, which is a card that draws its own surface). */
  panel?: React.ReactNode;
  /** The panel's accessible name, when the button's label is too short to name it. Defaults to `label`. */
  panelLabel?: string;
  /**
   * An agent connected from outside, over MCP for instance, that this action
   * stands for. Set, the action draws as an AiButton wearing the agent's
   * `logo` in place of `icon`, with its `state` on the button's ring in the
   * agent's `ringColor` (AiButton's own props), in both the wide and the
   * folded form, so the bar shows the outside agent at work beside its own
   * assistant without reading as it.
   */
  agent?: AppToolbarAgent;
}

/** An outside agent shown on the toolbar's secondary action, drawn by AiButton. */
export interface AppToolbarAgent {
  /** The agent's mark: its host's logo, or a StatusDot in the state's colour for an agent with none. */
  logo: React.ReactNode;
  /** What the agent is doing, on the button's ring. */
  state?: AgentStatusState;
  /** The colour its ring wears, as any CSS colour (AiButton's `ringColor`). */
  ringColor?: string;
}

/** Props owned by AppToolbar itself — everything else falls through to the bar. */
type AppToolbarOwnProps = {
  /**
   * What leads the bar, before the search: the page's Breadcrumb, usually,
   * when the bar runs above the page and the page header leaves its trail
   * to it. It never folds; it gives up room as the bar narrows, after the
   * spacer. Drawn as given while `loading` too, since it is the page's, not
   * the bar's: pass a placeholder of your own if it waits on data.
   */
  leading?: React.ReactNode;
  /**
   * What `leading` does when the bar is too narrow to show it whole beside
   * its controls (and always on a phone, 600px and under). `clip` keeps it in
   * the bar, clipped from its start so the page it ends on stays in view;
   * `page` hands it to the page, whose PageHeader shows the same trail
   * (`breadcrumbFromBar`), and takes it back when there is room again.
   * @default 'clip'
   */
  leadingOverflow?: 'clip' | 'page';
  /**
   * Where the search sits. `start` (the default) leads the bar, after any
   * `leading` content. `center` holds it at the middle of the bar whatever
   * stands either side, a fixed 320px field, while the bar is wide enough
   * (960px) to keep it clear of both; narrower, it falls back to the start.
   * `end` seats it just before the icon controls, where the folded search's
   * icon sits, as a site's header carries its search beside its controls.
   * @default 'start'
   */
  searchPlacement?: 'start' | 'center' | 'end';
  /**
   * Opens the app's search, usually a CommandPalette. When given, the bar
   * starts with a search field, never narrower than a usable field, folded
   * to its icon when the bar is narrow. The field is a CommandPaletteTrigger
   * the bar draws itself: pass this handler rather than seating a trigger
   * of your own beside the bar, which the bar cannot fold.
   */
  onSearch?: React.MouseEventHandler<HTMLButtonElement>;
  /** The search field's prompt and accessible name. Default "Search or ask anything". */
  searchLabel?: string;
  /**
   * The shortcut the search field shows, in the shortcut grammar. The
   * palette owns the key itself; this only draws it.
   * @default 'mod+k'
   */
  searchKeys?: Shortcut;
  /**
   * Frosts the search field, in both its forms, for a bar that rides over a
   * busy ground (a map or a shader under the top of the page), so its prompt
   * reads over it. The other controls are ghost buttons and draw no fill.
   */
  searchGlass?: boolean;
  /**
   * The icon controls at the end, borderless: notifications, a calendar,
   * help, settings. On a narrow bar, or one too narrow for how many there
   * are, every one after the first moves into a More menu, except those that open a panel or are links, and except
   * when only one could move, which stays in the bar.
   */
  actions?: AppToolbarAction[];
  /**
   * Opens the app's AI chat. When given, an AiButton follows the icon
   * controls, folded to its icon when the bar is narrow.
   */
  onChat?: React.MouseEventHandler<HTMLButtonElement>;
  /** The AI chat button's label. Default "Ask AI". */
  chatLabel?: string;
  /** The AI chat button's icon: a Material Symbol name or a node, such as the product's own mark. Default `auto_awesome`. */
  chatIcon?: string | React.ReactNode;
  /**
   * What the agent behind the AI button is doing, in AgentStatus's
   * vocabulary, so the button can show it working.
   * @default 'idle'
   */
  chatState?: AgentStatusState;
  /** Whether the chat the AI button opens is open now, announced as the button's expanded state. */
  chatExpanded?: boolean;
  /**
   * The page's primary action, last in the row: a primary Button with a
   * leading icon, the AI button's size, folded to its icon when the bar is
   * narrow.
   */
  primaryAction?: AppToolbarPrimaryAction;
  /**
   * A secondary action before the AI button: a secondary Button with a
   * leading icon, the AI button's size, folded to its icon when the bar is
   * narrow, opening its `panel` when it has one.
   */
  secondaryAction?: AppToolbarSecondaryAction;
  /**
   * The size of every control in the bar, on the row-control scale:
   * `default` is 40px, `compact` 32px. The search, the icon controls, the
   * AI button and the primary action always share one height. Inside an
   * AppLayout the bar takes the layout's `size` when it is given none, so
   * the bar and the rail stay at one density.
   * @default 'default'
   */
  size?: 'default' | 'compact';
  /**
   * The component the actions' links render with, such as Next.js's `Link`,
   * so they navigate through the app's router. Wins over a LinkProvider's;
   * a plain `<a>` when neither is set.
   */
  linkComponent?: LinkComponent;
  /** The bar's accessible name. Default "App toolbar". */
  toolbarLabel?: string;
  /** The More menu button's name, shown when the bar is narrow. Default "More". */
  moreLabel?: string;
  /** Additional CSS classes on the bar */
  className?: string;
  /**
   * Draws the bar as placeholders while the app loads: each control the bar
   * was given becomes a shape of its size, folding with the bar's width as
   * the control would, so nothing moves when the controls arrive.
   */
  loading?: boolean;
  /** Accessible name announced while `loading`. Default "Loading". */
  loadingLabel?: string;
};

export interface AppToolbarProps
  extends AppToolbarOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof AppToolbarOwnProps> {}

/* The search field's full width, as the stylesheet sets it (held at the middle when centred; the stylesheet also holds the 960px bar a centred field needs with no trail). */
const SEARCH_CENTER_WIDTH = 320;
/* Beside a trail the field asks for more: a bar wider than a narrow app column, since a trail, a field and the controls in under that read as crowded however they measure. */
const SEARCH_TRAIL_BAR = 1080;
/* The clear room kept between the trail and the field, drawn as the trail's end margin while the field shows (--gap-1000): closer than this, the two read as one crowded run, so the search folds instead. */
const SEARCH_CLEARANCE = 40;
/* The trail's own end margin beside a folded search (--gap-200). */
const LEADING_MARGIN = 8;

/**
 * Whether the search keeps its field beside the bar's leading content (a page's
 * trail), which the bar's width rules alone cannot see: the field stays while
 * there is clear room between the trail and it (`undefined`, the stylesheet's
 * own rules), and folds to its icon among the icon controls when there is not
 * (`icon`). A centred field never drops in beside the trail; it folds. Measured from the trail's natural width, kept on one line
 * by its inner box, as the bar and the trail resize; with no trail or no search,
 * the width rules decide alone.
 */
function useSearchFit(
  ref: React.Ref<HTMLDivElement> | undefined,
  measure: boolean,
  placement: 'start' | 'center' | 'end',
  hasSearch: boolean,
  overflowToPage: boolean,
  swapKey: boolean,
) {
  const node = React.useRef<HTMLDivElement | null>(null);
  const [searchFit, setSearchFit] = React.useState<'icon' | undefined>(undefined);
  const [leadingToPage, setLeadingToPage] = React.useState(false);
  /* The bar is measured here and still reaches the consumer's ref. */
  React.useImperativeHandle(ref, () => node.current as HTMLDivElement);
  const barRef = node;
  React.useEffect(() => {
    const bar = node.current;
    if (!measure || !bar) {
      setSearchFit(undefined);
      setLeadingToPage(false);
      return;
    }
    const inner = bar.querySelector<HTMLElement>('.ds-app-toolbar__leading-inner');
    const leading = bar.querySelector<HTMLElement>('.ds-app-toolbar__leading');
    const start = bar.querySelector<HTMLElement>('.ds-app-toolbar__start');
    const end = bar.querySelector<HTMLElement>('.ds-app-toolbar__end');
    if (!inner || !leading || !start || !end) return;
    /* Seated over an AppLayout page (flush's band runs wider than the page),
       the bar answers to the narrower of itself and the page's content
       column, so a page near a narrow column folds the search in any layout. */
    const column = bar.closest('.ds-app-layout')?.querySelector<HTMLElement>('.ds-app-layout__content') ?? null;
    const fit = () => {
      /* A search at the end clears only the trail across the bar itself, so it answers to the bar alone. */
      const width = column && placement !== 'end' ? Math.min(bar.clientWidth, column.clientWidth) : bar.clientWidth;
      const gap = parseFloat(getComputedStyle(start).columnGap) || 0;
      /* The trail's own width, never its margin, which changes with the answer. */
      const trail = inner.offsetWidth;
      /* Beside a trail the field shows only on a roomy bar (SEARCH_TRAIL_BAR),
         at its full width, with the clearance before it; otherwise it folds to
         its icon. A centred field also keeps the trail clear of the bar's
         middle. */
      const roomy = width >= SEARCH_TRAIL_BAR;
      /* The trail goes to the page once it would not show whole beside the
         bar's controls, across the bar's own gap (measured from its natural
         width, so it is still measured while it is away). */
      const barGap = parseFloat(getComputedStyle(bar).columnGap) || 0;
      const away = overflowToPage && trail + LEADING_MARGIN + barGap + end.offsetWidth > bar.clientWidth;
      setLeadingToPage((current) => (current === away ? current : away));
      const next = !hasSearch
        ? undefined
        : placement === 'center'
          ? roomy && trail + gap + SEARCH_CLEARANCE <= width / 2 - SEARCH_CENTER_WIDTH / 2
            ? undefined
            : 'icon'
          : roomy && trail + SEARCH_CLEARANCE + SEARCH_CENTER_WIDTH + gap + end.offsetWidth <= width
            ? undefined
            : 'icon';
      setSearchFit((current) => (current === next ? current : next));
      /* Narrower still, the trail is clipped from its start, so the page it ends on stays in view. */
      leading.toggleAttribute('data-clipped', inner.offsetWidth > leading.clientWidth + 1);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    observer.observe(inner);
    /* The trail's own box too: it narrows with no change to the bar or to
       the trail's natural width when the answer above lands (a folded search
       lets it shrink) or the end cluster grows, and the clip is read from it. */
    observer.observe(leading);
    /* And the end, which narrows when its controls fold into the More menu. */
    observer.observe(end);
    if (column) observer.observe(column);
    return () => observer.disconnect();
    /* `swapKey` re-runs the measure when the bar swaps its placeholders for
       its controls, which remounts the trail's nodes. */
  }, [measure, placement, hasSearch, overflowToPage, swapKey]);
  return { barRef, searchFit, leadingToPage };
}

/**
 * Whether the icon controls that can fold have to, because there are more of
 * them than the bar has room for: the stylesheet folds them on a phone's bar,
 * and cannot know their number. Worked out from the width the end would take
 * with every control in it, so the answer is the same whichever form shows.
 */
function useControlsFold(barRef: React.RefObject<HTMLDivElement | null>, foldable: number, swapKey: boolean) {
  const [folded, setFolded] = React.useState(false);
  React.useLayoutEffect(() => {
    const bar = barRef.current;
    const end = bar?.querySelector<HTMLElement>('.ds-app-toolbar__end');
    const controls = bar?.querySelector<HTMLElement>('.ds-app-toolbar__controls');
    const first = controls?.querySelector<HTMLElement>('.ds-app-toolbar__control');
    if (!bar || !end || !controls || !first || foldable === 0) {
      setFolded(false);
      return;
    }
    const more = controls.querySelector<HTMLElement>('.ds-app-toolbar__more');
    const search = bar.querySelector<HTMLElement>('.ds-app-toolbar__search');
    const fit = () => {
      const step = first.offsetWidth + (parseFloat(getComputedStyle(controls).columnGap) || 0);
      /* Folded, the More button stands in for all of them. */
      const whole = end.offsetWidth + (more?.offsetWidth ? (foldable - 1) * step : 0);
      /* The field at its narrowest; beside a trail it has already folded if it had to. */
      const field = search?.offsetWidth ? parseFloat(getComputedStyle(search).minInlineSize) || 0 : 0;
      const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
      /* A centred field holds the bar's middle, so the end has only what is past its edge. */
      const next = search?.offsetWidth && getComputedStyle(search).position === 'absolute'
        ? whole + gap > (bar.clientWidth - search.offsetWidth) / 2
        : whole + (field ? field + gap : 0) > bar.clientWidth;
      setFolded((current) => (current === next ? current : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    observer.observe(end);
    return () => observer.disconnect();
  }, [barRef, foldable, swapKey]);
  return folded;
}

const slug = (text: string) => headingSlug(text) || 'action';

/**
 * One of the bar's controls, registered for an app's assistant (AppControls.tsx):
 * a panel opens and closes, a plain button is pressed, and a number on its
 * badge is a reading. Renders nothing.
 */
function ToolbarControl({ id, label, open, onOpen, onPress, badge }: { id: string; label: string; open?: boolean; onOpen?: (open: boolean) => void; onPress?: () => void; badge?: AppToolbarAction['badge'] }) {
  useAppControl(
    onOpen
      ? { id: `toolbar.${id}`, label: `${label} panel`, does: `Opens or closes the ${label} panel in the app's top bar.`, values: ['open', 'closed'], value: open ? 'open' : 'closed', set: (value) => onOpen(value === 'open') }
      : onPress
        ? { id: `toolbar.${id}`, label: `${label} button`, does: `Presses ${label} in the app's top bar.`, values: ['press'], value: '', set: () => onPress() }
        : null,
  );
  useAppControl(
    typeof badge === 'number'
      ? { id: `toolbar.${id}.count`, label: `${label}: count`, does: `The count on the ${label} button in the app's top bar.`, values: { kind: 'number', min: 0, max: 1000000 }, value: String(badge) }
      : null,
  );
  return null;
}

/**
 * AppToolbar — the bar along the top of an app's page, always in one order:
 * any leading content (a page's trail), the search (at the start, or held
 * at the middle with `searchPlacement="center"`, or just before the icon
 * controls with `searchPlacement="end"`), then space, then the borderless icon controls,
 * the AI button and the primary action at the end. The account lives in the
 * app's rail, so the bar does not repeat it. It measures its own width and
 * folds in steps: the AI button and the primary action to their icons, then
 * the search (to an icon at the start of the icon controls), then the icon
 * controls after the first into a More menu, sooner when there are more of
 * them than the bar can hold. Beside a long `leading` trail it
 * measures the trail too, and folds the search as soon as the two would meet. Seat
 * it in AppLayout's `toolbar` slot to pin it over the page; it draws no
 * surface of its own.
 *
 * The ref and any unrecognised props reach the bar, a named group.
 */
export function AppToolbar({
  leading,
  searchPlacement = 'start',
  leadingOverflow = 'clip',
  onSearch,
  searchLabel = 'Search or ask anything',
  searchKeys = 'mod+k',
  searchGlass = false,
  actions = [],
  onChat,
  chatLabel = 'Ask AI',
  chatIcon,
  chatState = 'idle',
  chatExpanded,
  primaryAction,
  secondaryAction,
  size: sizeProp,
  linkComponent,
  toolbarLabel = 'App toolbar',
  moreLabel = 'More',
  className = '',
  loading = false,
  loadingLabel = 'Loading',
  ref,
  ...rest
}: AppToolbarProps) {
  const baseClass = 'ds-app-toolbar';
  const size = useAppShellSize(sizeProp);
  /* Which panel is open, by its action's id ("secondary" for the secondary action's), so an assistant can open one as a press would. */
  const [openPanel, setOpenPanel] = React.useState<string | null>(null);
  /* The secondary action draws in two forms, one shown at a time: its panel opens from the one on screen. */
  const formRefs = { wide: React.useRef<HTMLSpanElement>(null), narrow: React.useRef<HTMLSpanElement>(null) };
  const [secondaryForm, setSecondaryForm] = React.useState<'wide' | 'narrow'>('wide');
  const panelChange = (key: string, form?: 'wide' | 'narrow') => (open: boolean) => {
    if (form) setSecondaryForm(form);
    setOpenPanel((current) => (open ? key : current === key ? null : current));
  };
  /* A link pressed in a panel leaves for another page, which a client router opens under a bar that stays mounted: the panel closes with it, unless the link opens elsewhere. */
  const closeOnLink = (event: React.MouseEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (link && (!link.target || link.target === '_self')) setOpenPanel(null);
  };
  const openSecondary = (open: boolean) => {
    setSecondaryForm(formRefs.wide.current?.offsetParent ? 'wide' : 'narrow');
    setOpenPanel((current) => (open ? 'secondary' : current === 'secondary' ? null : current));
  };
  const hasLeading = leading != null && leading !== false;
  const { barRef, searchFit, leadingToPage } = useSearchFit(
    ref,
    hasLeading,
    searchPlacement,
    Boolean(onSearch),
    leadingOverflow === 'page',
    loading,
  );
  const rootClass = [
    baseClass,
    size !== 'default' ? `${baseClass}--${size}` : '',
    searchPlacement === 'center' && onSearch ? `${baseClass}--search-center` : '',
    searchPlacement === 'end' && onSearch ? `${baseClass}--search-end` : '',
    leadingOverflow === 'page' && hasLeading ? `${baseClass}--leading-in-page` : '',
    loading ? `${baseClass}--loading` : '', className]
    .filter(Boolean)
    .join(' ');


  // The ones that move into the More menu on a narrow bar: every one after
  // the first, except one that opens a panel or is a link, which a menu row
  // can be neither.
  // A lone one stays where it is: a More menu holding a single row saves no
  // room and hides the action behind a press.
  const canFold = (action: AppToolbarAction, index: number) => index > 0 && !action.panel && !action.href;
  const foldsAny = actions.filter(canFold).length > 1;
  const folds = (action: AppToolbarAction, index: number) => foldsAny && canFold(action, index);
  const foldable = actions.filter(folds);
  const controlsFolded = useControlsFold(barRef, foldable.length, loading);

  if (loading) {
    /* Each control's placeholder in the control's own folding seat, so the
       bar's width rules fold the placeholders as they fold the controls.
       The placeholders are decoration; one status names the wait. */
    const shape = (kind: 'field' | 'icon' | 'button') => (
      <Skeleton
        variant={kind === 'icon' ? 'circular' : 'rectangular'}
        className={`${baseClass}__skeleton ${baseClass}__skeleton--${kind}`}
        aria-hidden
      />
    );
    return (
      <div role="group" aria-label={toolbarLabel} aria-busy="true" {...rest} ref={barRef} className={rootClass} data-search-fit={searchFit} data-controls={controlsFolded ? 'folded' : undefined} data-leading={leadingToPage ? 'page' : undefined}>
        <span role="status" className="ds-visually-hidden">{loadingLabel}</span>
        <div className={`${baseClass}__start`}>
          {leading != null && leading !== false ? <div className={`${baseClass}__leading`}><span className={`${baseClass}__leading-inner`}>{leading}</span></div> : null}
          {onSearch ? <span className={`${baseClass}__search`}>{shape('field')}</span> : null}
        </div>
        <div className={`${baseClass}__end`}>
          {actions.length > 0 || onSearch ? (
            <div className={`${baseClass}__controls`}>
              {onSearch ? <span className={`${baseClass}__search-icon`}>{shape('icon')}</span> : null}
              {actions.map((action, index) => (
                <span key={action.id} className={folds(action, index) ? `${baseClass}__control ${baseClass}__control--foldable` : `${baseClass}__control`}>
                  {shape('icon')}
                </span>
              ))}
              {/* The placeholders fold as the controls do, into the More button's seat. */}
              {foldable.length > 0 ? <span className={`${baseClass}__more`}>{shape('icon')}</span> : null}
            </div>
          ) : null}
          {[secondaryAction, onChat, primaryAction].filter(Boolean).map((_, i) => (
            <React.Fragment key={i}>
              <span className={`${baseClass}__wide`}>{shape('button')}</span>
              <span className={`${baseClass}__narrow`}>{shape('icon')}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }
  const moreItems: DropdownMenuEntry[] = foldable.map((action) => ({
    id: action.id,
    label: action.label,
    icon: action.icon,
    disabled: action.disabled,
    ...(action.menu && !action.disabled ? { children: action.menu } : { onClick: action.onSelect }),
  }));

  return (
    <div role="group" aria-label={toolbarLabel} {...rest} ref={barRef} className={rootClass} data-search-fit={searchFit} data-controls={controlsFolded ? 'folded' : undefined} data-leading={leadingToPage ? 'page' : undefined}>
      <div className={`${baseClass}__start`}>
          {leading != null && leading !== false ? <div className={`${baseClass}__leading`}><span className={`${baseClass}__leading-inner`}>{leading}</span></div> : null}
        {/* Each folding control comes in two forms, one shown at a time; the
            hidden one is display: none, so it leaves the tab order and the
            accessibility tree. The search's field leads the bar; folded, its
            icon joins the icon controls at the end. */}
        {onSearch ? (
          <span className={`${baseClass}__search`}>
            <CommandPaletteTrigger label={searchLabel} keys={searchKeys} size={size} glass={searchGlass} onClick={onSearch} />
          </span>
        ) : null}
      </div>
      <div className={`${baseClass}__end`}>
        {actions.length > 0 || onSearch ? (
          <div className={`${baseClass}__controls`}>
            {onSearch ? (
              /* Folded, the search is the first of the icon controls, drawn and spaced as they are: a borderless tertiary IconButton. */
              <span className={`${baseClass}__search-icon`}>
                <IconButton icon="search" label={searchLabel} variant="tertiary" size={size} glass={searchGlass} onClick={onSearch} />
              </span>
            ) : null}
            {actions.map((action, index) => {
              const button = (
                <IconButton
                  icon={action.icon}
                  label={action.label}
                  variant="tertiary"
                  size={size}
                  badge={action.badge}
                  disabled={action.disabled}
                  href={action.href}
                  linkComponent={linkComponent}
                  onClick={action.menu || action.panel ? undefined : action.onSelect}
                />
              );
              return (
                <span
                  key={action.id}
                  className={folds(action, index) ? `${baseClass}__control ${baseClass}__control--foldable` : `${baseClass}__control`}
                >
                  <ToolbarControl id={action.id} label={action.label} badge={action.badge} open={openPanel === action.id} onOpen={action.panel && !action.disabled ? panelChange(action.id) : undefined} onPress={!action.panel && !action.href && !action.menu && !action.disabled ? action.onSelect : undefined} />
                  {action.panel ? (
                    <Popover
                      open={openPanel === action.id}
                      onOpenChange={panelChange(action.id)}
                      onClick={closeOnLink}
                      className={`${baseClass}__panel-host`}
                      content={action.panel}
                      position="bottom"
                      align="end"
                      width="reading"
                      aria-label={action.label}
                    >
                      {button}
                    </Popover>
                  ) : action.menu && !action.href && !action.disabled ? (
                    <DropdownMenu align="end" size={size} items={action.menu} trigger={button} />
                  ) : (
                    button
                  )}
                </span>
              );
            })}
            {foldable.length > 0 ? (
              <span className={`${baseClass}__more`}>
                <DropdownMenu
                  align="end"
                  size={size}
                  items={moreItems}
                  trigger={<IconButton icon="more_horiz" label={moreLabel} variant="tertiary" size={size} />}
                />
              </span>
            ) : null}
          </div>
        ) : null}
        {secondaryAction ? (
          <>
            <ToolbarControl
              id={slug(secondaryAction.label)}
              label={secondaryAction.label}
              open={openPanel === 'secondary'}
              onOpen={secondaryAction.panel ? openSecondary : undefined}
              onPress={secondaryAction.panel ? undefined : secondaryAction.onSelect}
            />
            {(['wide', 'narrow'] as const).map((form) => {
              const { agent } = secondaryAction;
              /* An outside agent's action is its AiButton in both forms: the logo and the ring fold with it. */
              const button = agent ? (
                <AiButton
                  label={secondaryAction.label}
                  logo={agent.logo}
                  state={agent.state}
                  ringColor={agent.ringColor}
                  size={size}
                  iconOnly={form === 'narrow'}
                  onClick={secondaryAction.onSelect}
                />
              ) : form === 'wide' ? (
                <Button variant="secondary" tone="neutral" size={size} label={secondaryAction.label} iconLeft={secondaryAction.icon} onClick={secondaryAction.onSelect} />
              ) : (
                /* IconButton, not Button's iconOnly: the square box the icon controls beside it are drawn in. */
                <IconButton variant="secondary" tone="neutral" size={size} icon={secondaryAction.icon} label={secondaryAction.label} onClick={secondaryAction.onSelect} />
              );
              return (
                <span key={form} ref={formRefs[form]} className={`${baseClass}__${form}`}>
                  {secondaryAction.panel ? (
                    <Popover
                      open={openPanel === 'secondary' && secondaryForm === form}
                      onOpenChange={panelChange('secondary', form)}
                      onClick={closeOnLink}
                      /* Plain content in the popover's own padding, never the panel host's bare frame. */
                      content={secondaryAction.panel}
                      position="bottom"
                      align="end"
                      width="reading"
                      aria-label={secondaryAction.panelLabel ?? secondaryAction.label}
                    >
                      {button}
                    </Popover>
                  ) : (
                    button
                  )}
                </span>
              );
            })}
          </>
        ) : null}
        {onChat ? (
          <>
            <span className={`${baseClass}__wide`}>
              <AiButton label={chatLabel} icon={chatIcon} size={size} state={chatState} aria-expanded={chatExpanded} onClick={onChat} />
            </span>
            <span className={`${baseClass}__narrow`}>
              <AiButton label={chatLabel} icon={chatIcon} size={size} iconOnly state={chatState} aria-expanded={chatExpanded} onClick={onChat} />
            </span>
          </>
        ) : null}
        {primaryAction ? (
          <>
            <ToolbarControl id={slug(primaryAction.label)} label={primaryAction.label} onPress={primaryAction.onSelect} />
            <span className={`${baseClass}__wide`}>
              <Button
                variant="primary"
                size={size}
                label={primaryAction.label}
                iconLeft={primaryAction.icon}
                onClick={primaryAction.onSelect}
              />
            </span>
            <span className={`${baseClass}__narrow`}>
              {/* IconButton, not Button's iconOnly: the square box the icon
                  controls beside it are drawn in. */}
              <IconButton
                variant="primary"
                size={size}
                icon={primaryAction.icon}
                label={primaryAction.label}
                onClick={primaryAction.onSelect}
              />
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}
