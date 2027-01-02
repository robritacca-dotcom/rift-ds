// AUTO-GENERATED — do not edit by hand.
// Source of truth: the type declarations under src/, walked from each
// component's props by scripts/component-types.mjs.
// Regenerate: node scripts/generate-component-api.mjs (runs via predev/prebuild).

/**
 * One in-repo type a prop reaches, as declared in the source, or, for
 * another component's props interface, a pointer to the call that returns
 * them (kind `component-props`, with `component` and `see`).
 */
export interface ComponentTypeApi {
  kind: 'interface' | 'type' | 'enum' | 'class' | 'component-props';
  /** The declaration as written in the source, keywords such as `export` dropped. Absent on a pointer. */
  definition?: string;
  /** On a pointer: the component whose props these are. */
  component?: string;
  /** On a pointer: the get_component call that returns them. */
  see?: string;
  /** The declaration's JSDoc summary, when it has one. */
  description?: string;
  /** The other in-repo types the definition mentions, each a key of the entry's `types`. */
  refs?: string[];
}

/** One entry's closed type map. */
export interface ComponentTypesApi {
  /** Every in-repo type the props reference, nested ones included, by name. */
  types: Record<string, ComponentTypeApi>;
  /** Every outside type the props or `types` mention, with the package that defines it (`typescript` for a built-in). */
  externalTypes: Record<string, string>;
}

/** The type map for every entry whose props reference a named type, by slug. */
export const componentTypes: Readonly<Record<string, ComponentTypesApi>> = {
  "accordion": {
    "types": {
      "AccordionItem": {
        "kind": "interface",
        "definition": "interface AccordionItem {\n  /** Unique identifier */\n  id: string;\n  /** Header text */\n  title: string;\n  /** Body content */\n  content: React.ReactNode;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "action-bar": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "action-card": {
    "types": {
      "ActionCardStatus": {
        "kind": "type",
        "definition": "type ActionCardStatus = 'proposed' | 'confirmed' | 'dismissed' | 'undone' | 'blocked';",
        "description": "Where a proposed change stands."
      },
      "ActionCardStep": {
        "kind": "interface",
        "definition": "interface ActionCardStep extends ActionReadoutStep {\n  /** The reader's own settings stop this one: it is marked, so a blocked card says which of its changes is in the way. */\n  blocked?: boolean;\n}",
        "description": "One change of several on a card: its words, what it does, and whether the reader's settings stop it.",
        "refs": [
          "ActionReadoutStep"
        ]
      },
      "ActionReadoutFact": {
        "kind": "interface",
        "definition": "interface ActionReadoutFact {\n  /** What it measures: \"Refunded\". */\n  label: string;\n  /** Its value: \"$101,137 across 52 orders\". */\n  value: React.ReactNode;\n}",
        "description": "One line of a readout: what it measures and its value, already written in the reader's locale."
      },
      "ActionReadoutStep": {
        "kind": "component-props",
        "component": "ActionReadout",
        "see": "get_component(\"ActionReadout\")"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "action-readout": {
    "types": {
      "ActionReadoutFact": {
        "kind": "interface",
        "definition": "interface ActionReadoutFact {\n  /** What it measures: \"Refunded\". */\n  label: string;\n  /** Its value: \"$101,137 across 52 orders\". */\n  value: React.ReactNode;\n}",
        "description": "One line of a readout: what it measures and its value, already written in the reader's locale."
      },
      "ActionReadoutStep": {
        "kind": "interface",
        "definition": "interface ActionReadoutStep {\n  /** What this one is: \"Refund ORD-1000201\", or \"1 order refunded\" once made. It is numbered for you. */\n  title: React.ReactNode;\n  /** What it does, a line each. */\n  facts?: ActionReadoutFact[];\n}",
        "description": "One change of several: its words, and what it does.",
        "refs": [
          "ActionReadoutFact"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "agent-plan": {
    "types": {
      "AgentPlanStep": {
        "kind": "interface",
        "definition": "interface AgentPlanStep {\n  /** What this step does, in one line. */\n  label: string;\n  /** Where the step has got to. Defaults to `pending`. */\n  status?: AgentPlanStepStatus;\n  /** Optional supporting line under the label, e.g. the file it touched. */\n  detail?: string;\n}",
        "refs": [
          "AgentPlanStepStatus"
        ]
      },
      "AgentPlanStepStatus": {
        "kind": "type",
        "definition": "type AgentPlanStepStatus = 'pending' | 'active' | 'completed' | 'failed';"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "Record": "typescript"
    }
  },
  "agent-rail": {
    "types": {
      "AgentRailProfile": {
        "kind": "interface",
        "definition": "interface AgentRailProfile {\n  /** The agent's display name, shown under the portrait; also seeds the Avatar's initials. */\n  name: string;\n  /** The portrait's image src, handed to an `lg` Avatar. Without one the rail draws its own agent mark instead, since initials would claim a person. Ignored when `avatar` is given. */\n  avatarSrc?: string;\n  /** Replaces the default portrait with a custom element — a hero portrait, an illustrated mark. */\n  avatar?: React.ReactNode;\n  /** A short line under the name, e.g. \"Connected\". Renders with a leading status dot. */\n  status?: React.ReactNode;\n  /** Which status role the dot under the name takes. */\n  statusTone?: 'positive' | 'info' | 'warning' | 'error' | 'neutral';\n  /** Fires when the portrait's edit affordance is pressed. The pencil renders only when this is given. */\n  onEdit?: () => void;\n  /** Accessible name for the portrait's edit affordance. */\n  editLabel?: string;\n}"
      },
      "AgentRailTab": {
        "kind": "interface",
        "definition": "interface AgentRailTab {\n  /** Stable identifier: `value` matches against it and `onValueChange` reports it. */\n  id: string;\n  /** The tab's label, shown beside its icon and used as the pane's accessible name. */\n  label: string;\n  /** Leading icon on the tab — Material Symbol name (string) or custom element (ReactNode). Give every tab one and a squeezed rail can fall back to icons alone; give none and it keeps the labels. */\n  icon?: string | React.ReactNode;\n  /** The pane rendered while this tab is active. */\n  content?: React.ReactNode;\n  /** Whether the tab is selectable. */\n  disabled?: boolean;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "agent-status": {
    "types": {
      "AgentStatusPattern": {
        "kind": "type",
        "definition": "type AgentStatusPattern = (typeof agentStatusPatterns)[number];"
      },
      "AgentStatusState": {
        "kind": "type",
        "definition": "type AgentStatusState =\n  | 'idle'\n  | 'thinking'\n  | 'working'\n  | 'waiting'\n  | 'done'\n  | 'error';"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "ai-button": {
    "types": {
      "AgentStatusState": {
        "kind": "type",
        "definition": "type AgentStatusState =\n  | 'idle'\n  | 'thinking'\n  | 'working'\n  | 'waiting'\n  | 'done'\n  | 'error';"
      },
      "AiButtonSummary": {
        "kind": "interface",
        "definition": "interface AiButtonSummary {\n  /** Overline label above the title. */\n  overline?: string;\n  /** Title line — usually the page or subject being summarized. */\n  title: string;\n  /** Small caption beside the overline, e.g. a reading time. */\n  caption?: string;\n  /** The pre-written summary the panel reveals. */\n  text: string;\n  /** Prompt chips under the summary; a tap reports through `onSummarySuggestion`. */\n  suggestions?: PromptSuggestion[];\n}",
        "description": "The content of AiButton's summary panel.",
        "refs": [
          "PromptSuggestion"
        ]
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "PromptSuggestion": {
        "kind": "interface",
        "definition": "interface PromptSuggestion {\n  /** Stable identifier passed to `onValueChange`. */\n  id: string;\n  /** The suggestion text shown in the chip. */\n  label: string;\n  /** Optional leading icon — Material Symbol name (string) or custom element (ReactNode). In the `cards` layout it stands in the card's cover. */\n  icon?: string | React.ReactNode;\n  /** A quiet second line under the label, drawn by the `tiles`, `cards` and `list` layouts: what the tile leads to, the full question a card asks, or the rest of a row's line beside its label. The chip layouts have no room for it and leave it out. */\n  description?: string;\n}",
        "description": "One tappable suggestion in the row."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "alert": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "alert-dialog": {
    "types": {},
    "externalTypes": {
      "HTMLElement": "typescript",
      "ReactNode": "react",
      "RefObject": "react"
    }
  },
  "anchor-nav": {
    "types": {
      "AnchorNavHeadingSource": {
        "kind": "interface",
        "definition": "interface AnchorNavHeadingSource {\n  /** A selector for the element whose headings are listed. Defaults to `main`. */\n  root?: string;\n  /** Which headings count as sections. Defaults to `h2`. */\n  selector?: string;\n  /** List nothing until at least this many sections are found, since a rail of one link is no help. Defaults to 2. */\n  minItems?: number;\n}",
        "description": "Where `fromHeadings` (and `useHeadingItems`) look for the page's sections."
      },
      "AnchorNavItem": {
        "kind": "interface",
        "definition": "interface AnchorNavItem {\n  /** The id of the element the item jumps to (rendered as `href=\"#id\"`) */\n  id: string;\n  /** Link text */\n  label: string;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "app-layout": {
    "types": {
      "AppLayoutSidebarProps": {
        "kind": "type",
        "definition": "type AppLayoutSidebarProps = Omit<\n  AppSidebarProps,\n  | 'sections'\n  | 'profile'\n  | 'activeKey'\n  | 'activeSubKey'\n  | 'activeTertiaryKey'\n  | 'subNav'\n  | 'expanded'\n  | 'defaultExpanded'\n  | 'onExpandedChange'\n  | 'logo'\n  | 'logoText'\n  | 'layout'\n  | 'size'\n  | 'floating'\n  | 'fixed'\n  | 'responsive'\n  | 'linkComponent'\n>;",
        "description": "The AppSidebar options AppLayout passes through untouched (`sidebarProps`).",
        "refs": [
          "AppSidebarProps"
        ]
      },
      "AppShellSize": {
        "kind": "type",
        "definition": "type AppShellSize = 'default' | 'compact';",
        "description": "The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px."
      },
      "AppSidebarItem": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarLayout": {
        "kind": "type",
        "definition": "type AppSidebarLayout = 'flush' | 'floating' | 'inset';",
        "description": "The three app shell modes, how the rail meets the page: edge to edge behind a hairline, floating as a card, or flush beside a raised inset surface."
      },
      "AppSidebarProfile": {
        "kind": "interface",
        "definition": "interface AppSidebarProfile {\n  /** User display name */\n  name: string;\n  /** The quiet second line under the name, usually the email. Left empty, the row shows the name alone */\n  email?: string;\n  /** Avatar image URL */\n  avatarUrl?: string;\n  /** A mark of its own in the avatar's place, such as a generated avatar; wins over `avatarUrl` */\n  avatar?: React.ReactNode;\n  /** The account's menu, such as its settings and signing out. Given, the block is an EntitySwitcher, the same trigger and panel as a switcher in `topSlot`, holding this account and these commands, and it keeps its mark on the collapsed rail */\n  actions?: EntitySwitcherAction[];\n}",
        "refs": [
          "EntitySwitcherAction"
        ]
      },
      "AppSidebarProps": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarSection": {
        "kind": "interface",
        "definition": "interface AppSidebarSection {\n  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */\n  category?: string;\n  /** Nav items in this section. Pass an empty list for a section that is all `content` */\n  items: AppSidebarItem[];\n  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */\n  id?: string;\n  /**\n   * The section's own content after its rows, for a rail whose content is\n   * more than destinations (a chat's history). On the expanded rail it sits\n   * under the section's fold, at the rail's expanded width; the collapsed\n   * rail, which has no room for it, folds it away; in the drawer it follows\n   * the section's rows on the first level. A function is told where it is\n   * drawn, so its rows can close the drawer.\n   */\n  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);\n  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */\n  action?: AppSidebarSectionAction;\n  /**\n   * Where the section sits on the rail: `start` stacks it under the ones before\n   * it, from the top; `end` seats it at the foot of the rail, above the footer,\n   * so controls (an Appearance group, say) stand apart from the pages. List end\n   * sections last: they keep their order and stack upward from the foot. On a\n   * rail too short for both, the gap closes and the rail's rows scroll as one list,\n   * and the phone drawer lists every section in order.\n   * @default 'start'\n   */\n  placement?: 'start' | 'end';\n}",
        "refs": [
          "AppSidebarItem",
          "AppSidebarSectionAction",
          "AppSidebarSectionContext"
        ]
      },
      "AppSidebarSectionAction": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarSectionContext": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "EntitySwitcherAction": {
        "kind": "component-props",
        "component": "EntitySwitcher",
        "see": "get_component(\"EntitySwitcher\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Omit": "typescript",
      "ReactNode": "react"
    }
  },
  "app-sidebar": {
    "types": {
      "AppShellSize": {
        "kind": "type",
        "definition": "type AppShellSize = 'default' | 'compact';",
        "description": "The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px."
      },
      "AppSidebarFooterButton": {
        "kind": "interface",
        "definition": "interface AppSidebarFooterButton {\n  /** Its text on the expanded rail and in the drawer, and its accessible name and tooltip on the collapsed rail. */\n  label: string;\n  /** A Material Symbol name, beside the label when expanded and the whole button when collapsed. */\n  icon: string;\n  /** Where it goes: renders a link through the rail's link component. */\n  href?: string;\n  /** What pressing it does. */\n  onClick?: () => void;\n}",
        "description": "The rail's optional bottom button (`footerButton`), such as a way back out of the app."
      },
      "AppSidebarItem": {
        "kind": "interface",
        "definition": "interface AppSidebarItem {\n  /** Unique key for this item */\n  key: string;\n  /** Item icon — Material Symbol name (string) or custom element (ReactNode). Optional only when `pixelAvatar` draws the mark instead */\n  icon?: string | React.ReactNode;\n  /**\n   * Draws a generated PixelAvatar in the icon seat instead of `icon`, for\n   * rows that name a thing rather than a place — projects, workspaces,\n   * accounts. `true` seeds the character from `label`; a string seeds it\n   * from that value, so a renamed item can keep its character by passing a\n   * stable id. The sidebar spreads the inks across all of its avatar rows,\n   * so neighbours differ in colour as well as shape. The character is\n   * decorative: the label beside it is the name\n   */\n  pixelAvatar?: boolean | string;\n  /**\n   * Draws a person in the icon seat instead of `icon`: an Avatar, or any\n   * element that draws one. The seat holds it to the glyph's own box at\n   * either size and clips it round, so a row for a person lines up with the\n   * rows for places above it. Decorative: the label beside it is the name.\n   * Ignored with `pixelAvatar`\n   */\n  avatar?: React.ReactNode;\n  /**\n   * Draws a string `icon` as an accent tile filling the icon seat: the\n   * accent as a soft square behind the glyph and the glyph in the accent,\n   * through Icon's `accent` tile. For rows that name one of a set of\n   * things (a list of sites or projects), so each is told apart by colour\n   * as well as by its glyph. A mark, not an action: it never takes the\n   * action colour. Ignored with `pixelAvatar` or a custom element `icon`\n   */\n  accent?: IconAccent;\n  /** Display label (shown when expanded) */\n  label: string;\n  /** Click handler — also fires on a link item, so a consumer can route client-side */\n  onClick?: () => void;\n  /** Renders the item as a real link to this URL instead of a button. On a row with children it is a link to the section's own page that also opens the children (the panel, or the accordion) as it navigates, and never closes them; without it, such a row is a button that toggles them. A row with `subNav: 'menu'` is always a button */\n  href?: string;\n  /** Trailing pill, e.g. unread items. A count takes the count badge colours and, while the rail is collapsed, rides the icon's corner; a word stays a quiet pill, hidden while collapsed */\n  badge?: string | number;\n  /** The setting's current value at the row's trailing end while expanded, such as \"Dark\" on a row whose sub-items are a setting's choices */\n  value?: string;\n  /** Sub-items: an accordion under the row, or the side panel's contents when `subNav=\"panel\"` */\n  children?: AppSidebarSubItem[];\n  /** How this row's `children` open, over the rail's own `subNav`: `menu` opens them as a dropdown menu from the row, on the expanded and collapsed rail alike, instead of the side panel or an accordion, for a setting's choices picked in place. The row is a button (`href` is ignored) and every child without an `href` is announced as one of a set of choices. The phone drawer drills into them as it does any row's */\n  subNav?: 'menu';\n  /** Holds the row inert on the rail and in the phone drawer, for a setting that does not apply right now: it keeps its place, its icon and its `value`, which can say why, and neither opens its `children` nor follows its `href` */\n  disabled?: boolean;\n  /** A keyboard hint at the row's end while expanded, in the shortcut grammar (`mod+shift+o`), drawn in the reader's platform legends. Decorative: bind the action with `useShortcut` */\n  keys?: Shortcut;\n}",
        "refs": [
          "AppSidebarSubItem",
          "IconAccent",
          "Shortcut"
        ]
      },
      "AppSidebarLayout": {
        "kind": "type",
        "definition": "type AppSidebarLayout = 'flush' | 'floating' | 'inset';",
        "description": "The three app shell modes, how the rail meets the page: edge to edge behind a hairline, floating as a card, or flush beside a raised inset surface."
      },
      "AppSidebarProfile": {
        "kind": "interface",
        "definition": "interface AppSidebarProfile {\n  /** User display name */\n  name: string;\n  /** The quiet second line under the name, usually the email. Left empty, the row shows the name alone */\n  email?: string;\n  /** Avatar image URL */\n  avatarUrl?: string;\n  /** A mark of its own in the avatar's place, such as a generated avatar; wins over `avatarUrl` */\n  avatar?: React.ReactNode;\n  /** The account's menu, such as its settings and signing out. Given, the block is an EntitySwitcher, the same trigger and panel as a switcher in `topSlot`, holding this account and these commands, and it keeps its mark on the collapsed rail */\n  actions?: EntitySwitcherAction[];\n}",
        "refs": [
          "EntitySwitcherAction"
        ]
      },
      "AppSidebarResponsive": {
        "kind": "type",
        "definition": "type AppSidebarResponsive = 'viewport' | 'container' | 'rail' | 'drawer';",
        "description": "How the rail decides between its rail and drawer forms."
      },
      "AppSidebarSection": {
        "kind": "interface",
        "definition": "interface AppSidebarSection {\n  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */\n  category?: string;\n  /** Nav items in this section. Pass an empty list for a section that is all `content` */\n  items: AppSidebarItem[];\n  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */\n  id?: string;\n  /**\n   * The section's own content after its rows, for a rail whose content is\n   * more than destinations (a chat's history). On the expanded rail it sits\n   * under the section's fold, at the rail's expanded width; the collapsed\n   * rail, which has no room for it, folds it away; in the drawer it follows\n   * the section's rows on the first level. A function is told where it is\n   * drawn, so its rows can close the drawer.\n   */\n  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);\n  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */\n  action?: AppSidebarSectionAction;\n  /**\n   * Where the section sits on the rail: `start` stacks it under the ones before\n   * it, from the top; `end` seats it at the foot of the rail, above the footer,\n   * so controls (an Appearance group, say) stand apart from the pages. List end\n   * sections last: they keep their order and stack upward from the foot. On a\n   * rail too short for both, the gap closes and the rail's rows scroll as one list,\n   * and the phone drawer lists every section in order.\n   * @default 'start'\n   */\n  placement?: 'start' | 'end';\n}",
        "refs": [
          "AppSidebarItem",
          "AppSidebarSectionAction",
          "AppSidebarSectionContext"
        ]
      },
      "AppSidebarSectionAction": {
        "kind": "interface",
        "definition": "interface AppSidebarSectionAction {\n  /** Its accessible name, and the row's text in the drawer. */\n  label: string;\n  /** A Material Symbol name. Defaults to `add`. */\n  icon?: string;\n  /** What pressing it does. */\n  onClick: () => void;\n}",
        "description": "A button in a section's heading, such as a project list's add."
      },
      "AppSidebarSectionContext": {
        "kind": "interface",
        "definition": "interface AppSidebarSectionContext {\n  /** Whether the rail is expanded (the drawer always is). */\n  expanded: boolean;\n  /** Whether it is drawn in the drawer rather than on the rail. */\n  drawer: boolean;\n  /** Closes the drawer, for content whose rows are destinations. Does nothing on the rail. */\n  closeDrawer: () => void;\n}",
        "description": "What a section's `content` function is told about where it is drawn."
      },
      "AppSidebarSubItem": {
        "kind": "interface",
        "definition": "interface AppSidebarSubItem {\n  /** Unique key for this sub-item */\n  key: string;\n  /** Display label */\n  label: string;\n  /** Click handler — also fires on a link sub-item, so a consumer can route client-side */\n  onClick?: () => void;\n  /** Renders the sub-item as a real link to this URL instead of a button. Ignored when the sub-item has children, whose row opens them: only a top-level item with children (`AppSidebarItem.href`) is a link that also opens them */\n  href?: string;\n  /** Trailing pill, e.g. unread items. A count takes the count badge colours; a word stays a quiet pill */\n  badge?: string | number;\n  /** A second line under the label, shown where the sub-item is listed in the side panel and the phone drawer */\n  description?: string;\n  /** Icon before the label in the side panel and the phone drawer: a Material Symbol name or a custom element, such as a swatch */\n  icon?: string | React.ReactNode;\n  /** In a list of choices (a setting's options), whether this one is chosen: true carries the chosen mark in the side panel and the phone drawer. Picking a choice is an action, so the panel and the drawer stay open */\n  selected?: boolean;\n  /** Group heading this entry sits under when it is listed in the panel (see `subNav`); ignored in the accordion */\n  group?: string;\n  /**\n   * The next level down. With `subNav=\"accordion\"` a sub-item's children are\n   * level 3 and open in the side panel; with `subNav=\"panel\"` they are the\n   * panel's own accordion. Navigation stops at three levels, so deeper\n   * children are not rendered.\n   */\n  children?: AppSidebarSubItem[];\n}"
      },
      "AppSidebarTab": {
        "kind": "interface",
        "definition": "interface AppSidebarTab {\n  /** Unique key for this tab; the value `tab` and `onTabChange` carry */\n  key: string;\n  /** The tab's text */\n  label: string;\n  /** Material Symbol name, drawn on the selected tab (see `showTabIcon`) and as the collapsed rail's cycle circle */\n  icon?: string;\n  /** The rail's navigation while this tab is selected */\n  sections: AppSidebarSection[];\n}",
        "description": "One of the rail's top tabs (`tabs`): a part of the product with a nav of its own.",
        "refs": [
          "AppSidebarSection"
        ]
      },
      "AppSidebarTabDirection": {
        "kind": "type",
        "definition": "type AppSidebarTabDirection = 'forward' | 'back';",
        "description": "How a tab switch moved: toward the tab strip's end (`forward`) or its start (`back`)."
      },
      "DrillMenuEntry": {
        "kind": "type",
        "definition": "type DrillMenuEntry = DrillMenuItem | DrillMenuSection;",
        "description": "An entry on a level: a row, or a section of rows.",
        "refs": [
          "DrillMenuItem",
          "DrillMenuSection"
        ]
      },
      "DrillMenuItem": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "DrillMenuSection": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "EntitySwitcherAction": {
        "kind": "component-props",
        "component": "EntitySwitcher",
        "see": "get_component(\"EntitySwitcher\")"
      },
      "IconAccent": {
        "kind": "component-props",
        "component": "Icon",
        "see": "get_component(\"Icon\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "app-toolbar": {
    "types": {
      "AgentStatusState": {
        "kind": "type",
        "definition": "type AgentStatusState =\n  | 'idle'\n  | 'thinking'\n  | 'working'\n  | 'waiting'\n  | 'done'\n  | 'error';"
      },
      "AppToolbarAction": {
        "kind": "interface",
        "definition": "interface AppToolbarAction {\n  /** Stable id for the action. */\n  id: string;\n  /** Material Symbol name (string) or custom element. */\n  icon: string | React.ReactNode;\n  /** What the action does: the button's accessible name, its tooltip, and its row in the More menu. */\n  label: string;\n  /** Runs the action. Not called when the action has a `menu` or a `panel`, which its press opens instead. */\n  onSelect?: () => void;\n  /**\n   * Makes the control a link to this address instead, such as the settings\n   * page. A link never folds into the More menu, since a menu row is not a\n   * link.\n   */\n  href?: string;\n  /**\n   * A panel the button opens below it, such as a NotificationCenter. The\n   * panel draws its own surface; the bar gives it the floating edge. An\n   * action with a panel never folds into the More menu, since a menu row\n   * cannot open one.\n   */\n  panel?: React.ReactNode;\n  /**\n   * Choices the button opens in a DropdownMenu below it, for a setting picked\n   * from the bar (the theme, the colour mode, a layout). Folded into the More\n   * menu, they are its row's sub-menu. The bar does not register the choices\n   * for an app's assistant: whatever owns the setting does, with\n   * `useAppControl`. Ignored when the action has a `panel` or an `href`.\n   */\n  menu?: DropdownMenuEntry[];\n  /** Holds the action unavailable, in its seat or as its row in the More menu. */\n  disabled?: boolean;\n  /** A count or dot on the button, such as unread notifications. */\n  badge?: number | string | true;\n}",
        "description": "One of the bar's icon controls, drawn as a borderless IconButton.",
        "refs": [
          "DropdownMenuEntry"
        ]
      },
      "AppToolbarAgent": {
        "kind": "interface",
        "definition": "interface AppToolbarAgent {\n  /** The agent's mark: its host's logo, or a StatusDot in the state's colour for an agent with none. */\n  logo: React.ReactNode;\n  /** What the agent is doing, on the button's ring. */\n  state?: AgentStatusState;\n  /** The colour its ring wears, as any CSS colour (AiButton's `ringColor`). */\n  ringColor?: string;\n}",
        "description": "An outside agent shown on the toolbar's secondary action, drawn by AiButton.",
        "refs": [
          "AgentStatusState"
        ]
      },
      "AppToolbarPrimaryAction": {
        "kind": "interface",
        "definition": "interface AppToolbarPrimaryAction {\n  /** What the action does: the button's label, and its name when the bar folds it to its icon. */\n  label: string;\n  /** Material Symbol name (string) or custom element, leading the label. */\n  icon: string | React.ReactNode;\n  /** Runs the action. */\n  onSelect?: () => void;\n}",
        "description": "The bar's one primary action: a primary Button with a leading icon, last in the row."
      },
      "AppToolbarSecondaryAction": {
        "kind": "interface",
        "definition": "interface AppToolbarSecondaryAction {\n  /** What the action does: the button's label, and its name when the bar folds it to its icon. */\n  label: string;\n  /** Material Symbol name (string) or custom element, leading the label. */\n  icon: string | React.ReactNode;\n  /** Runs the action. */\n  onSelect?: () => void;\n  /** Content the button opens in a Popover below it, padded by the popover as any popover's content is (unlike an icon control's panel, which is a card that draws its own surface). */\n  panel?: React.ReactNode;\n  /** The panel's accessible name, when the button's label is too short to name it. Defaults to `label`. */\n  panelLabel?: string;\n  /**\n   * An agent connected from outside, over MCP for instance, that this action\n   * stands for. Set, the action draws as an AiButton wearing the agent's\n   * `logo` in place of `icon`, with its `state` on the button's ring in the\n   * agent's `ringColor` (AiButton's own props), in both the wide and the\n   * folded form, so the bar shows the outside agent at work beside its own\n   * assistant without reading as it.\n   */\n  agent?: AppToolbarAgent;\n}",
        "description": "The bar's one secondary action: a secondary Button with a leading icon,\nbefore the AI button, for a control the page offers beside its assistant\n(connecting an outside agent, say). With `panel` it opens that panel below\nit, as an icon control's does.",
        "refs": [
          "AppToolbarAgent"
        ]
      },
      "DropdownMenuEntry": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react",
      "ReactNode": "react"
    }
  },
  "area-chart": {
    "types": {
      "AreaSeriesConfig": {
        "kind": "interface",
        "definition": "interface AreaSeriesConfig {\n  /** Key in data for this series */\n  dataKey: string;\n  /** Display name (shown in tooltip and legend) */\n  label: string;\n  /** Area stroke / fill colour — CSS value */\n  color?: string;\n  /** Fill opacity (0–1) */\n  fillOpacity?: number;\n}"
      },
      "ChartActiveHandler": {
        "kind": "type",
        "definition": "type ChartActiveHandler = (\n  datum: Record<string, unknown> | null,\n  index: number | null,\n) => void;",
        "description": "The `onActiveChange` callback of the charts drawn from one `data` array\nover a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row\nof `data` and its index, or `null, null` when no point is active."
      },
      "ChartMarker": {
        "kind": "interface",
        "definition": "interface ChartMarker {\n  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */\n  at: string | number;\n  /** A few words over the line: \"Today\". Left out, the line stands alone. */\n  label?: string;\n}",
        "description": "A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews."
      },
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "artifact-card": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "artifact-panel": {
    "types": {
      "ArtifactPanelView": {
        "kind": "type",
        "definition": "type ArtifactPanelView = 'preview' | 'code';",
        "description": "Which face of the artifact is on stage."
      },
      "CodeBlockProps": {
        "kind": "component-props",
        "component": "CodeBlock",
        "see": "get_component(\"CodeBlock\")"
      },
      "CodeLine": {
        "kind": "type",
        "definition": "type CodeLine = CodeToken[];",
        "description": "One line of highlighted code: its runs, in order, with no newline.",
        "refs": [
          "CodeToken"
        ]
      },
      "CodeToken": {
        "kind": "interface",
        "definition": "interface CodeToken {\n  /** The text of the run, exactly as it appears in the source. */\n  content: string;\n  /** The syntax role, which picks its colour. Leave it out for plain text. */\n  role?: CodeTokenRole;\n}",
        "description": "One run of code text, optionally marked with a syntax role.",
        "refs": [
          "CodeTokenRole"
        ]
      },
      "CodeTokenRole": {
        "kind": "type",
        "definition": "type CodeTokenRole = 'keyword' | 'string' | 'function' | 'constant' | 'comment';",
        "description": "A syntax role a highlighter marks a run of code with. Each is coloured by its `--color-code-*` token."
      }
    },
    "externalTypes": {
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "attachment-drop-zone": {
    "types": {},
    "externalTypes": {
      "File": "typescript",
      "ReactNode": "react"
    }
  },
  "attachment-group": {
    "types": {
      "AttachmentItem": {
        "kind": "interface",
        "definition": "interface AttachmentItem {\n  /** Stable identity, unique within its list. */\n  id: string;\n  /** File name, extension included. */\n  name: string;\n  /** What kind of file it is. */\n  kind: FileKind;\n  /**\n   * Short label on the file's type mark, replacing the one derived from its\n   * kind and extension (`getFileTypeLabel`: \"PDF\", \"DOC\", the extension, or\n   * \"FILE\"), wherever the family draws the mark: the tile, a lone picture's\n   * badge, the viewer and a composer's queue. Set it to localise the mark or\n   * to name a format the derivation does not know.\n   */\n  typeLabel?: string;\n  /** Size in bytes. */\n  size?: number;\n  /** Mime type, when the source reported one. */\n  mimeType?: string;\n  /** Where the file is in its life. */\n  status: AttachmentStatus;\n  /** Upload progress, 0 to 100, while `status` is `uploading`. */\n  progress?: number;\n  /** Why it failed, while `status` is `error`. */\n  error?: string;\n  /** Image that fills the tile: an object URL for a picture, or a\n      host-rendered first page for a document. */\n  previewSrc?: string;\n  /** Alt text for the preview. Defaults to the name. */\n  previewAlt?: string;\n  /** Full-size image for the viewer, when the preview is a thumbnail.\n      Defaults to `previewSrc`. */\n  src?: string;\n  /** The file itself, for the viewer to show a PDF or a text file in place\n      (through DocumentViewer) and for a picture with no `src`. Distinct\n      from `src`, which is always an image. */\n  fileUrl?: string;\n  /** Intrinsic width of the preview, to reserve its shape before it loads. */\n  width?: number;\n  /** Intrinsic height of the preview. */\n  height?: number;\n  /** First lines of a pasted block, drawn as the tile's excerpt. */\n  excerpt?: string;\n}",
        "description": "One attachment as the family passes it around: what a tile draws, what a\ngroup lays out, and what `useAttachments` keeps. Plain data, so it\nserialises and crosses the server boundary; the `File` itself stays with\nwhoever owns the upload.",
        "refs": [
          "AttachmentStatus",
          "FileKind"
        ]
      },
      "AttachmentStatus": {
        "kind": "type",
        "definition": "type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';",
        "description": "Where an attachment is in its life: usable, on its way, failed, or gone."
      },
      "AttachmentTileProps": {
        "kind": "component-props",
        "component": "AttachmentTile",
        "see": "get_component(\"AttachmentTile\")"
      },
      "AttachmentViewerProps": {
        "kind": "component-props",
        "component": "AttachmentViewer",
        "see": "get_component(\"AttachmentViewer\")"
      },
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      }
    },
    "externalTypes": {
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "attachment-tile": {
    "types": {
      "AttachmentStatus": {
        "kind": "type",
        "definition": "type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';",
        "description": "Where an attachment is in its life: usable, on its way, failed, or gone."
      },
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      }
    },
    "externalTypes": {
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react"
    }
  },
  "attachment-viewer": {
    "types": {
      "AttachmentItem": {
        "kind": "interface",
        "definition": "interface AttachmentItem {\n  /** Stable identity, unique within its list. */\n  id: string;\n  /** File name, extension included. */\n  name: string;\n  /** What kind of file it is. */\n  kind: FileKind;\n  /**\n   * Short label on the file's type mark, replacing the one derived from its\n   * kind and extension (`getFileTypeLabel`: \"PDF\", \"DOC\", the extension, or\n   * \"FILE\"), wherever the family draws the mark: the tile, a lone picture's\n   * badge, the viewer and a composer's queue. Set it to localise the mark or\n   * to name a format the derivation does not know.\n   */\n  typeLabel?: string;\n  /** Size in bytes. */\n  size?: number;\n  /** Mime type, when the source reported one. */\n  mimeType?: string;\n  /** Where the file is in its life. */\n  status: AttachmentStatus;\n  /** Upload progress, 0 to 100, while `status` is `uploading`. */\n  progress?: number;\n  /** Why it failed, while `status` is `error`. */\n  error?: string;\n  /** Image that fills the tile: an object URL for a picture, or a\n      host-rendered first page for a document. */\n  previewSrc?: string;\n  /** Alt text for the preview. Defaults to the name. */\n  previewAlt?: string;\n  /** Full-size image for the viewer, when the preview is a thumbnail.\n      Defaults to `previewSrc`. */\n  src?: string;\n  /** The file itself, for the viewer to show a PDF or a text file in place\n      (through DocumentViewer) and for a picture with no `src`. Distinct\n      from `src`, which is always an image. */\n  fileUrl?: string;\n  /** Intrinsic width of the preview, to reserve its shape before it loads. */\n  width?: number;\n  /** Intrinsic height of the preview. */\n  height?: number;\n  /** First lines of a pasted block, drawn as the tile's excerpt. */\n  excerpt?: string;\n}",
        "description": "One attachment as the family passes it around: what a tile draws, what a\ngroup lays out, and what `useAttachments` keeps. Plain data, so it\nserialises and crosses the server boundary; the `File` itself stays with\nwhoever owns the upload.",
        "refs": [
          "AttachmentStatus",
          "FileKind"
        ]
      },
      "AttachmentStatus": {
        "kind": "type",
        "definition": "type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';",
        "description": "Where an attachment is in its life: usable, on its way, failed, or gone."
      },
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "avatar": {
    "types": {
      "AvatarFill": {
        "kind": "type",
        "definition": "type AvatarFill = 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "One of the six avatar fills, by token number (`--color-avatar-bg-*`)."
      }
    },
    "externalTypes": {}
  },
  "avatar-group": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "badge": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "banner": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "bar-chart": {
    "types": {
      "ChartActiveHandler": {
        "kind": "type",
        "definition": "type ChartActiveHandler = (\n  datum: Record<string, unknown> | null,\n  index: number | null,\n) => void;",
        "description": "The `onActiveChange` callback of the charts drawn from one `data` array\nover a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row\nof `data` and its index, or `null, null` when no point is active."
      },
      "ChartMarker": {
        "kind": "interface",
        "definition": "interface ChartMarker {\n  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */\n  at: string | number;\n  /** A few words over the line: \"Today\". Left out, the line stands alone. */\n  label?: string;\n}",
        "description": "A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews."
      },
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "bento-tile": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "bento-tile-art": {
    "types": {
      "BentoTileArtPattern": {
        "kind": "type",
        "definition": "type BentoTileArtPattern = 'dots' | 'lines' | 'rings' | 'grid' | 'waves' | 'rays';",
        "description": "One pattern of the BentoTile art set, listed in the order tiles rotate through them."
      }
    },
    "externalTypes": {}
  },
  "board": {
    "types": {
      "BoardCard": {
        "kind": "interface",
        "definition": "interface BoardCard {\n  /** Names the card in every callback. */\n  id: string;\n  /** The column the card stands in. */\n  columnId: string;\n  /** What the card is: its one strong line, and the name its controls are announced with. */\n  title: string;\n  /** The quiet line over the title: where the card belongs, such as a customer or a parent item. */\n  context?: React.ReactNode;\n  /** Who is on it, at the end of the first line: an AvatarGroup or an Avatar at its small size. */\n  people?: React.ReactNode;\n  /** A row of small marks under the context, normally Badges. */\n  tags?: React.ReactNode;\n  /** The quiet last line, such as a date. */\n  meta?: React.ReactNode;\n  /** Where the card leads, which makes the whole card a link. Wins over the board's `onCardOpen`. */\n  href?: string;\n  /** The card's own menu entries, listed above Move to. */\n  menu?: DropdownMenuEntry[];\n  /** Holds the card where it is: no drag, no Alt with the arrow keys and no Move to. It still opens, and plain arrows still walk to and from it. */\n  locked?: boolean;\n}",
        "description": "One card of a board. Only the title is needed; each slot left out takes no room.",
        "refs": [
          "DropdownMenuEntry"
        ]
      },
      "BoardColumn": {
        "kind": "interface",
        "definition": "interface BoardColumn {\n  /** Names the column in a card's `columnId` and in every callback. */\n  id: string;\n  /** The column's heading. */\n  label: string;\n  /** The most cards the column should hold, shown beside its count (\"3 / 4\"). A column over it says so; nothing is refused. */\n  limit?: number;\n  /** The column's own menu, opened from its header. */\n  menu?: DropdownMenuEntry[];\n  /** Whether the header offers the add button when the board has `onCardAdd`. True unless set. */\n  canAdd?: boolean;\n  /** What an empty column says, in place of the board's `emptyLabel`. */\n  emptyLabel?: string;\n}",
        "description": "One column of a board.",
        "refs": [
          "DropdownMenuEntry"
        ]
      },
      "BoardMove": {
        "kind": "interface",
        "definition": "interface BoardMove {\n  /** The card moved. */\n  cardId: string;\n  /** The column it stood in. */\n  from: string;\n  /** The column it should stand in. */\n  to: string;\n  /** Its place among the other cards of that column, from 0. The column's end, unless the board is `reorderable`. */\n  index: number;\n}",
        "description": "A move a person asked for."
      },
      "DropdownMenuEntry": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "bottom-nav": {
    "types": {
      "BottomNavItem": {
        "kind": "interface",
        "definition": "interface BottomNavItem {\n  /** Unique key for this destination */\n  key: string;\n  /** Display label, always shown under the icon */\n  label: string;\n  /** Icon — Material Symbol name (string, drawn filled when selected) or custom element (ReactNode) */\n  icon: string | React.ReactNode;\n  /** Renders the destination as a real link to this URL instead of a button */\n  href?: string;\n  /** Click handler — also fires on a link destination, so a consumer can route client-side */\n  onClick?: () => void;\n  /** Count on the icon's corner; `true` shows a dot with no number */\n  badge?: number | string | true;\n}"
      },
      "BottomNavSearch": {
        "kind": "interface",
        "definition": "interface BottomNavSearch {\n  /** The button's accessible name on iOS, and its visible tab label on the other platforms */\n  label: string;\n  /**\n   * Icon — Material Symbol name (string) or custom element (ReactNode).\n   * Defaults to `search`; set it when the set-apart slot launches something\n   * else, such as an assistant.\n   */\n  icon?: string | React.ReactNode;\n  /** Click handler */\n  onClick?: () => void;\n  /** Renders the button as a link to this URL instead */\n  href?: string;\n}"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "breadcrumb": {
    "types": {
      "BreadcrumbItem": {
        "kind": "interface",
        "definition": "interface BreadcrumbItem {\n  /** Display label */\n  label: string;\n  /** Link href — omit for the current / last item */\n  href?: string;\n  /**\n   * A mark before the label: a Material Symbol by name, or a node such as a\n   * company's logo, an `Icon` at size `500`. Decorative. With\n   * `overflow=\"collapse\"` the first level keeps its icon when its label no\n   * longer fits, so where the trail starts is always in view.\n   */\n  icon?: string | React.ReactNode;\n}"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "button": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "button-group": {
    "types": {
      "ButtonProps": {
        "kind": "component-props",
        "component": "Button",
        "see": "get_component(\"Button\")"
      }
    },
    "externalTypes": {
      "Array": "typescript"
    }
  },
  "card": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "card-stack": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "carousel": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "chat-header": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "chat-marker": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "chat-message": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "chat-thread": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "checkbox": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "checklist": {
    "types": {
      "ChecklistItem": {
        "kind": "interface",
        "definition": "interface ChecklistItem {\n  /** A stable id, which `values` holds while the task is done. */\n  id: string;\n  /** What the task is (\"Invite your team\"). */\n  label: string;\n  /** A line under the label on what doing it involves. */\n  description?: string;\n  /** Who the task is with: a name, and an image for their avatar. */\n  owner?: { name: string; src?: string };\n  /** A control at the end of the row that does the task or opens it, such as a compact Button or a Link. */\n  action?: React.ReactNode;\n  /** Holds the task as it is: it cannot be ticked or unticked. */\n  disabled?: boolean;\n}",
        "description": "One task on a checklist."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "chip": {
    "types": {},
    "externalTypes": {
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react",
      "ReactNode": "react"
    }
  },
  "code-block": {
    "types": {
      "CodeBlockTab": {
        "kind": "interface",
        "definition": "interface CodeBlockTab {\n  /** Unique value; also the value a `syncKey` shares between blocks. */\n  value: string;\n  /** Tab label, e.g. \"pnpm\". */\n  label: string;\n  /** The snippet, as a plain string. Copied as is. */\n  code: string;\n  /** The snippet highlighted, as returned by `highlight()` from `rift-ds/code/highlight`. */\n  lines?: CodeLine[];\n}",
        "description": "One snippet in a tabbed CodeBlock.",
        "refs": [
          "CodeLine"
        ]
      },
      "CodeLine": {
        "kind": "type",
        "definition": "type CodeLine = CodeToken[];",
        "description": "One line of highlighted code: its runs, in order, with no newline.",
        "refs": [
          "CodeToken"
        ]
      },
      "CodeToken": {
        "kind": "interface",
        "definition": "interface CodeToken {\n  /** The text of the run, exactly as it appears in the source. */\n  content: string;\n  /** The syntax role, which picks its colour. Leave it out for plain text. */\n  role?: CodeTokenRole;\n}",
        "description": "One run of code text, optionally marked with a syntax role.",
        "refs": [
          "CodeTokenRole"
        ]
      },
      "CodeTokenRole": {
        "kind": "type",
        "definition": "type CodeTokenRole = 'keyword' | 'string' | 'function' | 'constant' | 'comment';",
        "description": "A syntax role a highlighter marks a run of code with. Each is coloured by its `--color-code-*` token."
      }
    },
    "externalTypes": {}
  },
  "code-diff": {
    "types": {
      "CodeDiffChangeLabels": {
        "kind": "interface",
        "definition": "interface CodeDiffChangeLabels {\n  /** Announced before an added line */\n  added: string;\n  /** Announced before a removed line */\n  removed: string;\n}",
        "description": "The visually hidden text announced before a changed line, per change type."
      }
    },
    "externalTypes": {
      "Partial": "typescript"
    }
  },
  "combo-chart": {
    "types": {
      "ChartActiveHandler": {
        "kind": "type",
        "definition": "type ChartActiveHandler = (\n  datum: Record<string, unknown> | null,\n  index: number | null,\n) => void;",
        "description": "The `onActiveChange` callback of the charts drawn from one `data` array\nover a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row\nof `data` and its index, or `null, null` when no point is active."
      },
      "ChartMarker": {
        "kind": "interface",
        "definition": "interface ChartMarker {\n  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */\n  at: string | number;\n  /** A few words over the line: \"Today\". Left out, the line stands alone. */\n  label?: string;\n}",
        "description": "A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews."
      },
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "combobox": {
    "types": {
      "ComboboxOption": {
        "kind": "interface",
        "definition": "interface ComboboxOption {\n  /** Display label — also the text matched when filtering */\n  label: string;\n  /** Option value */\n  value: string;\n  /** Optional secondary line shown under the label */\n  description?: string;\n  /**\n   * Mark drawn before the label in the option row: a Material Symbol name\n   * (string) or a custom element (ReactNode) such as an Avatar or a logo.\n   */\n  icon?: string | React.ReactNode;\n  /**\n   * Content at the end of the option row, before the chosen mark: a balance,\n   * a count, a Badge. Shown in the row only, never in the field.\n   */\n  trailing?: React.ReactNode;\n  /** Whether this option is disabled */\n  disabled?: boolean;\n}"
      },
      "ComboboxOptionGroup": {
        "kind": "interface",
        "definition": "interface ComboboxOptionGroup {\n  /** Group heading */\n  label: string;\n  /** Options within the group */\n  options: ComboboxOption[];\n}",
        "refs": [
          "ComboboxOption"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "command-palette": {
    "types": {
      "CommandPaletteCommand": {
        "kind": "interface",
        "definition": "interface CommandPaletteCommand {\n  /** Stable identifier */\n  id: string;\n  /** Display label — the primary text matched when filtering */\n  label: string;\n  /** Optional secondary line under the label */\n  description?: string;\n  /** Optional icon — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n  /** Keyboard shortcut shown on the right as literal keycaps, e.g. ['⌘', 'P']. `keys` draws it for the visitor's platform instead. */\n  shortcut?: string[];\n  /** Keyboard shortcut shown on the right in the shortcut grammar (`mod+p`), drawn in the platform's legends: ⌘ P on a Mac, Ctrl P elsewhere. Display only: bind the action itself with `useShortcut`. Wins over `shortcut`. */\n  keys?: Shortcut;\n  /** Custom node at the row's right edge, after any `shortcut` — a badge or affordance the keycap slot can't express. It renders inside the option row, so keep it non-interactive: a focusable element here would nest controls. */\n  trailing?: React.ReactNode;\n  /** Extra terms that should match this command when filtering */\n  keywords?: string[];\n  /** Whether the command is disabled */\n  disabled?: boolean;\n  /** Marks a dangerous or irreversible command (delete, remove…): the row takes the danger colour, the same as a destructive DropdownMenu item */\n  destructive?: boolean;\n  /** Called when this command is chosen */\n  onSelect?: () => void;\n}",
        "refs": [
          "Shortcut"
        ]
      },
      "CommandPaletteGroup": {
        "kind": "interface",
        "definition": "interface CommandPaletteGroup {\n  /** Group heading */\n  label: string;\n  /** Commands within the group */\n  commands: CommandPaletteCommand[];\n}",
        "refs": [
          "CommandPaletteCommand"
        ]
      },
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "command-palette-trigger": {
    "types": {
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "composer": {
    "types": {
      "AttachmentItem": {
        "kind": "interface",
        "definition": "interface AttachmentItem {\n  /** Stable identity, unique within its list. */\n  id: string;\n  /** File name, extension included. */\n  name: string;\n  /** What kind of file it is. */\n  kind: FileKind;\n  /**\n   * Short label on the file's type mark, replacing the one derived from its\n   * kind and extension (`getFileTypeLabel`: \"PDF\", \"DOC\", the extension, or\n   * \"FILE\"), wherever the family draws the mark: the tile, a lone picture's\n   * badge, the viewer and a composer's queue. Set it to localise the mark or\n   * to name a format the derivation does not know.\n   */\n  typeLabel?: string;\n  /** Size in bytes. */\n  size?: number;\n  /** Mime type, when the source reported one. */\n  mimeType?: string;\n  /** Where the file is in its life. */\n  status: AttachmentStatus;\n  /** Upload progress, 0 to 100, while `status` is `uploading`. */\n  progress?: number;\n  /** Why it failed, while `status` is `error`. */\n  error?: string;\n  /** Image that fills the tile: an object URL for a picture, or a\n      host-rendered first page for a document. */\n  previewSrc?: string;\n  /** Alt text for the preview. Defaults to the name. */\n  previewAlt?: string;\n  /** Full-size image for the viewer, when the preview is a thumbnail.\n      Defaults to `previewSrc`. */\n  src?: string;\n  /** The file itself, for the viewer to show a PDF or a text file in place\n      (through DocumentViewer) and for a picture with no `src`. Distinct\n      from `src`, which is always an image. */\n  fileUrl?: string;\n  /** Intrinsic width of the preview, to reserve its shape before it loads. */\n  width?: number;\n  /** Intrinsic height of the preview. */\n  height?: number;\n  /** First lines of a pasted block, drawn as the tile's excerpt. */\n  excerpt?: string;\n}",
        "description": "One attachment as the family passes it around: what a tile draws, what a\ngroup lays out, and what `useAttachments` keeps. Plain data, so it\nserialises and crosses the server boundary; the `File` itself stays with\nwhoever owns the upload.",
        "refs": [
          "AttachmentStatus",
          "FileKind"
        ]
      },
      "AttachmentStatus": {
        "kind": "type",
        "definition": "type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';",
        "description": "Where an attachment is in its life: usable, on its way, failed, or gone."
      },
      "AttachmentTileProps": {
        "kind": "component-props",
        "component": "AttachmentTile",
        "see": "get_component(\"AttachmentTile\")"
      },
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      },
      "MentionItem": {
        "kind": "type",
        "definition": "type MentionItem = {\n  /** Stable identity, unique within its source. */\n  id: string;\n  /** The name shown in the menu and written after the trigger. */\n  label: string;\n  /** A quieter second phrase on the row: a role, a path. */\n  description?: string;\n  /** Leading mark, decorative: a Material Symbol name or any node. */\n  icon?: string | React.ReactNode;\n  /** Extra words the filter matches. */\n  keywords?: string[];\n  /** Listed but not choosable. */\n  disabled?: boolean;\n};",
        "description": "One thing a person can reference: a teammate, a file, a skill."
      },
      "MentionSource": {
        "kind": "type",
        "definition": "type MentionSource = {\n  /** The single character that opens this source. */\n  trigger: string;\n  /** The items it offers. */\n  items: MentionItem[];\n  /** Finds items for what is typed, spaces included, when `items` would be too long. */\n  search?: (query: string) => MentionItem[];\n  /** Reads an unlisted item off the start of a text. */\n  match?: (text: string) => MentionItem | null | undefined;\n  /** Accessible name for this source's menu. */\n  label?: string;\n  /** A Composer button opening this list with a search; `icon` defaults to the trigger, `label` to the source's. */\n  button?: { icon?: string | React.ReactNode; label?: string };\n};",
        "description": "Everything one trigger character opens: `@` for entities, `/` for skills.",
        "refs": [
          "MentionItem"
        ]
      }
    },
    "externalTypes": {
      "File": "typescript",
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "contact-card": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "context-menu": {
    "types": {
      "DropdownMenuEntry": {
        "kind": "type",
        "definition": "type DropdownMenuEntry =\n  | DropdownMenuItem\n  | DropdownMenuSeparator\n  | DropdownMenuGroup;",
        "refs": [
          "DropdownMenuGroup",
          "DropdownMenuItem",
          "DropdownMenuSeparator"
        ]
      },
      "DropdownMenuGroup": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuItem": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuSeparator": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "contribution-graph": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ContributionDay": {
        "kind": "interface",
        "definition": "interface ContributionDay {\n  /** ISO date string, e.g. \"2026-07-08\" */\n  date: string;\n  /** Number of contributions on this day */\n  count: number;\n  /** Intensity level 0 (none) to 4 (most) — drives the cell colour */\n  level: 0 | 1 | 2 | 3 | 4;\n}"
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "Date": "typescript",
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "currency-input": {
    "types": {
      "DecimalString": {
        "kind": "type",
        "definition": "type DecimalString = string;",
        "description": "A decimal amount written with an optional leading minus, digits and an optional `.` fraction: `\"1234.50\"`, `\"-0.07\"`."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "data-table": {
    "types": {
      "Aggregate": {
        "kind": "type",
        "definition": "type Aggregate = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'countDistinct' | 'range';",
        "description": "The calculations a column's `aggregate` can name."
      },
      "CellEditorKind": {
        "kind": "type",
        "definition": "type CellEditorKind =\n  | 'text'\n  | 'textarea'\n  | 'number'\n  | 'currency'\n  | 'duration'\n  | 'select'\n  | 'multiselect'\n  | 'combobox'\n  | 'tags'\n  | 'date'\n  | 'time'\n  | 'checkbox'\n  | 'switch';",
        "description": "The editor kinds a column can name, each one of the library's fields."
      },
      "CellValue": {
        "kind": "type",
        "definition": "type CellValue = string | number | boolean | string[] | null | undefined;",
        "description": "Any value a cell can hold."
      },
      "ColumnFormat": {
        "kind": "interface",
        "definition": "interface ColumnFormat {\n  /** BCP 47 locale for numbers, money and dates. Defaults to the table's `locale` (else the nearest LocaleProvider's, else `en-US`), never the browser's, so the server and the browser agree. */\n  locale?: string;\n  /** ISO 4217 code for a `currency` column. Defaults to `USD`. */\n  currency?: string;\n  /** Digits after the point for `number`, `currency` and `progress`. Defaults to the currency's own minor units for money (two for USD, none for JPY), none for progress, and up to two for a number. */\n  fractionDigits?: number;\n  /** How a `date` column reads: `short` (11/04/26), `medium` (Nov 4, 2026), `long` (November 4, 2026) or `relative` (in 3 days). Defaults to `medium`; the full date shows on hover either way. */\n  date?: 'short' | 'medium' | 'long' | 'relative';\n}",
        "description": "How a typed column formats its values."
      },
      "ColumnType": {
        "kind": "type",
        "definition": "type ColumnType =\n  | 'text'\n  | 'number'\n  | 'currency'\n  | 'duration'\n  | 'date'\n  | 'status'\n  | 'person'\n  | 'tags'\n  | 'progress'\n  | 'checkbox'\n  | 'link';",
        "description": "The types a column can be."
      },
      "DataTableAggregate": {
        "kind": "type",
        "definition": "type DataTableAggregate = Aggregate;",
        "description": "The calculations a column's `aggregate` can name.",
        "refs": [
          "Aggregate"
        ]
      },
      "DataTableCellEdit": {
        "kind": "interface",
        "definition": "interface DataTableCellEdit<R extends DataTableRow = DataTableRow> {\n  /** The row, as it was before the edit. */\n  row: R;\n  /** The column's key. */\n  key: string;\n  /** The new value. */\n  value: DataTableValue;\n  /** The value before the edit. */\n  previous: DataTableValue;\n}",
        "description": "One saved cell, as `onCellEdit` hears it.",
        "refs": [
          "DataTableRow",
          "DataTableValue"
        ]
      },
      "DataTableCellText": {
        "kind": "type",
        "definition": "type DataTableCellText = 'wrap' | 'nowrap' | 'truncate' | 'lines-2';",
        "description": "How a cell's text fits its width: `wrap` breaks onto as many lines as it\nneeds; `nowrap` stays on one line and runs on; `truncate` stays on one\nline and ends in an ellipsis, with the full text as the cell's tooltip;\n`lines-2` wraps onto two lines at most, then ends in an ellipsis."
      },
      "DataTableColumn": {
        "kind": "interface",
        "definition": "interface DataTableColumn<R extends DataTableRow = DataTableRow> {\n  /** Unique column identifier, used as the key into each row's values. */\n  key: string;\n  /** Header label displayed in the column header. */\n  header: React.ReactNode;\n  /** What the column means, in one short sentence: an info button beside its header, or beside its label on a stacked card, shows it in a tooltip on hover and focus. */\n  help?: string;\n  /** Whether clicking this header sorts by the column. */\n  sortable?: boolean;\n  /**\n   * The column's width, as any CSS width: `'200px'`, `'12rem'`, `'30%'`,\n   * `'auto'`. A table with a resizable or pinned column works in pixels: a\n   * pixel or rem width is taken as written, and any other value is laid out\n   * by the browser once and measured, so a percentage holds the share it had\n   * on that first layout. Either way the column is never narrower than its\n   * header's controls need (`minWidth` sets that floor yourself).\n   */\n  width?: string;\n  /** Text alignment for cells in this column. `start` and `end` follow the reading direction (a typed column defaults to its type's: `end` for numbers, money and progress, `start` for text); `left` and `right` are screen sides. */\n  align?: 'start' | 'center' | 'end' | 'left' | 'right';\n  /** Render the cell for a row; defaults to the row's raw value for this key. */\n  render?: (row: R) => React.ReactNode;\n  /**\n   * Derives the column's value from the row's other values, such as a line's\n   * total from its quantity and unit price (`(values) => Number(values.quantity) * Number(values.price)`).\n   * The table reads it wherever it reads a value, so it sorts, filters, totals\n   * and groups, and it follows an edit to the cells it reads as the edit is\n   * made. A computed column is never editable.\n   */\n  compute?: (values: R['values']) => DataTableValue;\n  /** Whether this column names each row: its cells render as row headers, and its value names the row's checkbox (\"Select Ada Lovelace\"). One column per table. */\n  rowHeader?: boolean;\n  /** Narrowest width a resize can reach, in pixels. Defaults to what the header needs (its padding, two letters of label, and its sort glyph and menu button) or, for an editable column, its editor, whichever is wider. */\n  minWidth?: number;\n  /** Widest width a resize can reach, in pixels. */\n  maxWidth?: number;\n  /** Starts the column pinned to the start or end edge (logical, so right-to-left correct), where it stays while the rest scroll sideways. */\n  pin?: 'start' | 'end';\n  /** Whether this column can be resized. Defaults to the table's `resizableColumns`. */\n  resizable?: boolean;\n  /** Whether this column can be moved. Defaults to the table's `reorderableColumns`. */\n  reorderable?: boolean;\n  /** Whether this column can be hidden from its header menu. Defaults to true. */\n  hideable?: boolean;\n  /** Starts the column hidden, seeding `defaultHiddenColumns`. */\n  defaultHidden?: boolean;\n  /** Holds the column where it is: it cannot be resized, moved, hidden or unpinned, whatever the table allows. The row header is the usual one. */\n  locked?: boolean;\n  /** How this column's cell text fits. Defaults to the table's `cellText`. */\n  cellText?: DataTableCellText;\n  /**\n   * Makes the column's cells editable, with one of the library's fields\n   * (`text`, `textarea`, `number`, `currency`, `duration`, `select`,\n   * `multiselect`, `combobox`, `tags`, `date`, `time`, `checkbox`, `switch`)\n   * or a function that renders\n   * your own editor. A cell reads as text until it is edited; `checkbox` and\n   * `switch` are live controls in the cell, saved as they toggle.\n   */\n  editor?: DataTableEditorKind | ((context: DataTableEditorContext<R>) => React.ReactNode);\n  /** The choices of a `select`, `multiselect` or `combobox` editor. A cell shows the chosen option's label. */\n  options?: DataTableOption[];\n  /** Checks a new value before it is saved: return the message to show, or nothing when it passes. An error keeps the editor open. */\n  validate?: (value: DataTableValue, row: R) => string | null | undefined;\n  /** Whether a row's cell in this column can be edited, given the row. Defaults to true when the column has an `editor`. */\n  editable?: boolean | ((row: R) => boolean);\n  /** Whether the column can be filtered, from its header menu or a TableToolbar. Defaults to true. */\n  filterable?: boolean;\n  /**\n   * What the column holds, which sets everything the column does not set\n   * itself: how a cell is drawn (`render` still wins), its alignment, its\n   * sort, its filter's conditions, and the editor it opens when `editable`\n   * is set. `text`, `number`, `currency` (a number or a decimal string,\n   * edited in a CurrencyInput), `duration` (whole minutes, read and written\n   * as `1:30`), `date` (a `YYYY-MM-DD` value),\n   * `status` (a Badge in the option's `status` role, sorted in the options'\n   * order), `person` (an Avatar and the name, or a stack for a list),\n   * `tags` (a list, the first two shown), `progress` (0 to 100),\n   * `checkbox` (a check, or a live checkbox when editable) and `link` (a\n   * URL, shown without its scheme). An untyped column reads as text and\n   * filters by what its values look like.\n   */\n  type?: DataTableColumnType;\n  /** How a typed column formats its values: the locale, the currency, the digits after the point, the date style. */\n  format?: DataTableColumnFormat;\n  /** Whether the table can be grouped by this column, from its header menu or a TableToolbar. Defaults to false. */\n  groupable?: boolean;\n  /**\n   * The order this column's groups take, as the values they gather by\n   * (`['Revenue', 'Cost of sales', 'Expenses']`): the groups listed come\n   * first, in this order whichever way the column sorts, and any others\n   * follow in the column's own order. A `status` column already groups in\n   * its options' order.\n   */\n  groupOrder?: string[];\n  /**\n   * The calculation a group row shows in this column, and the totals\n   * footer's starting pick: `sum`, `avg`, `min`, `max`, `count`,\n   * `countDistinct` or `range`, formatted through the column's type, or a\n   * function of the column's values returning what to show.\n   */\n  aggregate?: DataTableAggregate | ((values: DataTableValue[], rows: R[]) => React.ReactNode);\n}",
        "refs": [
          "DataTableAggregate",
          "DataTableCellText",
          "DataTableColumnFormat",
          "DataTableColumnType",
          "DataTableEditorContext",
          "DataTableEditorKind",
          "DataTableOption",
          "DataTableRow",
          "DataTableValue"
        ]
      },
      "DataTableColumnFormat": {
        "kind": "type",
        "definition": "type DataTableColumnFormat = ColumnFormat;",
        "description": "How a typed column formats its values.",
        "refs": [
          "ColumnFormat"
        ]
      },
      "DataTableColumnLabels": {
        "kind": "interface",
        "definition": "interface DataTableColumnLabels {\n  /** Accessible name of a column's menu button, given the header text. */\n  menu: (header: string) => string;\n  /** Name of the info button a column with `help` shows. */\n  help: (header: string) => string;\n  /** Menu item: sort the column ascending. */\n  sortAscending: string;\n  /** Menu item: sort the column descending. */\n  sortDescending: string;\n  /** Menu item: clear the sort. */\n  clearSort: string;\n  /** Menu item, with `multiSort`: add the column after the current sorts. */\n  addToSort: string;\n  /** Menu item, with several sorts: take the column out of the sort and keep the others. */\n  removeFromSort: string;\n  /** Menu item: pin the column to the start edge. */\n  pinStart: string;\n  /** Menu item: pin the column to the end edge. */\n  pinEnd: string;\n  /** Menu item: unpin the column. */\n  unpin: string;\n  /** Menu item: move the column one place towards the start. */\n  moveLeft: string;\n  /** Menu item: move the column one place towards the end. */\n  moveRight: string;\n  /** Menu item: hide the column. */\n  hide: string;\n  /** Menu item: fit the column to its widest visible content. */\n  fit: string;\n  /** Menu item: put the column back to its starting width. */\n  resetWidth: string;\n  /** Accessible name of a row's move grip, given the row's name. */\n  rowGrip: (rowName: string) => string;\n  /** Accessible name of the move-grip column header. */\n  rowGripColumn: string;\n  /** The hidden header of the details column. */\n  detailsColumn: string;\n  /** A row's details toggle, given the row's name and whether its details are showing. */\n  toggleDetails: (rowName: string, expanded: boolean) => string;\n  /** Accessible name of the actions column header. */\n  actionsColumn: string;\n  /** Accessible name of a row's More menu button, given the row's name. */\n  moreActions: (rowName: string) => string;\n  /** Accessible name of a row's inline action button, given the action's label and the row's name, so each reads apart from the same action on other rows. Its tooltip stays the action's label. */\n  rowAction: (actionLabel: string, rowName: string) => string;\n  /** Announced after a column moves, given its header, its new position and the column count. */\n  movedColumn: (header: string, position: number, count: number) => string;\n  /** Announced after a row moves, given its name, its new position and the row count. */\n  movedRow: (rowName: string, position: number, count: number) => string;\n  /** Announced after a column is pinned, given its header and the edge. */\n  pinnedColumn: (header: string, edge: 'start' | 'end') => string;\n  /** Announced after a column is unpinned, given its header. */\n  unpinnedColumn: (header: string) => string;\n  /** Announced after a column is hidden, given its header. */\n  hiddenColumn: (header: string) => string;\n  /** Announced after a column is resized, given its header and the new width in pixels. */\n  resizedColumn: (header: string, width: number) => string;\n  /** Accessible name of a cell's editor, given the column's header and the row's name. */\n  editField: (header: string, rowName: string) => string;\n  /** Accessible name of a cell's hover edit button, in cell mode, given the column's header and the row's name. */\n  editCell: (header: string, rowName: string) => string;\n  /** How a `checkbox` column's checked cell is read. */\n  checkedValue: string;\n  /** How a `checkbox` column's unchecked cell is read. */\n  uncheckedValue: string;\n  /** The count a `tags` cell shows for the tags it folds away, given how many. */\n  moreValues: (count: number) => string;\n  /** Menu item: group the table by the column. */\n  groupBy: string;\n  /** Menu item: stop grouping, on the grouped column. */\n  ungroup: string;\n  /** A group row's toggle, given the group's value, its row count and whether it is open. */\n  groupToggle: (value: string, count: number, expanded: boolean) => string;\n  /** A group row's row count, given how many. */\n  groupCount: (count: number) => string;\n  /** The group of rows with no value in the grouped column. */\n  emptyGroup: string;\n  /** Selects every row in a group, given the group's value. */\n  selectGroup: (value: string) => string;\n  /** The totals footer's prompt on a column with no calculation picked. */\n  calculate: string;\n  /** The totals footer's menu button, given the column's header. */\n  totalsMenu: (header: string) => string;\n  /** A picked footer cell's name, given the column's header, the calculation and its result, so it says which column it totals. */\n  totalsValue: (header: string, calculation: string, value: string) => string;\n  /** Each calculation's name, as the footer's menu and its caption read it. */\n  totals: Record<DataTableTotal, string>;\n  /** The word that leads a totals row whose cells all use one calculation, at the row's start, when its first column totals nothing itself: \"Total\" for a sum, else the calculation's name. */\n  totalsLead: (calculation: DataTableTotal, name: string) => string;\n  /** Accessible name of a row's Edit button, with `editMode=\"row\"`, given the row's name. */\n  editRow: (rowName: string) => string;\n  /** Accessible name of a row's Save button while it edits, given the row's name. */\n  saveRow: (rowName: string) => string;\n  /** Accessible name of a row's Cancel button while it edits, given the row's name. */\n  cancelRow: (rowName: string) => string;\n  /** Announced, assertively, when a save fails and the value rolls back, given the column's header and the row's name. */\n  saveFailed: (header: string, rowName: string) => string;\n  /** The message a `duration` editor shows when what was typed is not a duration, given the column's header. */\n  invalidDuration: (header: string) => string;\n}",
        "refs": [
          "DataTableTotal"
        ]
      },
      "DataTableColumnPinning": {
        "kind": "interface",
        "definition": "interface DataTableColumnPinning {\n  /** Keys pinned to the start edge, outermost first. */\n  start?: string[];\n  /** Keys pinned to the end edge, outermost first. */\n  end?: string[];\n}",
        "description": "Columns pinned to either edge, by column key, in order from that edge."
      },
      "DataTableColumnType": {
        "kind": "type",
        "definition": "type DataTableColumnType = ColumnType;",
        "description": "The types a column can be; see `DataTableColumn.type`.",
        "refs": [
          "ColumnType"
        ]
      },
      "DataTableEditorContext": {
        "kind": "interface",
        "definition": "interface DataTableEditorContext<R extends DataTableRow = DataTableRow> {\n  /** The draft value. */\n  value: DataTableValue;\n  /** Changes the draft. */\n  setValue: (value: DataTableValue) => void;\n  /** Saves the draft, or the value given. */\n  commit: (value?: DataTableValue) => void;\n  /** Ends the edit without saving. */\n  cancel: () => void;\n  /** The row being edited. */\n  row: R;\n  /** The size to draw the editor at: always `compact`, the size every built-in editor takes, whatever the table's density. */\n  size: 'default' | 'compact';\n  /** The editor's accessible name. */\n  label: string;\n  /** The validation message, when the draft does not pass. */\n  error?: string;\n}",
        "description": "What a custom editor is handed.",
        "refs": [
          "DataTableRow",
          "DataTableValue"
        ]
      },
      "DataTableEditorKind": {
        "kind": "type",
        "definition": "type DataTableEditorKind = CellEditorKind;",
        "description": "The editor kinds a column's `editor` can name, each composed from the library's own field.",
        "refs": [
          "CellEditorKind"
        ]
      },
      "DataTableFilter": {
        "kind": "type",
        "definition": "type DataTableFilter = Filter;",
        "description": "One filter condition on one column, as the table and TableToolbar share it.",
        "refs": [
          "Filter"
        ]
      },
      "DataTableFilterLabels": {
        "kind": "type",
        "definition": "type DataTableFilterLabels = FilterLabels;",
        "description": "Every word a filter shows or announces, each defaulting to English.",
        "refs": [
          "FilterLabels"
        ]
      },
      "DataTableLoadLabels": {
        "kind": "interface",
        "definition": "interface DataTableLoadLabels {\n  /** The skeleton rows' name, and the refetch line's. */\n  loading: string;\n  /** The loading row that ends the rows while `hasMore` fetches the next batch. */\n  loadingMore: string;\n  /** The title of a failed load, in the error state and the Banner. */\n  errorTitle: string;\n  /** The button that calls `onRetry`. */\n  retry: string;\n}",
        "description": "Every word the table shows while rows load or fail to, each defaulting to English."
      },
      "DataTableOption": {
        "kind": "interface",
        "definition": "interface DataTableOption {\n  /** The value stored in the row. */\n  value: string;\n  /** What the cell and the list show. */\n  label: string;\n  /** For a `status` column, the status role its Badge takes. Defaults to `neutral`. */\n  status?: StatusRole;\n  /** A mark beside the label: before it in the cell, its group's row and a select editor, after it in the filter's list, whose rows start with a checkbox. A Material Symbol by name, or a node such as a company's logo or an `Icon` at size `500`. Decorative: the label names it. */\n  icon?: string | React.ReactNode;\n}",
        "description": "One choice of a `select`, `multiselect` or `combobox` editor.",
        "refs": [
          "StatusRole"
        ]
      },
      "DataTableRow": {
        "kind": "interface",
        "definition": "interface DataTableRow {\n  /** Unique row identifier. */\n  id: string;\n  /** Raw values keyed by column key — used for sorting, searching, and default rendering. */\n  values: Record<string, DataTableValue>;\n}",
        "refs": [
          "DataTableValue"
        ]
      },
      "DataTableRowAction": {
        "kind": "interface",
        "definition": "interface DataTableRowAction {\n  /** Stable id for the action. */\n  id: string;\n  /** What the action does, as its accessible name and its tooltip or menu label. */\n  label: string;\n  /** Material Symbol name (string) or custom element. */\n  icon?: React.ReactNode;\n  /** Runs the action. */\n  onSelect: () => void;\n  /** Shows the action as its own button rather than in the More menu. Defaults to false. */\n  inline?: boolean;\n  /** Marks a dangerous or irreversible action, drawn in the destructive colour in the menu. */\n  destructive?: boolean;\n  /** Whether the action is unavailable for this row. */\n  disabled?: boolean;\n}",
        "description": "One action a row offers in its actions column."
      },
      "DataTableRowEdit": {
        "kind": "interface",
        "definition": "interface DataTableRowEdit<R extends DataTableRow = DataTableRow> {\n  /** The row, as it was before the edit. */\n  row: R;\n  /** The changed values, by column key. */\n  values: Record<string, DataTableValue>;\n  /** The changed columns' values before the edit. */\n  previous: Record<string, DataTableValue>;\n}",
        "description": "One saved row, as `onRowEdit` hears it.",
        "refs": [
          "DataTableRow",
          "DataTableValue"
        ]
      },
      "DataTableSort": {
        "kind": "interface",
        "definition": "interface DataTableSort {\n  /** The column being sorted. */\n  key: string;\n  /** Sort direction. */\n  direction: 'asc' | 'desc';\n}"
      },
      "DataTableTotal": {
        "kind": "type",
        "definition": "type DataTableTotal = Total;",
        "description": "Every calculation the totals footer offers, `none` included.",
        "refs": [
          "Total"
        ]
      },
      "DataTableValue": {
        "kind": "type",
        "definition": "type DataTableValue = CellValue;",
        "description": "Any value a cell can hold.",
        "refs": [
          "CellValue"
        ]
      },
      "DataTableView": {
        "kind": "type",
        "definition": "type DataTableView = TableView;",
        "description": "One saved setup of a table: its sorts, filters, search, columns, pinning, widths, grouping, density and page size. Selection, the page and open details are the session, never part of a view.",
        "refs": [
          "TableView"
        ]
      },
      "EmptyStateProps": {
        "kind": "component-props",
        "component": "EmptyState",
        "see": "get_component(\"EmptyState\")"
      },
      "Filter": {
        "kind": "interface",
        "definition": "interface Filter {\n  /** Stable id, so a chip and its editor keep their place while the value changes. */\n  id: string;\n  /** The column's key. */\n  column: string;\n  /** How the value is compared. */\n  operator: FilterOperator;\n  /** What it is compared with; missing until it is picked. */\n  value?: FilterValue;\n}",
        "description": "One condition on one column.",
        "refs": [
          "FilterOperator",
          "FilterValue"
        ]
      },
      "FilterLabels": {
        "kind": "interface",
        "definition": "interface FilterLabels {\n  /** An operator as a chip and the operator menu read it. */\n  operators: Record<FilterOperator, string>;\n  /** The toolbar's button that adds a filter. */\n  addFilter: string;\n  /** The editor's name, given the column's header. */\n  editor: (header: string) => string;\n  /** The operator field's name. */\n  operatorField: string;\n  /** The value field's name, given the column's header. */\n  valueField: (header: string) => string;\n  /** The first value of a `between`. */\n  from: string;\n  /** The second value of a `between`. */\n  to: string;\n  /** Placeholder and name of the search field over a list filter's choices. */\n  searchChoices: string;\n  /** Shown when the search matches none of a list filter's choices. */\n  noChoices: string;\n  /** Removes one filter, given its chip's text. */\n  remove: (chip: string) => string;\n  /** Removes every filter. */\n  clearAll: string;\n  /** A chip's placeholder for a value not picked yet. */\n  noValue: string;\n  /** Joins the two ends of a `between` on a chip. */\n  and: string;\n  /** Joins two or more chosen values on a chip, given how many past the first. */\n  more: (count: number) => string;\n  /** The header menu item that opens a column's filter. */\n  filterColumn: string;\n  /** Name of a filtered header's mark, given the header. */\n  filtered: (header: string) => string;\n  /** Announced when the filters change, given the rows that match. */\n  filteredAnnouncement: (count: number) => string;\n}",
        "description": "Every word a filter shows or announces, each defaulting to English.",
        "refs": [
          "FilterOperator"
        ]
      },
      "FilterOperator": {
        "kind": "type",
        "definition": "type FilterOperator =\n  | 'contains'\n  | 'notContains'\n  | 'is'\n  | 'isNot'\n  | 'startsWith'\n  | 'endsWith'\n  | 'eq'\n  | 'neq'\n  | 'lt'\n  | 'lte'\n  | 'gt'\n  | 'gte'\n  | 'between'\n  | 'before'\n  | 'after'\n  | 'isAnyOf'\n  | 'isNoneOf'\n  | 'hasAnyOf'\n  | 'hasAllOf'\n  | 'hasNoneOf'\n  | 'isEmpty'\n  | 'isNotEmpty'\n  | 'isChecked'\n  | 'isNotChecked';",
        "description": "Every operator, across the kinds."
      },
      "FilterValue": {
        "kind": "type",
        "definition": "type FilterValue = string | number | [number | string | null, number | string | null] | string[] | null | undefined;",
        "description": "A filter's value: text or a date for one-value operators, a number, a pair for `between`, a list for the set operators."
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "PaginationProps": {
        "kind": "component-props",
        "component": "Pagination",
        "see": "get_component(\"Pagination\")"
      },
      "StatusRole": {
        "kind": "type",
        "definition": "type StatusRole = 'info' | 'positive' | 'warning' | 'error' | 'neutral';",
        "description": "A status option's role, the Badge variant its cells take."
      },
      "TableView": {
        "kind": "interface",
        "definition": "interface TableView {\n  /** The view format's version, so a stored view can be read by a later one. */\n  version: 1;\n  /** The sorts, first sort first. */\n  sorts?: { key: string; direction: 'asc' | 'desc' }[];\n  /** The filters. */\n  filters?: Filter[];\n  /** The search text. */\n  search?: string;\n  /** The hidden columns' keys. */\n  hiddenColumns?: string[];\n  /** Every column key in display order. */\n  columnOrder?: string[];\n  /** The columns pinned to either edge. */\n  columnPinning?: { start?: string[]; end?: string[] };\n  /** The column widths in pixels, by key. */\n  columnWidths?: Record<string, number>;\n  /** The column keys the rows are grouped by. */\n  grouping?: string[];\n  /** The density. */\n  size?: 'default' | 'compact';\n  /** Rows per page. */\n  pageSize?: number;\n}",
        "description": "One saved setup of a table. Every field is optional: a view leaves out what it does not set.",
        "refs": [
          "Filter"
        ]
      },
      "Total": {
        "kind": "type",
        "definition": "type Total = 'none' | 'count' | 'countDistinct' | 'empty' | 'filled' | 'percentEmpty' | 'sum' | 'avg' | 'min' | 'max' | 'range';",
        "description": "Every calculation the totals footer offers, `none` included (Notion's Calculate set)."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "Pick": "typescript",
      "Promise": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "date-input": {
    "types": {
      "DatePickerProps": {
        "kind": "component-props",
        "component": "DatePicker",
        "see": "get_component(\"DatePicker\")"
      }
    },
    "externalTypes": {
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "date-picker": {
    "types": {
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "Date": "typescript"
    }
  },
  "date-range-picker": {
    "types": {
      "DateRange": {
        "kind": "type",
        "definition": "type DateRange = { start: string | null; end: string | null };",
        "description": "A range as two `YYYY-MM-DD` strings; `end` is null while the second day is still to be chosen."
      },
      "DateRangePosition": {
        "kind": "type",
        "definition": "type DateRangePosition = 'start' | 'end' | 'start-end' | 'inside' | 'outside';",
        "description": "Where a day sits in the range, for its spoken name."
      },
      "DateRangePreset": {
        "kind": "type",
        "definition": "type DateRangePreset = {\n  /** What the preset is called: \"Last 7 days\", \"This month\". */\n  label: string;\n  /** The range it sets. */\n  range: { start: string; end: string };\n};",
        "description": "A ready-made range the reader can pick in one press."
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "Date": "typescript"
    }
  },
  "deadline": {
    "types": {
      "DateInput": {
        "kind": "type",
        "definition": "type DateInput = Date | string | number;",
        "description": "A date, an ISO 8601 string, or milliseconds since the epoch. A bare `YYYY-MM-DD` is read as midnight UTC, so it never shifts a day."
      },
      "DeadlineStatus": {
        "kind": "type",
        "definition": "type DeadlineStatus = 'neutral' | 'warning' | 'error' | 'overdue';",
        "description": "Where a deadline stands against now."
      },
      "DeadlineThresholds": {
        "kind": "type",
        "definition": "type DeadlineThresholds = {\n  /** Under this long to go, the deadline turns to the warning role. Defaults to three days. */\n  warning?: number;\n  /** Under this long to go, the deadline turns to the error role. Defaults to one day. */\n  critical?: number;\n};",
        "description": "How close a deadline must be for each warning, in milliseconds."
      }
    },
    "externalTypes": {
      "Date": "typescript"
    }
  },
  "decision-row": {
    "types": {
      "DecisionRowStatus": {
        "kind": "type",
        "definition": "type DecisionRowStatus = 'pending' | 'accepted' | 'declined';",
        "description": "Where a decision stands: waiting on the reader, or settled one way or the other."
      }
    },
    "externalTypes": {
      "HTMLDivElement": "typescript",
      "ReactNode": "react",
      "Ref": "react"
    }
  },
  "description-list": {
    "types": {
      "DescriptionListEntry": {
        "kind": "type",
        "definition": "type DescriptionListEntry = {\n  /** The term: what the value is (\"Account number\", \"Due date\"). */\n  term: React.ReactNode;\n  /** The value. Empty (null, undefined or an empty string) shows the list's `emptyValue`. */\n  details?: React.ReactNode;\n  /** A stable key for the entry; also its element id. */\n  id?: string;\n  /** A trailing control for this value: an Edit button, a link. */\n  action?: React.ReactNode;\n  /** Offer a copy button: `true` copies the value when it is text, a string copies that string (the unformatted account number behind a formatted one). */\n  copyable?: boolean | string;\n  /** Sets the entry apart as the one the others add up to (a total, a balance due): its term and value in the emphasis weight and the primary text colour, under a rule. */\n  emphasis?: boolean;\n};",
        "description": "One term and its value, as `items` takes them."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "dialog": {
    "types": {},
    "externalTypes": {
      "HTMLElement": "typescript",
      "ReactNode": "react",
      "RefObject": "react"
    }
  },
  "document-chip": {
    "types": {
      "DocumentChipFileType": {
        "kind": "type",
        "definition": "type DocumentChipFileType =\n  | 'pdf'\n  | 'doc'\n  | 'sheet'\n  | 'slide'\n  | 'image'\n  | 'code'\n  | 'archive'\n  | 'generic';"
      }
    },
    "externalTypes": {
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react",
      "ReactNode": "react"
    }
  },
  "document-viewer": {
    "types": {
      "DocumentViewerKind": {
        "kind": "type",
        "definition": "type DocumentViewerKind = 'pdf' | 'image' | 'text';",
        "description": "What the viewer shows a file as."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "drawer": {
    "types": {
      "BreadcrumbItem": {
        "kind": "interface",
        "definition": "interface BreadcrumbItem {\n  /** Display label */\n  label: string;\n  /** Link href — omit for the current / last item */\n  href?: string;\n  /**\n   * A mark before the label: a Material Symbol by name, or a node such as a\n   * company's logo, an `Icon` at size `500`. Decorative. With\n   * `overflow=\"collapse\"` the first level keeps its icon when its label no\n   * longer fits, so where the trail starts is always in view.\n   */\n  icon?: string | React.ReactNode;\n}"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "HTMLElement": "typescript",
      "ReactNode": "react",
      "RefObject": "react"
    }
  },
  "drill-menu": {
    "types": {
      "DrillMenuEntry": {
        "kind": "type",
        "definition": "type DrillMenuEntry = DrillMenuItem | DrillMenuSection;",
        "description": "An entry on a level: a row, or a section of rows.",
        "refs": [
          "DrillMenuItem",
          "DrillMenuSection"
        ]
      },
      "DrillMenuItem": {
        "kind": "interface",
        "definition": "interface DrillMenuItem {\n  /** Row text. */\n  label: string;\n  /**\n   * Where the row links. On a row with `items` it is the level's landing\n   * page instead: the level opens with an overview row linking to it, drawn\n   * as the first of the level's rows.\n   */\n  href?: string;\n  /** Stable identity, used in `path`. Defaults to `href`, then `label`. */\n  id?: string;\n  /** A second line under the label, in the secondary text style. */\n  description?: string;\n  /** Icon before the label: a Material Symbol name (string) or a custom element, such as a swatch or a brand mark. */\n  icon?: string | React.ReactNode;\n  /** A pill after the label: a count (a number, or digits with an optional `+`) on the count badge pair, a word such as \"New\" as a quiet pill. */\n  badge?: string | number;\n  /** The setting's current value at the row's trailing end, such as \"Dark\", on a row that drills into a list of choices. */\n  value?: string;\n  /** The heading of the level this row opens, and the name the back rows below it give that level. Defaults to `label`, for a row whose label is a value (a chosen account) rather than the level's name. */\n  title?: string;\n  /** Rows on the level this row opens. A row with items drills in instead of navigating. */\n  items?: DrillMenuEntry[];\n  /**\n   * Marks the row as the page being viewed, regardless of the exact match\n   * against `currentHref`, for a section that stays current on its child\n   * routes.\n   */\n  current?: boolean;\n  /** On an `onClick` row in a list of choices, whether it is the chosen one: true carries the chosen mark, and either value sets `aria-pressed`. */\n  selected?: boolean;\n  /** Holds the row inert, for a setting that does not apply right now: it stays in the list, and neither drills in, links nor acts. */\n  disabled?: boolean;\n  /** The link leaves the site: it opens in a new tab and carries an outward arrow. */\n  external?: boolean;\n  /**\n   * Makes the row an action rather than a link, such as a pick or a copy.\n   * The menu stays on its level; a choice list's rows set `selected` too.\n   */\n  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;\n}",
        "refs": [
          "DrillMenuEntry"
        ]
      },
      "DrillMenuSection": {
        "kind": "interface",
        "definition": "interface DrillMenuSection {\n  /** Marks the entry as a section rather than a row. */\n  type: 'section';\n  /** The heading over the rows. Leave it out for a group set apart by space alone. */\n  label?: string;\n  /** The section's rows. */\n  items: DrillMenuItem[];\n  /**\n   * `prominent` draws the rows in the heading-3 style on a taller row, for\n   * a menu that wants its top level louder. The site header's and the app\n   * sidebar's drawers keep the default rows.\n   * @default 'default'\n   */\n  variant?: 'default' | 'prominent';\n  /** Stable identity for the React key. Defaults to the label. */\n  id?: string;\n  /**\n   * The section's own content after its rows, for a section that is more\n   * than a list of destinations: a chat's history in AppSidebar's drawer,\n   * say. It scrolls with the level and leaves with it on a drill.\n   */\n  content?: React.ReactNode;\n}",
        "description": "A group of rows under an optional heading: one level's resources or\nsettings, say, set apart from the rows above it.",
        "refs": [
          "DrillMenuItem"
        ]
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "HTMLButtonElement": "typescript",
      "HTMLElement": "typescript",
      "MouseEvent": "react",
      "ReactNode": "react"
    }
  },
  "dropdown": {
    "types": {
      "DropdownOption": {
        "kind": "interface",
        "definition": "interface DropdownOption {\n  /** Display label */\n  label: string;\n  /** Option value */\n  value: string;\n  /**\n   * CSS font-family stack to render this option's label in, so a typeface\n   * can preview itself in a font picker. Applies to the option row and to\n   * the closed trigger while the option is selected; omitted, the label\n   * keeps the theme's own face.\n   */\n  font?: string;\n  /**\n   * Icon drawn before the label, in the option row and on the closed\n   * trigger while the option is selected — Material Symbol name (string)\n   * or custom element (ReactNode).\n   */\n  icon?: string | React.ReactNode;\n  /**\n   * The status this option stands for, when the choice itself is one\n   * (Blocked, Ask first, Always allow). Its icon takes the status colour in\n   * the list, and the closed trigger takes it while the option is selected.\n   * The label still has to say the status: colour never carries it alone.\n   */\n  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';\n  /** A second line under the label, in the option row only: an account number, a person's email. */\n  description?: string;\n  /**\n   * Content at the end of the option row, before the chosen mark: a balance,\n   * a count, a Badge. Shown in the row only, never on the closed trigger.\n   */\n  trailing?: React.ReactNode;\n  /** Whether this option is disabled */\n  disabled?: boolean;\n  /** With `multiple`, an option that stands alone, such as \"Every region\": picking it lets the others go, picking another lets it go, and it comes back when the last one is let go */\n  exclusive?: boolean;\n}"
      },
      "DropdownOptionGroup": {
        "kind": "interface",
        "definition": "interface DropdownOptionGroup {\n  /** Group heading */\n  label: string;\n  /** Options within the group */\n  options: DropdownOption[];\n}",
        "refs": [
          "DropdownOption"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "dropdown-menu": {
    "types": {
      "DropdownMenuEntry": {
        "kind": "type",
        "definition": "type DropdownMenuEntry =\n  | DropdownMenuItem\n  | DropdownMenuSeparator\n  | DropdownMenuGroup;",
        "refs": [
          "DropdownMenuGroup",
          "DropdownMenuItem",
          "DropdownMenuSeparator"
        ]
      },
      "DropdownMenuGroup": {
        "kind": "interface",
        "definition": "interface DropdownMenuGroup {\n  type: 'group';\n  /** Section heading */\n  label: string;\n  /** Items within the group */\n  items: DropdownMenuEntry[];\n}",
        "refs": [
          "DropdownMenuEntry"
        ]
      },
      "DropdownMenuItem": {
        "kind": "interface",
        "definition": "interface DropdownMenuItem {\n  type?: 'item';\n  /** Display label */\n  label: string;\n  /** A line under the label, such as what the choice does or means. It wraps the row to two lines in the caption style; the icon stays centred on the pair. */\n  description?: string;\n  /** Keyboard shortcut hint as literal text (e.g. \"⇧ ⌘ P\"). `keys` writes it for the reader's platform instead. */\n  shortcut?: string;\n  /** Keyboard shortcut hint in the shortcut grammar (`mod+shift+p`), written for the reader's platform (⇧⌘P on a Mac, Ctrl+Shift+P elsewhere) and announced through `aria-keyshortcuts`. Display only: bind the action itself with `useShortcut`. Wins over `shortcut`. */\n  keys?: Shortcut;\n  /** Item icon — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n  /** A trailing icon after the label, such as `open_in_new` on an item that opens another site. Decorative: say what the item does in its label. A Material Symbol name (string) or a custom element (ReactNode). Ignored on an item that opens a sub-menu. */\n  iconRight?: string | React.ReactNode;\n  /** Disabled state */\n  disabled?: boolean;\n  /** Marks a dangerous or irreversible item (delete, remove…): it takes the destructive colour, with the error tint on hover and focus */\n  destructive?: boolean;\n  /** Marks the item as the current choice of a set: it holds the passive wash and a trailing check, and is announced as a checked radio item. Leave undefined on plain action items; pass `false` on the unchosen members of a set so they are announced as radio items too. Ignored on an item that opens a sub-menu. */\n  selected?: boolean;\n  /** Marks the item as one of a set picked independently: it leads with the checkbox's box, ticked when true, and is announced as a checkbox item. Leave undefined on plain action items. The host toggles it in `onClick`. Ignored on an item that opens a sub-menu. */\n  checked?: boolean;\n  /** Whether choosing the item closes the menu. Defaults to false for a checkbox item, so several can be toggled in one visit, and true for every other item. */\n  closeOnSelect?: boolean;\n  /** Click handler */\n  onClick?: () => void;\n  /** Nested sub-menu items */\n  children?: DropdownMenuEntry[];\n}",
        "refs": [
          "DropdownMenuEntry",
          "Shortcut"
        ]
      },
      "DropdownMenuSeparator": {
        "kind": "interface",
        "definition": "interface DropdownMenuSeparator {\n  type: 'separator';\n}"
      },
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "empty-state": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "entity-card": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "entity-switcher": {
    "types": {
      "AppShellSize": {
        "kind": "type",
        "definition": "type AppShellSize = 'default' | 'compact';",
        "description": "The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px."
      },
      "AvatarFill": {
        "kind": "component-props",
        "component": "Avatar",
        "see": "get_component(\"Avatar\")"
      },
      "EntitySwitcherAction": {
        "kind": "interface",
        "definition": "interface EntitySwitcherAction {\n  /** Unique id. */\n  id: string;\n  /** The row's text, and its accessible name. */\n  label: string;\n  /** Icon in the mark's seat: a Material Symbol name (string) or a custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** Makes the row a real link to this URL, through the switcher's `linkComponent`, such as an account's settings page. */\n  href?: string;\n  /** Marks a command that ends or removes something, such as signing out: it takes the destructive colour. */\n  destructive?: boolean;\n  /** Disabled state: shown, skipped by the arrow keys' picks, and inert. */\n  disabled?: boolean;\n  /** Runs when it is picked, the panel closing first; also fires on a link row, so a host can route client-side. */\n  onSelect?: () => void;\n}",
        "description": "A command after the entities, such as an account's settings or signing out."
      },
      "EntitySwitcherItem": {
        "kind": "interface",
        "definition": "interface EntitySwitcherItem {\n  /** Unique across the whole tree; the value `value` and `onValueChange` carry. */\n  id: string;\n  /** The entity's name: the trigger's title and the row's label. */\n  name: string;\n  /** One line under the name. The trigger falls back to the entity's path when it is omitted. */\n  description?: string;\n  /** A logo or photo, by image URL, filling the mark's tile. Wins over `icon`. Decorative: the name carries the entity. */\n  logo?: string;\n  /** The mark when there is no `logo`: a Material Symbol name (string) or any element (ReactNode), such as an inline SVG logo. Initials stand in when both are omitted. */\n  icon?: string | React.ReactNode;\n  /** Which of Avatar's six fills the tile takes, so entities read apart at a glance. Initials and a Material Symbol `icon` take it; a `logo` or an element passed as `icon` keeps the plain tile, since it brings its own colours. Plain when omitted. */\n  fill?: AvatarFill;\n  /** The entities under this one. Any child anywhere in the tree makes the list drill in. */\n  children?: EntitySwitcherItem[];\n  /** Whether the entity is shown but cannot be picked or opened. */\n  disabled?: boolean;\n}",
        "description": "One entity in the tree: a company, a business unit, a team, an advertiser, an account.",
        "refs": [
          "AvatarFill"
        ]
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "error-summary": {
    "types": {
      "ErrorSummaryError": {
        "kind": "type",
        "definition": "type ErrorSummaryError<Message = string> = {\n  /** The id of the control the error belongs to; the summary's link focuses it. */\n  id: string;\n  /** What is wrong, in words that say how to fix it. */\n  message: Message;\n};",
        "description": "One error ErrorSummary lists: the id of the control it belongs to, and what is wrong."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "event-calendar": {
    "types": {
      "EventCalendarColor": {
        "kind": "type",
        "definition": "type EventCalendarColor =\n  | 'neutral'\n  | 'coral'\n  | 'violet'\n  | 'cobalt'\n  | 'amber'\n  | 'gold'\n  | 'mint';"
      },
      "EventCalendarEvent": {
        "kind": "interface",
        "definition": "interface EventCalendarEvent {\n  /** Unique event identifier. */\n  id: string;\n  /** The day the event falls on (YYYY-MM-DD), or its first day when it runs over several. */\n  date: string;\n  /** The last day of an event that runs over several days (YYYY-MM-DD, inclusive): it shows on every day from `date` to this one, its pills joined across the days and its dot on the first. */\n  endDate?: string;\n  /** Short label shown in the event pill. */\n  title: string;\n  /** When the event starts, as a 24-hour `HH:mm` string (\"08:50\", \"13:40\"). The calendar writes it in the resolved locale and sorts each day by it: untimed events first, then by the clock. */\n  start?: string;\n  /** When the event ends, as a 24-hour `HH:mm` string, later than `start`. With it, the event shows and is named with its range (\"8:50 – 9:50 AM\" in `en-US`). */\n  end?: string;\n  /**\n   * Start time as already-formatted text like \"09:30\" or \"1:40 PM\", shown\n   * as written in place of `start` and `end` when it is set. Without `start`\n   * it sorts by the clock where it reads as a clock time, after untimed\n   * events and ahead of any other text.\n   * @deprecated Use `start` (and `end`), which the calendar formats in the resolved locale.\n   */\n  time?: string;\n  /** Accent for the pill's dot, from the core accent roles. Defaults to `neutral`. */\n  color?: EventCalendarColor;\n}",
        "refs": [
          "EventCalendarColor"
        ]
      },
      "EventCalendarLegendItem": {
        "kind": "interface",
        "definition": "interface EventCalendarLegendItem {\n  /** The accent, as an event's `color` names it. */\n  color: EventCalendarColor;\n  /** What events in this colour are (\"Offsites\", \"Deadlines\"). */\n  label: string;\n}",
        "description": "A colour the calendar's events use, and what it means, for the legend.",
        "refs": [
          "EventCalendarColor"
        ]
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "Date": "typescript",
      "ReactNode": "react"
    }
  },
  "field": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "figure": {
    "types": {},
    "externalTypes": {
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react",
      "ReactNode": "react"
    }
  },
  "file-input": {
    "types": {
      "FileInputFile": {
        "kind": "interface",
        "definition": "interface FileInputFile {\n  /** Stable identifier */\n  id: string;\n  /** File name shown in the list */\n  name: string;\n  /** Size in bytes — rendered human-readable */\n  size?: number;\n  /** Upload progress 0–100. Omit for files that are already stored. */\n  progress?: number;\n  /** Per-file error message — replaces the size line */\n  error?: string;\n  /** The picked file itself. Set on the entries FileInput makes from a selection, so an uncontrolled list still hands the host its files. */\n  file?: File;\n}"
      }
    },
    "externalTypes": {
      "File": "typescript"
    }
  },
  "file-row": {
    "types": {
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "filter-bar": {
    "types": {
      "FilterBarFilter": {
        "kind": "interface",
        "definition": "interface FilterBarFilter {\n  /** Stable key for this filter — the key under which its values are reported. */\n  id: string;\n  /** Chip label, e.g. \"Status\". */\n  label: string;\n  /** Icon shown before the label — Material Symbol name (string) or custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** The choices this filter offers. */\n  options: FilterBarOption[];\n  /**\n   * Whether several options can be active at once. Defaults to true; set it\n   * to false for a single-select filter, which closes on choice.\n   */\n  multiple?: boolean;\n}",
        "description": "One filter: a chip on the bar with a popover of options behind it.",
        "refs": [
          "FilterBarOption"
        ]
      },
      "FilterBarOption": {
        "kind": "interface",
        "definition": "interface FilterBarOption {\n  /** Stored value, reported through `onValuesChange`. */\n  value: string;\n  /** Display label. */\n  label: string;\n}",
        "description": "One choice inside a filter's popover."
      }
    },
    "externalTypes": {
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "form-section": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "funnel-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "FunnelStage": {
        "kind": "interface",
        "definition": "interface FunnelStage {\n  /** Stage name, shown beside the stage and read into the chart's accessible label. */\n  label: string;\n  /** Raw count for the stage — drives the stage's width as a share of the first stage. */\n  value: number;\n  /**\n   * Preformatted value (\"96.4K\") for the tooltip and the accessible label.\n   * Falls back to the raw `value`, locale-formatted.\n   */\n  displayValue?: string;\n}",
        "description": "One stage of the funnel, ordered widest first."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "gantt-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "GanttChartColor": {
        "kind": "type",
        "definition": "type GanttChartColor =\n  | 'neutral'\n  | 'coral'\n  | 'violet'\n  | 'cobalt'\n  | 'amber'\n  | 'gold'\n  | 'mint';",
        "description": "Accent roles a Gantt bar or milestone can take — the core accent vocabulary shared with EventCalendar."
      },
      "GanttChartItem": {
        "kind": "interface",
        "definition": "interface GanttChartItem {\n  /** Unique item identifier. Selection and the click callback key on it. */\n  id: string;\n  /** Task name, shown in the sticky label column. */\n  label: string;\n  /** First day of the bar (YYYY-MM-DD). */\n  start: string;\n  /** Last day of the bar, inclusive (YYYY-MM-DD). */\n  end: string;\n  /** Accent for the bar, from the core accent roles. Defaults to `neutral`. */\n  color?: GanttChartColor;\n  /** Completion from 0 to 100. When set, the bar shows a quiet track with the accent filling this share; without it the whole bar takes the accent. */\n  progress?: number;\n  /** Draws the bar as a dashed outline, for planned or tentative work whose dates are targets rather than commitments. */\n  projected?: boolean;\n  /** Group heading this item sits under. Items sharing a group render under one heading row; omit for a flat chart. */\n  group?: string;\n  /** Extra line appended to the bar's tooltip and accessible text, e.g. \"Target: Q4 2026\". */\n  detail?: string;\n}",
        "description": "One task bar on the timeline.",
        "refs": [
          "GanttChartColor"
        ]
      },
      "GanttChartMilestone": {
        "kind": "interface",
        "definition": "interface GanttChartMilestone {\n  /** Unique milestone identifier. */\n  id: string;\n  /** Milestone name, shown in the sticky label column. */\n  label: string;\n  /** The day the diamond sits on (YYYY-MM-DD). */\n  date: string;\n  /** Accent for the diamond, from the core accent roles. Defaults to `neutral`. */\n  color?: GanttChartColor;\n  /** Group heading this milestone sits under, matching the items' group labels. */\n  group?: string;\n}",
        "description": "A point-in-time marker on the timeline, drawn as a diamond on its own row.",
        "refs": [
          "GanttChartColor"
        ]
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "gauge": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "GaugeThreshold": {
        "kind": "interface",
        "definition": "interface GaugeThreshold {\n  /** Reading at which this tone takes over. */\n  value: number;\n  /** Tone applied from this reading upward. */\n  tone: 'accent' | 'positive' | 'warning' | 'error' | 'neutral';\n}",
        "description": "One colour switch point: at or above `value`, the dial takes `tone`."
      }
    },
    "externalTypes": {
      "Partial": "typescript"
    }
  },
  "globe": {
    "types": {
      "GlobeArc": {
        "kind": "interface",
        "definition": "interface GlobeArc {\n  /** `id` of the point the arc leaves. */\n  from: string;\n  /** `id` of the point the arc reaches. */\n  to: string;\n  /**\n   * Stroke colour, any CSS colour (`var(--color-chart-series-3)` works).\n   * Omit for the default cobalt-to-violet gradient along the arc.\n   */\n  color?: string;\n  /** How far the arc lifts off the surface at its midpoint, as a fraction of the radius. */\n  altitude?: number;\n}",
        "description": "A great-circle arc between two points."
      },
      "GlobePoint": {
        "kind": "interface",
        "definition": "interface GlobePoint {\n  /** Stable identifier, referenced by arcs and by `activePointId`. */\n  id: string;\n  /** Latitude in degrees, north positive. */\n  lat: number;\n  /** Longitude in degrees, east positive. */\n  lng: number;\n  /** Short label drawn beside the marker when `showLabels` is on. */\n  label?: string;\n  /**\n   * Marker glyph. `point` is a cross (something that moves or listens),\n   * `anchor` is a square (something fixed). The glyph is the only difference.\n   */\n  kind?: 'point' | 'anchor';\n  /**\n   * Marker colour, any CSS colour (`var(--color-status-warning-border)`\n   * works) — the same per-point channel WorldMap carries, so one dataset\n   * keys identically on both projections. Omit for the text-ramp default;\n   * a coloured marker keeps its colour on hover instead of brightening.\n   */\n  color?: string;\n}",
        "description": "A place on the globe."
      },
      "GlobeRotation": {
        "kind": "type",
        "definition": "type GlobeRotation = [number, number];",
        "description": "Where the globe is looking: `[longitude, latitude]` of the centre, in degrees."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "grid": {
    "types": {
      "StackGap": {
        "kind": "type",
        "definition": "type StackGap = '050' | '100' | '200' | '300' | '400' | '500' | '1000' | '1500' | '2000' | '3000';",
        "description": "A step on the gap scale, as the `--gap-*` token it names."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "heading": {
    "types": {
      "HeadingTier": {
        "kind": "type",
        "definition": "type HeadingTier =\n  | 'mega-1'\n  | 'mega-2'\n  | 'display-1'\n  | 'display-2'\n  | 'sub-display'\n  | 'heading-1'\n  | 'heading-2'\n  | 'heading-3'\n  | 'title-body';",
        "description": "A heading type style, named as the type scale names it, from the largest."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "hover-card": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "icon": {
    "types": {
      "IconAccent": {
        "kind": "type",
        "definition": "type IconAccent = 'coral' | 'violet' | 'cobalt' | 'amber' | 'gold' | 'mint';",
        "description": "The ambient accent roles a tile can wear, each a `--color-core-accent-*` token every theme recolours."
      }
    },
    "externalTypes": {}
  },
  "icon-button": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "input": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "inspector-dropdown": {
    "types": {
      "DropdownOption": {
        "kind": "interface",
        "definition": "interface DropdownOption {\n  /** Display label */\n  label: string;\n  /** Option value */\n  value: string;\n  /**\n   * CSS font-family stack to render this option's label in, so a typeface\n   * can preview itself in a font picker. Applies to the option row and to\n   * the closed trigger while the option is selected; omitted, the label\n   * keeps the theme's own face.\n   */\n  font?: string;\n  /**\n   * Icon drawn before the label, in the option row and on the closed\n   * trigger while the option is selected — Material Symbol name (string)\n   * or custom element (ReactNode).\n   */\n  icon?: string | React.ReactNode;\n  /**\n   * The status this option stands for, when the choice itself is one\n   * (Blocked, Ask first, Always allow). Its icon takes the status colour in\n   * the list, and the closed trigger takes it while the option is selected.\n   * The label still has to say the status: colour never carries it alone.\n   */\n  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';\n  /** A second line under the label, in the option row only: an account number, a person's email. */\n  description?: string;\n  /**\n   * Content at the end of the option row, before the chosen mark: a balance,\n   * a count, a Badge. Shown in the row only, never on the closed trigger.\n   */\n  trailing?: React.ReactNode;\n  /** Whether this option is disabled */\n  disabled?: boolean;\n  /** With `multiple`, an option that stands alone, such as \"Every region\": picking it lets the others go, picking another lets it go, and it comes back when the last one is let go */\n  exclusive?: boolean;\n}"
      },
      "DropdownOptionGroup": {
        "kind": "interface",
        "definition": "interface DropdownOptionGroup {\n  /** Group heading */\n  label: string;\n  /** Options within the group */\n  options: DropdownOption[];\n}",
        "refs": [
          "DropdownOption"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "inspector-section": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "inspector-segmented-control": {
    "types": {
      "InspectorSegment": {
        "kind": "interface",
        "definition": "interface InspectorSegment {\n  /** The value reported when this segment is chosen. */\n  value: string;\n  /** Visible text. */\n  label: string;\n  /** Takes this one choice out of the set. */\n  disabled?: boolean;\n}",
        "description": "One choice in an InspectorSegmentedControl."
      }
    },
    "externalTypes": {}
  },
  "instructions": {
    "types": {
      "InstructionStep": {
        "kind": "interface",
        "definition": "interface InstructionStep {\n  /** Step label/title */\n  label: string;\n  /**\n   * What the step says under its label. Plain text is set as a paragraph;\n   * markup (a code block, a figure, a list) is set as a block the step holds.\n   */\n  description?: React.ReactNode;\n  /** Optional custom icon — Material Symbol name (string) or custom element (ReactNode); defaults to step number */\n  icon?: string | React.ReactNode;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "interrupt-card": {
    "types": {
      "InterruptCardAnsweredVariant": {
        "kind": "type",
        "definition": "type InterruptCardAnsweredVariant = 'positive' | 'warning' | 'error' | 'neutral';",
        "description": "The status an answered card records: an approval, one that holds only for now, a refusal, or none of them."
      },
      "InterruptCardOption": {
        "kind": "interface",
        "definition": "interface InterruptCardOption {\n  /** Value passed to `onValueChange` when this option is chosen. */\n  value: string;\n  /** Button text, e.g. \"Allow once\". */\n  label: string;\n  /** The icon before the text, a Material Symbol name. An approval's options take the Permissions page's own: `check` for this once, `done_all` for always, `block` for a refusal. Shown where the card has room for every option's icon on one line, and on the status badge once this option is chosen, unless `answeredIcon` says otherwise. */\n  icon?: string;\n  /**\n   * Visual weight: `primary` for the recommended choice, `secondary` (the\n   * default) for the rest. `danger` is the legacy value from before colour\n   * moved onto `tone`, and renders as `variant=\"secondary\" tone=\"destructive\"`.\n   */\n  variant?: 'primary' | 'secondary' | 'danger';\n  /** Colour, passed to the option's Button: `destructive` for dangerous approvals. */\n  tone?: 'default' | 'destructive';\n  /**\n   * The status the answered card's badge takes once this option is chosen.\n   * Defaults to `positive` for a `primary` option, `error` for a destructive\n   * one and `neutral` for the rest; set `error` on a refusal such as \"Deny\".\n   */\n  answeredVariant?: InterruptCardAnsweredVariant;\n  /**\n   * What the answered card's status badge says once this option is chosen,\n   * written as the decision made rather than the button pressed, e.g.\n   * \"Denied\" for \"Deny\". Defaults to `label`.\n   */\n  answeredLabel?: string;\n  /**\n   * A Material Symbol for the answered card's status badge once this option is\n   * chosen, in place of its check or cross: the one a settings page shows the\n   * same choice with, so the two read as one thing.\n   */\n  answeredIcon?: string;\n}",
        "description": "One choice the card offers, rendered as a Button in the options footer.",
        "refs": [
          "InterruptCardAnsweredVariant"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "kbd": {
    "types": {
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "lightbox": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "line-chart": {
    "types": {
      "ChartActiveHandler": {
        "kind": "type",
        "definition": "type ChartActiveHandler = (\n  datum: Record<string, unknown> | null,\n  index: number | null,\n) => void;",
        "description": "The `onActiveChange` callback of the charts drawn from one `data` array\nover a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row\nof `data` and its index, or `null, null` when no point is active."
      },
      "ChartMarker": {
        "kind": "interface",
        "definition": "interface ChartMarker {\n  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */\n  at: string | number;\n  /** A few words over the line: \"Today\". Left out, the line stands alone. */\n  label?: string;\n}",
        "description": "A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews."
      },
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "LineChartSummaryItem": {
        "kind": "interface",
        "definition": "interface LineChartSummaryItem extends ChartSummaryItem {\n  /** The `dataKey` of the series this figure belongs to. The item then carries a swatch in that line's colour, so the header keys the lines. */\n  seriesKey?: string;\n}",
        "description": "A summary stat in a line chart's header, which can be keyed to one of its lines.",
        "refs": [
          "ChartSummaryItem"
        ]
      },
      "LineSeriesConfig": {
        "kind": "interface",
        "definition": "interface LineSeriesConfig {\n  /** Key in data for this series */\n  dataKey: string;\n  /** Display name (shown in the tooltip and the legend) */\n  label: string;\n  /** Line colour — CSS value */\n  color?: string;\n  /** Dashed line */\n  strokeDasharray?: string;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "link": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "link-list": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "LinkListItem": {
        "kind": "interface",
        "definition": "interface LinkListItem {\n  /** Link destination */\n  href: string;\n  /** Primary label — shown with the open_in_new icon */\n  label: string;\n  /** One or more subtitle lines shown below the label */\n  sub?: string | string[];\n  /** Path to a logo image (preferred over icon when both are set) */\n  logo?: string;\n  /** Alt text for the logo — defaults to empty string (decorative) */\n  logoAlt?: string;\n  /** Icon used when no logo is provided — Material Symbol name (string, e.g. \"emoji_events\") or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n  /** Open in a new tab. Defaults to true; set false for links inside the same site, which swaps the open_in_new indicator for arrow_forward. */\n  newTab?: boolean;\n}"
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "list": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "map-callout": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "map-legend": {
    "types": {
      "MapLegendItem": {
        "kind": "interface",
        "definition": "interface MapLegendItem {\n  /**\n   * The marker the row explains. `point` and `anchor` draw Globe's cross and\n   * square; `arc` draws a short stroke of the arc gradient; a `line` is a flat\n   * rule in `color`; any React node renders as given.\n   */\n  glyph: 'point' | 'anchor' | 'arc' | 'line' | React.ReactNode;\n  /** What the marker means. */\n  label: React.ReactNode;\n  /** Colour for the `line` glyph (and the `arc` glyph, replacing its gradient). Any CSS colour. */\n  color?: string;\n}",
        "description": "One row of the key."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "masked-input": {
    "types": {
      "Mask": {
        "kind": "type",
        "definition": "type Mask = string | ((raw: string) => string);",
        "description": "A pattern string, or a function from the raw characters to the shown text."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "mega-menu": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "MegaMenuItem": {
        "kind": "interface",
        "definition": "interface MegaMenuItem {\n  /** Where the row links. */\n  href: string;\n  /** The page's name. */\n  label: string;\n  /** One line on what the page holds, clamped to two lines in the panel. */\n  description?: string;\n  /** A Material Symbols name drawn in the row's icon tile. */\n  icon?: string;\n  /** An image path drawn in the icon tile instead of `icon`, for a brand or product mark. */\n  logo?: string;\n}",
        "description": "One link row in a mega menu: a page and the line that says what is on it."
      },
      "MegaMenuShowcase": {
        "kind": "interface",
        "definition": "interface MegaMenuShowcase {\n  /** Where the card links. */\n  href: string;\n  /** A short kicker above the title, set in the overline face. */\n  overline?: string;\n  /** The card's title, followed by a forward arrow. */\n  label: string;\n  /** One or two lines under the title. */\n  description?: string;\n  /**\n   * A drawing that fills the card behind the copy. Decorative: the title and\n   * description carry the meaning, so mark it `aria-hidden`.\n   */\n  cover?: React.ReactNode;\n}",
        "description": "The featured card beside a mega menu's link grid: one link that is the whole card."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "mention": {
    "types": {
      "MentionItem": {
        "kind": "type",
        "definition": "type MentionItem = {\n  /** Stable identity, unique within its source. */\n  id: string;\n  /** The name shown in the menu and written after the trigger. */\n  label: string;\n  /** A quieter second phrase on the row: a role, a path. */\n  description?: string;\n  /** Leading mark, decorative: a Material Symbol name or any node. */\n  icon?: string | React.ReactNode;\n  /** Extra words the filter matches. */\n  keywords?: string[];\n  /** Listed but not choosable. */\n  disabled?: boolean;\n};",
        "description": "One thing a person can reference: a teammate, a file, a skill."
      },
      "MentionSource": {
        "kind": "type",
        "definition": "type MentionSource = {\n  /** The single character that opens this source. */\n  trigger: string;\n  /** The items it offers. */\n  items: MentionItem[];\n  /** Finds items for what is typed, spaces included, when `items` would be too long. */\n  search?: (query: string) => MentionItem[];\n  /** Reads an unlisted item off the start of a text. */\n  match?: (text: string) => MentionItem | null | undefined;\n  /** Accessible name for this source's menu. */\n  label?: string;\n  /** A Composer button opening this list with a search; `icon` defaults to the trigger, `label` to the source's. */\n  button?: { icon?: string | React.ReactNode; label?: string };\n};",
        "description": "Everything one trigger character opens: `@` for entities, `/` for skills.",
        "refs": [
          "MentionItem"
        ]
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "menubar": {
    "types": {
      "DropdownMenuEntry": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "MenubarMenu": {
        "kind": "interface",
        "definition": "interface MenubarMenu {\n  /** The trigger's text, e.g. \"File\". Also the open menu's accessible name. */\n  label: string;\n  /** The menu's entries, in DropdownMenu's shape: items, groups, separators, checkbox and radio items, sub-menus and shortcuts. */\n  items: DropdownMenuEntry[];\n  /** Show the trigger but do not let it open. */\n  disabled?: boolean;\n  /** Stable identity for the menu, when two menus share a label. Defaults to the label. */\n  id?: string;\n}",
        "description": "One menu in the bar: its trigger's label and the entries it opens.",
        "refs": [
          "DropdownMenuEntry"
        ]
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "Record": "typescript"
    }
  },
  "message-actions": {
    "types": {
      "MessageAction": {
        "kind": "interface",
        "definition": "interface MessageAction {\n  /** Stable identifier passed to `onActionClick`. */\n  id: string;\n  /** Button glyph — Material Symbol name (string) or custom element (ReactNode). */\n  icon: string | React.ReactNode;\n  /** Accessible name, also shown as the tooltip. */\n  label: string;\n  /** Marks the action as selected, e.g. the chosen feedback thumb. */\n  active?: boolean;\n  /** Disables just this action. */\n  disabled?: boolean;\n  /** Marks a dangerous or irreversible action, e.g. deleting the message: it rests like its neighbours and takes the danger colour on hover. */\n  destructive?: boolean;\n}",
        "description": "One action in the row: a stable id, a glyph, and an accessible name."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "message-card": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "meter": {
    "types": {
      "MeterPart": {
        "kind": "interface",
        "definition": "interface MeterPart {\n  /** What the share is. Spoken with its figure. */\n  label: string;\n  /** Its size, in the meter's own unit. */\n  value: number;\n  /** Its figure as text, such as `$1,200`. The value itself by default. */\n  valueText?: string;\n  /** Any CSS colour. The chart series in order by default. */\n  color?: string;\n}",
        "description": "One share of a Meter drawn in `parts`."
      }
    },
    "externalTypes": {}
  },
  "model-picker": {
    "types": {
      "ModelPickerEffortOption": {
        "kind": "interface",
        "definition": "interface ModelPickerEffortOption {\n  /** Display label, e.g. \"Medium\". */\n  label: string;\n  /** Stable identifier reported through `onEffortChange`. */\n  value: string;\n}"
      },
      "ModelPickerModel": {
        "kind": "interface",
        "definition": "interface ModelPickerModel {\n  /** Display name, e.g. \"Fable 5\". */\n  label: string;\n  /** Stable identifier reported through `onValueChange`. */\n  value: string;\n  /** One line on what the model is good at or how fast it is. */\n  description?: string;\n  /** Small trailing tag, e.g. \"New\". */\n  badge?: string;\n  /** Whether this model can be chosen. */\n  disabled?: boolean;\n}"
      }
    },
    "externalTypes": {}
  },
  "notification-center": {
    "types": {
      "DropdownMenuEntry": {
        "kind": "type",
        "definition": "type DropdownMenuEntry =\n  | DropdownMenuItem\n  | DropdownMenuSeparator\n  | DropdownMenuGroup;",
        "refs": [
          "DropdownMenuGroup",
          "DropdownMenuItem",
          "DropdownMenuSeparator"
        ]
      },
      "DropdownMenuGroup": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuItem": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuSeparator": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "EmptyStateProps": {
        "kind": "component-props",
        "component": "EmptyState",
        "see": "get_component(\"EmptyState\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "NotificationCenterTab": {
        "kind": "interface",
        "definition": "interface NotificationCenterTab {\n  /** Display label */\n  label: string;\n  /** Unique tab identifier */\n  value: string;\n  /** Count shown beside the label, e.g. the number of notifications in this filter. */\n  count?: number;\n  /** Draws the count as the nav's count badge, for notifications that wait on the reader. */\n  attention?: boolean;\n}"
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "number-input": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "org-chart": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "OrgChartNode": {
        "kind": "interface",
        "definition": "interface OrgChartNode {\n  /** A stable id for the person. */\n  id: string;\n  /** Their name. */\n  name: string;\n  /** Their role (\"Head of design\"). */\n  role?: string;\n  /** An image for their avatar; their initials show without one. */\n  avatarSrc?: string;\n  /** Makes the person's name a link to their profile. */\n  href?: string;\n  /** The people who report to them, in order. */\n  reports?: OrgChartNode[];\n}",
        "description": "One person in the chart, and the people who report to them."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react"
    }
  },
  "page-backdrop": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "page-header": {
    "types": {
      "BreadcrumbItem": {
        "kind": "interface",
        "definition": "interface BreadcrumbItem {\n  /** Display label */\n  label: string;\n  /** Link href — omit for the current / last item */\n  href?: string;\n  /**\n   * A mark before the label: a Material Symbol by name, or a node such as a\n   * company's logo, an `Icon` at size `500`. Decorative. With\n   * `overflow=\"collapse\"` the first level keeps its icon when its label no\n   * longer fits, so where the trail starts is always in view.\n   */\n  icon?: string | React.ReactNode;\n}"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "pagination": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "PaginationLink": {
        "kind": "interface",
        "definition": "interface PaginationLink {\n  /** Where the link goes. */\n  href: string;\n  /** The page's title, shown under the Previous or Next eyebrow. */\n  label: string;\n}",
        "description": "A neighbouring page the `adjacent` form links to."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react"
    }
  },
  "panel": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "payment-card": {
    "types": {
      "PaymentCardExpiry": {
        "kind": "type",
        "definition": "type PaymentCardExpiry = { month: number; year: number };",
        "description": "A card's expiry: the month (1 to 12) and the full year."
      },
      "PaymentCardLabelParts": {
        "kind": "type",
        "definition": "type PaymentCardLabelParts = {\n  /** The brand, when `brand` is text; otherwise undefined. */\n  brand?: string;\n  /** The holder's name. */\n  holderName: string;\n  /** The last four digits. */\n  last4: string;\n  /** The tier, when `label` is given. */\n  label?: string;\n};",
        "description": "What the default accessible name is written from."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "pie-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "PieSlice": {
        "kind": "interface",
        "definition": "interface PieSlice {\n  /** Display name */\n  name: string;\n  /** Numeric value */\n  value: number;\n  /** Slice fill colour */\n  color?: string;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "pixel-avatar": {
    "types": {
      "PixelInk": {
        "kind": "type",
        "definition": "type PixelInk = 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "One of the six pixel inks, by token number."
      }
    },
    "externalTypes": {}
  },
  "popover": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "prompt-suggestions": {
    "types": {
      "PromptSuggestion": {
        "kind": "interface",
        "definition": "interface PromptSuggestion {\n  /** Stable identifier passed to `onValueChange`. */\n  id: string;\n  /** The suggestion text shown in the chip. */\n  label: string;\n  /** Optional leading icon — Material Symbol name (string) or custom element (ReactNode). In the `cards` layout it stands in the card's cover. */\n  icon?: string | React.ReactNode;\n  /** A quiet second line under the label, drawn by the `tiles`, `cards` and `list` layouts: what the tile leads to, the full question a card asks, or the rest of a row's line beside its label. The chip layouts have no room for it and leave it out. */\n  description?: string;\n}",
        "description": "One tappable suggestion in the row."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "prose": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "question-card": {
    "types": {
      "QuestionCardAnswer": {
        "kind": "interface",
        "definition": "interface QuestionCardAnswer {\n  /** The `id` of the question answered. */\n  questionId: string;\n  /** The `value` of every option picked, in the options' order. */\n  values: string[];\n  /** The text written in the \"Something else\" field, when it was used. */\n  other?: string;\n}",
        "description": "What the person answered to one question."
      },
      "QuestionCardLabels": {
        "kind": "interface",
        "definition": "interface QuestionCardLabels {\n  /** The last row, when `other` is set. */\n  other: string;\n  /** The placeholder of the field it opens. */\n  otherPlaceholder: string;\n  /** Sends the answers. */\n  submit: string;\n  /** Moves to the next question. */\n  next: string;\n  /** Moves back a question. */\n  back: string;\n  /** Declines a lone question, or passes over one question of a set. */\n  skip: string;\n  /** Declines the whole set, or what is left of it once something is answered. Defaults to \"Skip all\". */\n  skipAll?: string;\n  /** Shown once skipped. */\n  skipped: string;\n  /** Shown when the moment to answer passed. */\n  unanswered: string;\n  /** The step count by a set's heading. */\n  step: (current: number, total: number) => string;\n  /** Above a one-answer question's options. */\n  chooseOne: string;\n  /** Above a several-answer question's options, from its `min` and `max`. */\n  chooseMany: (min: number, max: number, total: number) => string;\n  /** Under the option `defaultValue` picked. Defaults to \"Suggested\". */\n  suggested?: string;\n  /** Read aloud after each option picked. Defaults to \"(chosen)\". */\n  chosen?: string;\n}",
        "description": "Every word the card draws itself."
      },
      "QuestionCardOption": {
        "kind": "interface",
        "definition": "interface QuestionCardOption {\n  /** Stable identifier reported in the answer's `values`. */\n  value: string;\n  /** The answer as the person would say it, e.g. \"Next.js\". One line. */\n  label: string;\n  /** A quiet second line under the label: what choosing it means. */\n  description?: string;\n}",
        "description": "One answer a question offers."
      },
      "QuestionCardQuestion": {
        "kind": "interface",
        "definition": "interface QuestionCardQuestion {\n  /** Stable identifier reported in the answer's `questionId`. */\n  id: string;\n  /** The question in a few words, e.g. \"Which framework?\". Always the options' accessible name. */\n  prompt: string;\n  /** `single` takes one option, `multi` any number of them. */\n  mode?: 'single' | 'multi';\n  /** The answers on offer, in order. Empty, with `other`, makes the card a text field. */\n  options: QuestionCardOption[];\n  /** Offer a last \"Something else\" row that opens a text field. */\n  other?: boolean;\n  /** Shows Skip on this question alone; its answer comes back empty. */\n  optional?: boolean;\n  /** `single` only: the `value` picked to start with, marked as a suggestion. */\n  defaultValue?: string;\n  /** `multi` only: the fewest options that make an answer. Defaults to 1. */\n  min?: number;\n  /** `multi` only: the most options that can be picked. Defaults to all of them. */\n  max?: number;\n}",
        "description": "One question the card asks.",
        "refs": [
          "QuestionCardOption"
        ]
      },
      "QuestionSummaryItem": {
        "kind": "interface",
        "definition": "interface QuestionSummaryItem {\n  /** The question, as it was asked. */\n  prompt: string;\n  /** Every answer given, as the person would say each one. Empty when none was. */\n  answers: string[];\n}",
        "description": "One question in a summary, and what was answered to it."
      }
    },
    "externalTypes": {
      "Partial": "typescript"
    }
  },
  "quote": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "radar-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "RadarSeriesConfig": {
        "kind": "interface",
        "definition": "interface RadarSeriesConfig {\n  /** Key in data for this series */\n  dataKey: string;\n  /** Display name (shown in tooltip and legend) */\n  label: string;\n  /** Fill / stroke colour — CSS value */\n  color?: string;\n  /** Fill opacity (0–1) */\n  fillOpacity?: number;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "radial-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "RadialDataItem": {
        "kind": "interface",
        "definition": "interface RadialDataItem {\n  /** Display name */\n  name: string;\n  /** Numeric value */\n  value: number;\n  /** Ring fill colour */\n  color?: string;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "radio-button": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "rating": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "reasoning": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "resource-timeline": {
    "types": {
      "ResourceTimelineBar": {
        "kind": "interface",
        "definition": "interface ResourceTimelineBar {\n  /** A stable id for the bar. */\n  id: string;\n  /** When it starts, as 24-hour `HH:MM`. */\n  start: string;\n  /** When it ends, as 24-hour `HH:MM`. */\n  end: string;\n  /** A short label on the bar (\"Front desk\", \"Break\"). */\n  label?: string;\n  /** The bar's accent. Defaults to `neutral`. */\n  color?: ResourceTimelineColor;\n}",
        "description": "One stretch of time on a row: a booking, a meeting, a run.",
        "refs": [
          "ResourceTimelineColor"
        ]
      },
      "ResourceTimelineColor": {
        "kind": "type",
        "definition": "type ResourceTimelineColor =\n  \"neutral\" | \"coral\" | \"violet\" | \"cobalt\" | \"amber\" | \"gold\" | \"mint\";",
        "description": "The accents a bar can take, the core accent roles the calendar's events use."
      },
      "ResourceTimelineRow": {
        "kind": "interface",
        "definition": "interface ResourceTimelineRow {\n  /** A stable id for the row. */\n  id: string;\n  /** What the row is, shown in the label column. */\n  label: string;\n  /** The row's bars, in any order. */\n  bars: ResourceTimelineBar[];\n}",
        "description": "One row of the timeline: a person, a room, a machine.",
        "refs": [
          "ResourceTimelineBar"
        ]
      }
    },
    "externalTypes": {}
  },
  "rich-dropdown": {
    "types": {
      "RichDropdownOption": {
        "kind": "interface",
        "definition": "interface RichDropdownOption {\n  /** Display name of the option, rendered in its own heading face. */\n  label: string;\n  /** Stable identifier reported through `onValueChange`. */\n  value: string;\n  /**\n   * CSS font-family stack this option's headings use — the option name\n   * renders in it. Falls back to the theme's heading face when omitted.\n   */\n  headingFont?: string;\n  /**\n   * CSS font-family stack this option's body text uses — the detail line\n   * renders in it. Falls back to the theme's body face when omitted.\n   */\n  bodyFont?: string;\n  /** Key colour shown as the option's swatch dot — any valid CSS colour. */\n  color?: string;\n  /**\n   * Corner radius for the swatch, so the dot can carry the option's corner\n   * language too — a sharp-cornered look gets a square swatch. Any CSS\n   * radius value (`'0px'`, `'4px'`); the default is a full circle.\n   */\n  swatchRadius?: string;\n  /** One-line supporting text, typically the font pairing's names. */\n  description?: string;\n  /** Whether this option can be chosen. */\n  disabled?: boolean;\n}"
      }
    },
    "externalTypes": {}
  },
  "scatter-chart": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "ScatterDatasetConfig": {
        "kind": "interface",
        "definition": "interface ScatterDatasetConfig {\n  /** Display name for this dataset (shown in tooltip and legend) */\n  name: string;\n  /** Array of data points */\n  data: Record<string, unknown>[];\n  /** Fill colour */\n  color?: string;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "schedule-agenda": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "schedule-event-form": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "ScheduleCalendar": {
        "kind": "interface",
        "definition": "interface ScheduleCalendar {\n  id: string;\n  label: string;\n  color: ScheduleColor;\n  /** Whose calendar it is, when it is one person's. */\n  ownerId?: string;\n}",
        "description": "A calendar an event belongs to: a person's own, a team's, a holiday list.",
        "refs": [
          "ScheduleColor"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleEventFields": {
        "kind": "type",
        "definition": "type ScheduleEventFields = Pick<\n  ScheduleEvent,\n  \"title\" | \"start\" | \"end\" | \"allDay\" | \"calendarId\" | \"location\" | \"description\" | \"guests\"\n>;",
        "description": "What an event form edits: the event less its id and colour. Times are the\nstored wall-clock strings, an all-day event's `end` its last day. Guests\nride along unedited, so a form opened on a booked slot keeps who it was for.",
        "refs": [
          "ScheduleEvent"
        ]
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      }
    },
    "externalTypes": {
      "Pick": "typescript"
    }
  },
  "schedule-event-panel": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleCalendar": {
        "kind": "interface",
        "definition": "interface ScheduleCalendar {\n  id: string;\n  label: string;\n  color: ScheduleColor;\n  /** Whose calendar it is, when it is one person's. */\n  ownerId?: string;\n}",
        "description": "A calendar an event belongs to: a person's own, a team's, a holiday list.",
        "refs": [
          "ScheduleColor"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "SchedulePerson": {
        "kind": "interface",
        "definition": "interface SchedulePerson {\n  id: string;\n  name: string;\n  /** A portrait from the sample set, or nothing for initials. */\n  avatar?: string;\n  /** A short role line (\"Design lead\"). */\n  role?: string;\n  /** The team heading the person sits under in the people timeline. */\n  team?: string;\n  /** Working hours as `HH:mm` on the wall clock; outside them the timeline shades the row. */\n  workingHours?: { start: string; end: string };\n  /** The weekdays they work, 0 (Sunday) to 6. Monday to Friday when not set; the other days are shaded whole. */\n  workingDays?: number[];\n}",
        "description": "Someone who can be scheduled: a row in the people timeline, a guest on an event."
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      }
    },
    "externalTypes": {
      "Exclude": "typescript",
      "ReactNode": "react"
    }
  },
  "schedule-month": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "schedule-time-grid": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleEventKind": {
        "kind": "type",
        "definition": "type ScheduleEventKind = \"allday\" | \"timed\";",
        "description": "What an event is in a time grid: in the all-day lane, or at a time of day. A drag across the lane's edge turns one into the other."
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "schedule-timeline": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleCalendar": {
        "kind": "interface",
        "definition": "interface ScheduleCalendar {\n  id: string;\n  label: string;\n  color: ScheduleColor;\n  /** Whose calendar it is, when it is one person's. */\n  ownerId?: string;\n}",
        "description": "A calendar an event belongs to: a person's own, a team's, a holiday list.",
        "refs": [
          "ScheduleColor"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "SchedulePerson": {
        "kind": "interface",
        "definition": "interface SchedulePerson {\n  id: string;\n  name: string;\n  /** A portrait from the sample set, or nothing for initials. */\n  avatar?: string;\n  /** A short role line (\"Design lead\"). */\n  role?: string;\n  /** The team heading the person sits under in the people timeline. */\n  team?: string;\n  /** Working hours as `HH:mm` on the wall clock; outside them the timeline shades the row. */\n  workingHours?: { start: string; end: string };\n  /** The weekdays they work, 0 (Sunday) to 6. Monday to Friday when not set; the other days are shaded whole. */\n  workingDays?: number[];\n}",
        "description": "Someone who can be scheduled: a row in the people timeline, a guest on an event."
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "schedule-toolbar": {
    "types": {
      "ScheduleToolbarAction": {
        "kind": "interface",
        "definition": "interface ScheduleToolbarAction {\n  /** What the action does: the button's label, and its name and tooltip when the bar folds it to an icon. */\n  label: string;\n  /** Material Symbol name (string) or custom element, beside the label and alone when folded. Defaults to `add`. */\n  icon?: React.ReactNode;\n  /** Runs the action. */\n  onSelect: () => void;\n  /** Whether the action is unavailable. */\n  disabled?: boolean;\n}",
        "description": "The bar's primary action: TableToolbar's action, less the id and menu a single action does not need."
      },
      "ScheduleToolbarFold": {
        "kind": "type",
        "definition": "type ScheduleToolbarFold = 'full' | 'select' | 'folded';",
        "description": "How much room the bar has: the full row, the views as a dropdown, or the folded phone bar."
      },
      "ScheduleToolbarView": {
        "kind": "interface",
        "definition": "interface ScheduleToolbarView {\n  /** The view's value, handed to `onViewChange`. */\n  value: string;\n  /** Its name in the picker. */\n  label: string;\n}",
        "description": "One view the bar offers: Day, Week, Month."
      }
    },
    "externalTypes": {
      "HTMLElement": "typescript",
      "ReactNode": "react",
      "RefObject": "react"
    }
  },
  "schedule-year": {
    "types": {
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {}
  },
  "scheduler": {
    "types": {
      "DayString": {
        "kind": "type",
        "definition": "type DayString = string;",
        "description": "A wall-clock day, `YYYY-MM-DD`."
      },
      "Interval": {
        "kind": "interface",
        "definition": "interface Interval {\n  start: Stamp;\n  end: Stamp;\n}",
        "description": "A stretch of time, end exclusive.",
        "refs": [
          "Stamp"
        ]
      },
      "ResolvedEvent": {
        "kind": "interface",
        "definition": "interface ResolvedEvent extends Interval {\n  event: ScheduleEvent;\n  color: ScheduleColor;\n  /** Runs over a whole day or more: drawn in the all-day lane, not on the hour grid. */\n  spansDays: boolean;\n}",
        "description": "An event with its interval worked out once, the shape every layout reads.",
        "refs": [
          "Interval",
          "ScheduleColor",
          "ScheduleEvent"
        ]
      },
      "ScheduleAgendaProps": {
        "kind": "component-props",
        "component": "ScheduleAgenda",
        "see": "get_component(\"ScheduleAgenda\")"
      },
      "ScheduleCalendar": {
        "kind": "interface",
        "definition": "interface ScheduleCalendar {\n  id: string;\n  label: string;\n  color: ScheduleColor;\n  /** Whose calendar it is, when it is one person's. */\n  ownerId?: string;\n}",
        "description": "A calendar an event belongs to: a person's own, a team's, a holiday list.",
        "refs": [
          "ScheduleColor"
        ]
      },
      "ScheduleColor": {
        "kind": "type",
        "definition": "type ScheduleColor = (typeof SCHEDULE_COLORS)[number];"
      },
      "ScheduleEvent": {
        "kind": "interface",
        "definition": "interface ScheduleEvent {\n  id: string;\n  title: string;\n  /** `YYYY-MM-DDTHH:mm`, or `YYYY-MM-DD` for an all-day event. */\n  start: StampString | DayString;\n  /** End, exclusive: `YYYY-MM-DDTHH:mm`, or for an all-day event the last day, inclusive. */\n  end: StampString | DayString;\n  allDay?: boolean;\n  calendarId: string;\n  /** Overrides the calendar's colour for this one event. */\n  color?: ScheduleColor;\n  location?: string;\n  description?: string;\n  guests?: ScheduleGuest[];\n  /** Shown as tentative: a dashed edge, like GanttChart's projected bars. */\n  tentative?: boolean;\n  /** Fixed where it is: no drag or key moves, stretches or deletes it, in any view. It still opens. */\n  locked?: boolean;\n}",
        "description": "One event. Times are wall-clock strings; `allDay` events give days only.",
        "refs": [
          "DayString",
          "ScheduleColor",
          "ScheduleGuest",
          "StampString"
        ]
      },
      "ScheduleEventFields": {
        "kind": "type",
        "definition": "type ScheduleEventFields = Pick<\n  ScheduleEvent,\n  \"title\" | \"start\" | \"end\" | \"allDay\" | \"calendarId\" | \"location\" | \"description\" | \"guests\"\n>;",
        "description": "What an event form edits: the event less its id and colour. Times are the\nstored wall-clock strings, an all-day event's `end` its last day. Guests\nride along unedited, so a form opened on a booked slot keeps who it was for.",
        "refs": [
          "ScheduleEvent"
        ]
      },
      "ScheduleEventFormProps": {
        "kind": "component-props",
        "component": "ScheduleEventForm",
        "see": "get_component(\"ScheduleEventForm\")"
      },
      "ScheduleEventKind": {
        "kind": "type",
        "definition": "type ScheduleEventKind = \"allday\" | \"timed\";",
        "description": "What an event is in a time grid: in the all-day lane, or at a time of day. A drag across the lane's edge turns one into the other."
      },
      "ScheduleEventPanelProps": {
        "kind": "component-props",
        "component": "ScheduleEventPanel",
        "see": "get_component(\"ScheduleEventPanel\")"
      },
      "ScheduleGuest": {
        "kind": "interface",
        "definition": "interface ScheduleGuest {\n  personId: string;\n  response: ScheduleResponse;\n  /** The person who sent the invitation. */\n  organizer?: boolean;\n}",
        "refs": [
          "ScheduleResponse"
        ]
      },
      "ScheduleMonthProps": {
        "kind": "component-props",
        "component": "ScheduleMonth",
        "see": "get_component(\"ScheduleMonth\")"
      },
      "SchedulePerson": {
        "kind": "interface",
        "definition": "interface SchedulePerson {\n  id: string;\n  name: string;\n  /** A portrait from the sample set, or nothing for initials. */\n  avatar?: string;\n  /** A short role line (\"Design lead\"). */\n  role?: string;\n  /** The team heading the person sits under in the people timeline. */\n  team?: string;\n  /** Working hours as `HH:mm` on the wall clock; outside them the timeline shades the row. */\n  workingHours?: { start: string; end: string };\n  /** The weekdays they work, 0 (Sunday) to 6. Monday to Friday when not set; the other days are shaded whole. */\n  workingDays?: number[];\n}",
        "description": "Someone who can be scheduled: a row in the people timeline, a guest on an event."
      },
      "SchedulerAgendaProps": {
        "kind": "type",
        "definition": "type SchedulerAgendaProps = Partial<Omit<ScheduleAgendaProps, SchedulerViewOwned | 'weekStartsOn' | 'onEmptyTodayPress'>>;",
        "description": "The ScheduleAgenda options a Scheduler passes through untouched (`agendaProps`).",
        "refs": [
          "ScheduleAgendaProps",
          "SchedulerViewOwned"
        ]
      },
      "ScheduleResponse": {
        "kind": "type",
        "definition": "type ScheduleResponse = \"yes\" | \"no\" | \"maybe\" | \"awaiting\";",
        "description": "A guest's answer to an invitation."
      },
      "SchedulerEventFormProps": {
        "kind": "type",
        "definition": "type SchedulerEventFormProps = Partial<\n  Omit<ScheduleEventFormProps, 'defaultValue' | 'calendars' | 'onSave' | 'onCancel' | 'quick' | 'locale' | 'ref'>\n>;",
        "description": "The ScheduleEventForm options a Scheduler passes through untouched (`eventFormProps`): its labels and step, not the fields or Save.",
        "refs": [
          "ScheduleEventFormProps"
        ]
      },
      "SchedulerEventPanelProps": {
        "kind": "type",
        "definition": "type SchedulerEventPanelProps = Partial<\n  Omit<\n    ScheduleEventPanelProps,\n    | 'event'\n    | 'people'\n    | 'calendars'\n    | 'viewerId'\n    | 'locale'\n    | 'onEdit'\n    | 'onDuplicate'\n    | 'onColorChange'\n    | 'onDelete'\n    | 'onClose'\n    | 'onRespond'\n    | 'ref'\n  >\n>;",
        "description": "The ScheduleEventPanel options a Scheduler passes through untouched (`eventPanelProps`): its labels, not the event or its actions.",
        "refs": [
          "ScheduleEventPanelProps"
        ]
      },
      "SchedulerMonthProps": {
        "kind": "type",
        "definition": "type SchedulerMonthProps = Partial<Omit<ScheduleMonthProps, SchedulerViewOwned | 'month' | 'weekStartsOn'>>;",
        "description": "The ScheduleMonth options a Scheduler passes through untouched (`monthProps`).",
        "refs": [
          "ScheduleMonthProps",
          "SchedulerViewOwned"
        ]
      },
      "SchedulerTimeGridProps": {
        "kind": "type",
        "definition": "type SchedulerTimeGridProps = Partial<Omit<ScheduleTimeGridProps, SchedulerViewOwned>>;",
        "description": "The ScheduleTimeGrid options a Scheduler passes through untouched (`timeGridProps`): its step, opening hour, zone and labels.",
        "refs": [
          "ScheduleTimeGridProps",
          "SchedulerViewOwned"
        ]
      },
      "SchedulerTimelineProps": {
        "kind": "type",
        "definition": "type SchedulerTimelineProps = Partial<\n  Omit<ScheduleTimelineProps, SchedulerViewOwned | 'people' | 'calendars' | 'onEventReassign' | 'onFreePress'>\n>;",
        "description": "The ScheduleTimeline options a Scheduler passes through untouched (`timelineProps`).",
        "refs": [
          "ScheduleTimelineProps",
          "SchedulerViewOwned"
        ]
      },
      "SchedulerToolbarProps": {
        "kind": "type",
        "definition": "type SchedulerToolbarProps = Partial<\n  Omit<\n    ScheduleToolbarProps,\n    | 'title'\n    | 'titleAs'\n    | 'onToday'\n    | 'onStep'\n    | 'todayLabel'\n    | 'previousLabel'\n    | 'nextLabel'\n    | 'views'\n    | 'view'\n    | 'defaultView'\n    | 'onViewChange'\n    | 'primaryAction'\n    | 'actions'\n    | 'sidebarOpen'\n    | 'onSidebarOpenChange'\n    | 'sidebarLabel'\n    | 'shortcutScope'\n    | 'shortcutGroup'\n    | 'size'\n    | 'fold'\n    | 'onFoldChange'\n    | 'ref'\n  >\n>;",
        "description": "The ScheduleToolbar options a Scheduler passes through untouched (`toolbarProps`): its labels and title press, not what the Scheduler drives.",
        "refs": [
          "ScheduleToolbarProps"
        ]
      },
      "SchedulerView": {
        "kind": "type",
        "definition": "type SchedulerView = 'day' | '3day' | 'week' | 'month' | 'year' | 'agenda' | 'timeline';",
        "description": "A layout the Scheduler can show: the time grid at one, three or seven days, the month, the year, the agenda, or the people timeline."
      },
      "SchedulerViewOwned": {
        "kind": "type",
        "definition": "type SchedulerViewOwned =\n  | 'from'\n  | 'days'\n  | 'events'\n  | 'now'\n  | 'locale'\n  | 'bare'\n  | 'fit'\n  | 'readOnly'\n  | 'openEventId'\n  | 'defaultOpenEventId'\n  | 'onOpenEventIdChange'\n  | 'renderEventPanel'\n  | 'draftEventId'\n  | 'onEventChange'\n  | 'onEventCreate'\n  | 'onEmptyPress'\n  | 'onEventDelete'\n  | 'onDayPress'\n  | 'ref';",
        "description": "The props of a view the Scheduler wires itself: its range, its events, the open event, the draft and every change."
      },
      "SchedulerYearProps": {
        "kind": "type",
        "definition": "type SchedulerYearProps = Partial<\n  Omit<\n    ScheduleYearProps,\n    'year' | 'value' | 'today' | 'locale' | 'weekStartsOn' | 'bare' | 'isDateMarked' | 'onDateSelect' | 'onMonthPress' | 'ref'\n  >\n>;",
        "description": "The ScheduleYear options a Scheduler passes through untouched (`yearProps`).",
        "refs": [
          "ScheduleYearProps"
        ]
      },
      "ScheduleTimeGridProps": {
        "kind": "component-props",
        "component": "ScheduleTimeGrid",
        "see": "get_component(\"ScheduleTimeGrid\")"
      },
      "ScheduleTimelineProps": {
        "kind": "component-props",
        "component": "ScheduleTimeline",
        "see": "get_component(\"ScheduleTimeline\")"
      },
      "ScheduleToolbarProps": {
        "kind": "component-props",
        "component": "ScheduleToolbar",
        "see": "get_component(\"ScheduleToolbar\")"
      },
      "ScheduleYearProps": {
        "kind": "component-props",
        "component": "ScheduleYear",
        "see": "get_component(\"ScheduleYear\")"
      },
      "Stamp": {
        "kind": "type",
        "definition": "type Stamp = number;",
        "description": "Minutes since 1970-01-01T00:00 on the wall clock."
      },
      "StampString": {
        "kind": "type",
        "definition": "type StampString = string;",
        "description": "A wall-clock moment, `YYYY-MM-DDTHH:mm`."
      },
      "Weekday": {
        "kind": "type",
        "definition": "type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;",
        "description": "A day of the week as `Date.getDay()` numbers it: 0 is Sunday, 6 is Saturday."
      }
    },
    "externalTypes": {
      "Omit": "typescript",
      "Partial": "typescript",
      "Pick": "typescript",
      "ReactNode": "react"
    }
  },
  "section-title": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "segmented-control": {
    "types": {
      "Segment": {
        "kind": "interface",
        "definition": "interface Segment {\n  /** Unique value for this segment */\n  value: string;\n  /** Display label */\n  label: string;\n  /** Optional icon — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n  /** Whether disabled */\n  disabled?: boolean;\n  /**\n   * A status the choice itself means. When this segment is selected, the pill\n   * takes that status's colours (`--color-status-*`) in place of the action\n   * colour, for a set whose options are statuses (Present, Late, Absent).\n   * Idle segments, hover and the focus ring are unchanged.\n   */\n  status?: SegmentStatus;\n  /** The id of the `role=\"tabpanel\"` element this segment shows, written as its `aria-controls`. The consumer renders the panels. */\n  panelId?: string;\n}",
        "refs": [
          "SegmentStatus"
        ]
      },
      "SegmentStatus": {
        "kind": "type",
        "definition": "type SegmentStatus = 'positive' | 'warning' | 'error' | 'info';",
        "description": "The status roles a segment can mean (see `Segment.status`)."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "selection-card": {
    "types": {
      "SelectionCardOption": {
        "kind": "interface",
        "definition": "interface SelectionCardOption {\n  /** Unique value for this option */\n  value: string;\n  /** Primary label */\n  label: string;\n  /** Optional description text below the label */\n  description?: string;\n  /** A mark at the card's start: a Material Symbol by name, or a node such as an `Icon`, an `Avatar`, a company's logo. Decorative: the label names it. */\n  icon?: string | React.ReactNode;\n  /** A picture of the choice across the top of the card, above its words: a drawing of a layout, a photograph, an `<img>`. Its corners are clipped to `--radius-200`, one step inside the card's. Decorative: the label names it. */\n  media?: React.ReactNode;\n  /**\n   * Content at the end of the label's line, set apart from it: a price, a\n   * plan's seat count, a figure. Read as part of the card's name.\n   */\n  meta?: React.ReactNode;\n  /** A mark beside the label, such as a `Badge` saying \"Current\". Read as part of the card's name. */\n  badge?: React.ReactNode;\n  /** Whether this option is disabled */\n  disabled?: boolean;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "shader-field": {
    "types": {
      "ShaderBlob": {
        "kind": "interface",
        "definition": "interface ShaderBlob {\n  /**\n   * Semantic colour token, read from the canvas's computed style at runtime,\n   * so the field re-themes with `data-theme` and with any scoped custom-\n   * property override. A token nothing defines resolves to no colour — an\n   * invisible source, never an error.\n   */\n  token: string;\n  /** Disc diameter in container-width units. */\n  size: number;\n  /** Centre offset from the container centre, width units. */\n  cx: number;\n  /** Centre offset from the container centre, width units. */\n  cy: number;\n  /** Drift cycle in seconds, before `speed` is applied. */\n  period: number;\n  /** Phase offset, so sources never move in lockstep. */\n  phase: number;\n  /**\n   * Emission weight. Positive emits light; negative absorbs it, giving a\n   * shadow that occludes whatever shines behind it.\n   */\n  weight: number;\n}",
        "description": "One light source in the field.\n\nThe coordinate space is the shader's (see field.glsl): origin at the\ncontainer centre, one unit = container width, y running downward. Centres\nare constants — nothing here is recomputed on resize."
      },
      "ShaderFieldStatus": {
        "kind": "type",
        "definition": "type ShaderFieldStatus = 'pending' | 'active' | 'unavailable';",
        "description": "How the renderer has resolved.\n\n`pending` is the one that matters to a caller: the context is still coming\nup, so neither the field nor a fallback should be painted yet — showing a\nfallback here and swapping it a frame later reads as two backgrounds loading\nin sequence."
      },
      "ShaderParams": {
        "kind": "interface",
        "definition": "interface ShaderParams {\n  /** Overall opacity of the field, 0.1–1. */\n  intensity: number;\n  /** Domain-warp strength: how much fbm noise bends the field, 0–0.5. */\n  warp: number;\n  /** Noise frequency. Higher values give finer, busier structure, 0.5–6. */\n  scale: number;\n  /** Drift-rate multiplier on every blob's period, 0–4. */\n  speed: number;\n  /** Dither/film-grain amplitude, 0–0.4. Also what kills 8-bit banding. */\n  grain: number;\n  /** Anisotropic stretch: 0 renders discs, 1 renders diagonal streams, 0–1. */\n  streak: number;\n  /**\n   * Cursor-wake strength, 0–1. Defaults to 0 — the interaction is built and\n   * dormant, not absent. Raising it turns on the swirl and glow trail, and\n   * with them the loop's step up from 30fps to 60fps while a wake is alive.\n   */\n  react: number;\n  /**\n   * How much the composition resists shrinking with the container, 0–1.\n   *\n   * At 0 — the behaviour a CSS blob layer has — the whole\n   * field is fitted to whatever width it is given, so a phone shows the\n   * entire composition at phone scale: every source small, and more of them\n   * crowded into view than the look was built for. At 1 the field holds the\n   * scale it was composed at (`REFERENCE_WIDTH`) and a narrower container\n   * crops into it instead. Values between blend the two geometrically,\n   * keeping some of the shrink so colours still bleed together on a small\n   * screen. Above the reference width it does nothing.\n   *\n   * The default sits between the two, which suits a full-viewport background,\n   * read on a phone as a scene rather than a diagram; set it to 0 wherever\n   * the point is to see the whole composition, such as a small demo tile.\n   */\n  crop: number;\n}",
        "description": "The eight tuneable properties of the field."
      }
    },
    "externalTypes": {
      "Partial": "typescript"
    }
  },
  "shader-scene": {
    "types": {
      "ShaderSceneId": {
        "kind": "type",
        "definition": "type ShaderSceneId = 'horizon' | 'rift' | 'glyphs' | 'prism' | 'meteors' | 'waves' | 'aurora' | 'highway' | 'ocean' | 'sky' | 'galaxy' | 'tide';",
        "description": "The scenes the library ships, picked by id."
      },
      "ShaderSceneParamSpec": {
        "kind": "type",
        "definition": "type ShaderSceneParamSpec = {\n  /** The setting's name: a GLSL identifier, which the scene reads as `uniform float u_<key>`. */\n  key: string;\n  /** The name a host prints beside the slider. */\n  label: string;\n  /** The lowest value the slider offers. */\n  min: number;\n  /** The highest value the slider offers. */\n  max: number;\n  /** The slider's step. */\n  step: number;\n  /** The value the scene takes when `params` does not set this key. */\n  default: number;\n};",
        "description": "One numeric setting of a scene, drawn as a slider by a host that offers controls."
      },
      "ShaderScenePassSetting": {
        "kind": "type",
        "definition": "type ShaderScenePassSetting = {\n  /** Run the pass. Each pass has its own default. */\n  on?: boolean;\n  /** The pass's settings, merged over its defaults. */\n  params?: Partial<Record<string, number>>;\n};",
        "description": "One finishing pass's setting: whether it runs, and its own settings."
      },
      "ShaderSceneSource": {
        "kind": "type",
        "definition": "type ShaderSceneSource = {\n  /**\n   * The colour custom properties the scene reads, resolved from the live\n   * cascade at the scene into `u_col[0..]` in this order, eight at most.\n   * Name the `--color-ambient-*` roles and the scene re-themes with the page.\n   */\n  colours: string[];\n  /**\n   * `dark` for a scene that only adds light and so only reads on a dark\n   * ground. On a light page its light is computed against a near-black\n   * ground of its own and laid onto the page as colour, its brightest\n   * marks as a deepened ink of the scene's first colour. A scene\n   * without it paints for both modes itself, from the page ground\n   * (`u_ground`).\n   */\n  mode?: \"dark\";\n  /**\n   * A ramp of characters, thin to heavy, for a scene that prints type. It\n   * is drawn once into a strip texture in the theme's code face\n   * (`--font-family-code`) and reaches the GLSL as `u_glyphs`, with the\n   * number of characters in `u_glyphCount`.\n   */\n  glyphs?: string;\n  /**\n   * The most drawing-buffer pixels per CSS pixel the scene may use, for a\n   * scene with detail finer than soft light (type, points). Defaults to 1;\n   * the ratio in use reaches the GLSL as `u_ratio`.\n   */\n  pixelRatio?: number;\n  /** The scene's settings. Each arrives in the GLSL as `uniform float u_<key>`, declared for you. */\n  params: ShaderSceneParamSpec[];\n  /**\n   * GLSL ES 3.00 defining `vec3 scene(vec2 uv, float t)`, which returns the\n   * pixel's linear colour over the ground (`u_ground`). `uv` runs 0 to 1\n   * from the bottom left and `t` is the scene's clock in seconds. The\n   * uniforms and the noise helpers are declared before it.\n   */\n  glsl: string;\n};",
        "description": "A scene of your own, as ShaderScene's `scene` prop takes it: the colour\nroles it reads, its settings, and the GLSL that paints it. Hold it at\nmodule scope or pass it inline; the program is rebuilt only when its\ncontent changes.",
        "refs": [
          "ShaderSceneParamSpec"
        ]
      },
      "ShaderSceneStatus": {
        "kind": "type",
        "definition": "type ShaderSceneStatus = 'pending' | 'active' | 'unavailable';",
        "description": "How the scene resolved, the same three states ShaderField reports.\n`pending` while the GL context comes up (bounded by a watchdog), `active`\nonce a frame has painted, `unavailable` when it is disabled, WebGL2\ncannot run it or its context is lost (it returns to `active` when the\ncontext comes back, or after it rebuilds on a fresh canvas once it is\nnear the screen, passing through `pending`)."
      },
      "Values": {
        "kind": "type",
        "definition": "type Values = {\n  speed: number;\n  scene: Record<string, number>;\n  passes: Record<string, { on: boolean; params: Record<string, number> }>;\n};",
        "description": "What the canvas reads every frame. A ref holds it, so a drag never renders."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "Record": "typescript",
      "RefObject": "react"
    }
  },
  "side-nav": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "SideNavEntry": {
        "kind": "type",
        "definition": "type SideNavEntry = SideNavItem | SideNavSection;",
        "description": "A top-level entry: a row, or a section of rows.",
        "refs": [
          "SideNavItem",
          "SideNavSection"
        ]
      },
      "SideNavItem": {
        "kind": "interface",
        "definition": "interface SideNavItem {\n  /** Row text. */\n  label: string;\n  /** Link destination — every row is a real link. */\n  href: string;\n  /** Stable identity for expansion state and aria wiring. Defaults to `href`. */\n  id?: string;\n  /** Child rows, indented one level. Nesting is supported three levels deep. */\n  items?: SideNavItem[];\n  /**\n   * When false, an item with children renders no toggle and its children stay\n   * visible — a permanent group rather than a collapsible section.\n   * @default true\n   */\n  collapsible?: boolean;\n  /**\n   * Forces the current-page treatment on this row regardless of the exact\n   * match against `currentHref` — for prefix-matched sections that should\n   * stay current on their child routes.\n   */\n  current?: boolean;\n  /** A short tag after the label, such as \"New\" or \"Beta\", drawn as a neutral Badge. */\n  badge?: string;\n  /** Icon before the label — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n}"
      },
      "SideNavSection": {
        "kind": "interface",
        "definition": "interface SideNavSection {\n  /** Marks the entry as a section rather than a row. */\n  type: 'section';\n  /** The section's heading. */\n  label: string;\n  /** The section's rows. */\n  items: SideNavItem[];\n  /**\n   * Stable identity for its expansion state. Defaults to the label. In\n   * `expandedIds`, `defaultExpandedIds` and `onExpandedChange` a section\n   * appears as `section:<id>`, so its id never collides with a row's.\n   */\n  id?: string;\n  /**\n   * Let the reader fold the section under its heading. Unlike a row with\n   * `items`, which folds unless told not to, a section is a plain label\n   * unless told to fold.\n   * @default false\n   */\n  collapsible?: boolean;\n}",
        "description": "A titled section of rows: a heading over its items, the way a long\ndocumentation sidebar groups its pages. Sections sit only at the top\nlevel; their items nest like any others.",
        "refs": [
          "SideNavItem"
        ]
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "HTMLElement": "typescript",
      "MouseEvent": "react",
      "ReactNode": "react"
    }
  },
  "signature-pad": {
    "types": {
      "SignatureValue": {
        "kind": "type",
        "definition": "type SignatureValue = {\n  /** Whether it was drawn or typed. */\n  kind: 'drawn' | 'typed';\n  /** The signature as a standalone SVG document in `currentColor`, so it scales and prints. */\n  svg: string;\n  /** The typed name, for a typed signature. */\n  text?: string;\n  /** Renders the signature to a PNG on demand, at twice its size. */\n  png: () => Promise<Blob>;\n};",
        "description": "A signature as the pad hands it over."
      }
    },
    "externalTypes": {
      "Blob": "typescript",
      "Promise": "typescript",
      "ReactNode": "react"
    }
  },
  "site-footer": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "SiteFooterColumn": {
        "kind": "interface",
        "definition": "interface SiteFooterColumn {\n  /** The column's heading, e.g. \"Docs\". */\n  label: string;\n  /** Its links, in order. */\n  links: SiteFooterLink[];\n}",
        "description": "A labelled column of footer links.",
        "refs": [
          "SiteFooterLink"
        ]
      },
      "SiteFooterLink": {
        "kind": "interface",
        "definition": "interface SiteFooterLink {\n  /** Link text. */\n  label: string;\n  /** Where it goes. */\n  href: string;\n  /** The link leaves the site: it opens in a new tab and says so. */\n  external?: boolean;\n}",
        "description": "One link in a footer column."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "site-header": {
    "types": {
      "DrillMenuEntry": {
        "kind": "type",
        "definition": "type DrillMenuEntry = DrillMenuItem | DrillMenuSection;",
        "description": "An entry on a level: a row, or a section of rows.",
        "refs": [
          "DrillMenuItem",
          "DrillMenuSection"
        ]
      },
      "DrillMenuItem": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "DrillMenuSection": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "MegaMenuItem": {
        "kind": "component-props",
        "component": "MegaMenu",
        "see": "get_component(\"MegaMenu\")"
      },
      "MegaMenuShowcase": {
        "kind": "component-props",
        "component": "MegaMenu",
        "see": "get_component(\"MegaMenu\")"
      },
      "SiteHeaderDrawerItem": {
        "kind": "interface",
        "definition": "interface SiteHeaderDrawerItem {\n  /** Where the row links; on a row with `items`, the overview row's destination. */\n  href: string;\n  /** Row text. */\n  label: string;\n  /** A second line under the label. */\n  description?: string;\n  /** Icon before the label: a Material Symbol name or a custom element. */\n  icon?: string | React.ReactNode;\n  /** The pages on the level this row opens. */\n  items?: SiteHeaderDrawerItem[];\n}",
        "description": "A page in a section's drawer level. One with `items` drills into a level\nof its own (a category of pages), opening with an overview row to `href`."
      },
      "SiteHeaderSection": {
        "kind": "interface",
        "definition": "interface SiteHeaderSection {\n  /** A stable key for the section. */\n  id: string;\n  /** The pill's text. */\n  label: string;\n  /** The section's landing page: where a click on the pill goes. */\n  href: string;\n  /**\n   * A mega menu for the section. Hovering or focusing the pill opens it; its\n   * items are also the section's sub-list in the drawer.\n   */\n  mega?: {\n    /** The panel's link rows. */\n    items: MegaMenuItem[];\n    /** A featured card beside the rows. */\n    showcase?: MegaMenuShowcase;\n  };\n  /**\n   * The section's sub-list in the drawer, when it should differ from its\n   * menu's items: a page that needs a wide screen, say, left out of the\n   * drawer that only narrow screens see. Defaults to the menu's items.\n   */\n  drawerItems?: SiteHeaderDrawerItem[];\n  /**\n   * Marks the section as the one being viewed. Left unset, the header works\n   * it out from `currentHref`: the section's own page, a page under it, or\n   * any page its menu lists.\n   */\n  current?: boolean;\n  /**\n   * Opens the section's page in a new tab, for a page a reader keeps beside\n   * the site, such as a playground. The pill and the drawer's row wear the\n   * external arrow, and the pill carries `newTabLabel` in its name.\n   */\n  external?: boolean;\n}",
        "description": "One top-level section of the site: a pill in the bar, a row in the drawer.",
        "refs": [
          "MegaMenuItem",
          "MegaMenuShowcase",
          "SiteHeaderDrawerItem"
        ]
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "site-layout": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "source-chip": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "source-trail": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "SourceTrailItem": {
        "kind": "interface",
        "definition": "interface SourceTrailItem {\n  /** The source name, passed through to the row's SourceChip. */\n  title: string;\n  /** Optional link to the source — the chip renders as an anchor. */\n  href?: string;\n  /** Leading icon for the chip — a Material Symbol name (string) or custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** Where the visit has got to. Drives the row's indicator; defaults to done. */\n  status?: SourceTrailStatus;\n  /** Supporting line, e.g. what the source contributed to the answer. */\n  detail?: string;\n}",
        "description": "One source the agent opened while answering.",
        "refs": [
          "SourceTrailStatus"
        ]
      },
      "SourceTrailStatus": {
        "kind": "type",
        "definition": "type SourceTrailStatus = 'pending' | 'active' | 'done';"
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "split-button": {
    "types": {
      "DropdownMenuEntry": {
        "kind": "type",
        "definition": "type DropdownMenuEntry =\n  | DropdownMenuItem\n  | DropdownMenuSeparator\n  | DropdownMenuGroup;",
        "refs": [
          "DropdownMenuGroup",
          "DropdownMenuItem",
          "DropdownMenuSeparator"
        ]
      },
      "DropdownMenuGroup": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuItem": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      },
      "DropdownMenuSeparator": {
        "kind": "component-props",
        "component": "DropdownMenu",
        "see": "get_component(\"DropdownMenu\")"
      }
    },
    "externalTypes": {
      "HTMLButtonElement": "typescript",
      "MouseEventHandler": "react",
      "ReactNode": "react"
    }
  },
  "split-pane": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "stack": {
    "types": {
      "StackGap": {
        "kind": "type",
        "definition": "type StackGap = '050' | '100' | '200' | '300' | '400' | '500' | '1000' | '1500' | '2000' | '3000';",
        "description": "A step on the gap scale, as the `--gap-*` token it names."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "stacked-bar-chart": {
    "types": {
      "BarSeriesConfig": {
        "kind": "interface",
        "definition": "interface BarSeriesConfig {\n  /** Key in data for this series */\n  dataKey: string;\n  /** Display name (shown in the tooltip and the legend) */\n  label: string;\n  /** Bar fill colour */\n  color?: string;\n}"
      },
      "ChartActiveHandler": {
        "kind": "type",
        "definition": "type ChartActiveHandler = (\n  datum: Record<string, unknown> | null,\n  index: number | null,\n) => void;",
        "description": "The `onActiveChange` callback of the charts drawn from one `data` array\nover a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row\nof `data` and its index, or `null, null` when no point is active."
      },
      "ChartMarker": {
        "kind": "interface",
        "definition": "interface ChartMarker {\n  /** The category it sits on: one of the chart's `xKey` values, as the data spells it. One that is not in the data draws nothing. */\n  at: string | number;\n  /** A few words over the line: \"Today\". Left out, the line stands alone. */\n  label?: string;\n}",
        "description": "A point on a chart's category axis worth pointing at: where today falls in a schedule, when a term renews."
      },
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "stat": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "stepper": {
    "types": {
      "StepperStep": {
        "kind": "type",
        "definition": "type StepperStep = {\n  /** Step label shown beside or below the indicator */\n  label: string;\n  /** Optional supporting line rendered under the label */\n  description?: string;\n};",
        "description": "A single step in a Stepper flow."
      }
    },
    "externalTypes": {}
  },
  "sub-nav-panel": {
    "types": {
      "AppShellSize": {
        "kind": "type",
        "definition": "type AppShellSize = 'default' | 'compact';",
        "description": "The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px."
      },
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "SubNavPanelItem": {
        "kind": "interface",
        "definition": "interface SubNavPanelItem {\n  /** Unique key for this item */\n  key: string;\n  /** Display label */\n  label: string;\n  /** Renders the item as a real link to this URL instead of a button. Ignored when the item has children, whose row is the accordion toggle: only an AppSidebar top-level item with children is a link that also opens them */\n  href?: string;\n  /** Click handler — also fires on a link item, so a consumer can route client-side */\n  onClick?: () => void;\n  /** Trailing pill, e.g. unread items. A count takes the count badge colours; a word stays a quiet pill */\n  badge?: string | number;\n  /** A second line under the label, such as what a choice does */\n  description?: string;\n  /** Icon before the label: a Material Symbol name (string) or a custom element, such as a swatch */\n  icon?: string | React.ReactNode;\n  /** In a list of choices, whether this row is the chosen one: true carries the chosen mark, and either value sets `aria-pressed`. Picking a choice is an action, so the panel stays open */\n  selected?: boolean;\n  /** Group heading this item sits under; consecutive items sharing a group render beneath one heading */\n  group?: string;\n  /** Nested items — turns this row into an accordion. One level deep: grandchildren are not rendered */\n  children?: SubNavPanelItem[];\n}"
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "table": {
    "types": {
      "TableColumn": {
        "kind": "interface",
        "definition": "interface TableColumn {\n  /** Unique column identifier, used as the key into each row's cells */\n  key: string;\n  /** Header label displayed in the column header */\n  header: React.ReactNode;\n  /** Optional column width (CSS value like '200px', '30%', 'auto') */\n  width?: string;\n  /** Text alignment for cells in this column. `start` (the default) and `end` follow the reading direction, so a number column set to `end` sits right in English and left in Arabic; `left` and `right` are screen sides. */\n  align?: 'start' | 'center' | 'end' | 'left' | 'right';\n  /** The column's current sort, the direction DataTable's sorts use, set as `aria-sort` on its header so a screen reader announces it while reading the column. Leave unset on unsorted columns. */\n  sort?: 'asc' | 'desc';\n  /** Whether this column names each row. Its cells render as row headers (`<th scope=\"row\">`), so moving along a row announces which record it is. */\n  rowHeader?: boolean;\n  /** Set the column's cells in the code face, wrapping long values at any character: for prop names, types, defaults, tokens and other code a reference table lists. */\n  mono?: boolean;\n  /** Keeps the column's cells on one line, never broken at a space or a hyphen, with digits of one width so figures line up: for ids, dates and amounts. */\n  noWrap?: boolean;\n}"
      },
      "TableRow": {
        "kind": "interface",
        "definition": "interface TableRow {\n  /** Unique row identifier */\n  id: string;\n  /** Cell values keyed by column key — each accepts any React node */\n  cells: Record<string, React.ReactNode>;\n  /** Whether the row is selected, drawn with the table's selected-row tint. */\n  selected?: boolean;\n  /** `heading` opens a group of rows in the emphasis weight; `total` is a row the ones above add up to, in the emphasis weight under a heavier rule. */\n  variant?: 'default' | 'heading' | 'total';\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "table-toolbar": {
    "types": {
      "DataTableFilter": {
        "kind": "type",
        "definition": "type DataTableFilter = Filter;",
        "description": "One filter condition on one column, as the table and TableToolbar share it.",
        "refs": [
          "Filter"
        ]
      },
      "DataTableFilterLabels": {
        "kind": "type",
        "definition": "type DataTableFilterLabels = FilterLabels;",
        "description": "Every word a filter shows or announces, each defaulting to English.",
        "refs": [
          "FilterLabels"
        ]
      },
      "DataTableSort": {
        "kind": "interface",
        "definition": "interface DataTableSort {\n  /** The column being sorted. */\n  key: string;\n  /** Sort direction. */\n  direction: 'asc' | 'desc';\n}"
      },
      "DataTableView": {
        "kind": "component-props",
        "component": "DataTable",
        "see": "get_component(\"DataTable\")"
      },
      "DropdownOption": {
        "kind": "component-props",
        "component": "Dropdown",
        "see": "get_component(\"Dropdown\")"
      },
      "Filter": {
        "kind": "interface",
        "definition": "interface Filter {\n  /** Stable id, so a chip and its editor keep their place while the value changes. */\n  id: string;\n  /** The column's key. */\n  column: string;\n  /** How the value is compared. */\n  operator: FilterOperator;\n  /** What it is compared with; missing until it is picked. */\n  value?: FilterValue;\n}",
        "description": "One condition on one column.",
        "refs": [
          "FilterOperator",
          "FilterValue"
        ]
      },
      "FilterKind": {
        "kind": "type",
        "definition": "type FilterKind = 'text' | 'number' | 'date' | 'enum' | 'tags' | 'boolean';",
        "description": "The kinds of filter, each with its own operators. A typed column's kind follows its type; an untyped one's is read from its values."
      },
      "FilterLabels": {
        "kind": "interface",
        "definition": "interface FilterLabels {\n  /** An operator as a chip and the operator menu read it. */\n  operators: Record<FilterOperator, string>;\n  /** The toolbar's button that adds a filter. */\n  addFilter: string;\n  /** The editor's name, given the column's header. */\n  editor: (header: string) => string;\n  /** The operator field's name. */\n  operatorField: string;\n  /** The value field's name, given the column's header. */\n  valueField: (header: string) => string;\n  /** The first value of a `between`. */\n  from: string;\n  /** The second value of a `between`. */\n  to: string;\n  /** Placeholder and name of the search field over a list filter's choices. */\n  searchChoices: string;\n  /** Shown when the search matches none of a list filter's choices. */\n  noChoices: string;\n  /** Removes one filter, given its chip's text. */\n  remove: (chip: string) => string;\n  /** Removes every filter. */\n  clearAll: string;\n  /** A chip's placeholder for a value not picked yet. */\n  noValue: string;\n  /** Joins the two ends of a `between` on a chip. */\n  and: string;\n  /** Joins two or more chosen values on a chip, given how many past the first. */\n  more: (count: number) => string;\n  /** The header menu item that opens a column's filter. */\n  filterColumn: string;\n  /** Name of a filtered header's mark, given the header. */\n  filtered: (header: string) => string;\n  /** Announced when the filters change, given the rows that match. */\n  filteredAnnouncement: (count: number) => string;\n}",
        "description": "Every word a filter shows or announces, each defaulting to English.",
        "refs": [
          "FilterOperator"
        ]
      },
      "FilterOperator": {
        "kind": "type",
        "definition": "type FilterOperator =\n  | 'contains'\n  | 'notContains'\n  | 'is'\n  | 'isNot'\n  | 'startsWith'\n  | 'endsWith'\n  | 'eq'\n  | 'neq'\n  | 'lt'\n  | 'lte'\n  | 'gt'\n  | 'gte'\n  | 'between'\n  | 'before'\n  | 'after'\n  | 'isAnyOf'\n  | 'isNoneOf'\n  | 'hasAnyOf'\n  | 'hasAllOf'\n  | 'hasNoneOf'\n  | 'isEmpty'\n  | 'isNotEmpty'\n  | 'isChecked'\n  | 'isNotChecked';",
        "description": "Every operator, across the kinds."
      },
      "FilterValue": {
        "kind": "type",
        "definition": "type FilterValue = string | number | [number | string | null, number | string | null] | string[] | null | undefined;",
        "description": "A filter's value: text or a date for one-value operators, a number, a pair for `between`, a list for the set operators."
      },
      "TableToolbarAction": {
        "kind": "interface",
        "definition": "interface TableToolbarAction {\n  /** Stable id for the action. */\n  id: string;\n  /** What the action does, as its label (and its name and tooltip when the bar folds it to an icon). */\n  label: string;\n  /** Material Symbol name (string) or custom element; the folded bar's primary icon. Defaults to `add` there. */\n  icon?: React.ReactNode;\n  /** Runs the action. */\n  onSelect: () => void;\n  /** Whether the action is unavailable. */\n  disabled?: boolean;\n  /** Marks a dangerous or irreversible action among the `moreActions`: drawn in the destructive colour. */\n  destructive?: boolean;\n  /** On the primary action, the further actions its split button's menu offers (Import, a template); folded, they move into the More panel. */\n  menu?: TableToolbarAction[];\n}",
        "description": "One of the bar's own actions: its primary action, or a secondary one beside it."
      },
      "TableToolbarBulkAction": {
        "kind": "interface",
        "definition": "interface TableToolbarBulkAction {\n  /** Stable id for the action. */\n  id: string;\n  /** What the action does, as its menu label. */\n  label: string;\n  /** Material Symbol name (string) or custom element. */\n  icon?: React.ReactNode;\n  /** Runs the action on the selection. */\n  onSelect: (selection: TableToolbarSelection) => void;\n  /** Marks a dangerous or irreversible action: drawn in the destructive colour and set apart at the bar's end. */\n  destructive?: boolean;\n  /** Whether the action is unavailable. */\n  disabled?: boolean;\n}",
        "description": "One action the bulk bar offers for the selected rows.",
        "refs": [
          "TableToolbarSelection"
        ]
      },
      "TableToolbarColumn": {
        "kind": "interface",
        "definition": "interface TableToolbarColumn {\n  /** The column's key. */\n  key: string;\n  /** Its header text. */\n  label: string;\n  /** How it filters: `text`, `number`, `date`, `enum` (choices) or `tags`. Defaults to `text`, or `enum` when it has options. */\n  filterType?: FilterKind;\n  /** The choices an `enum` or `tags` filter offers. */\n  options?: { value: string; label: string }[];\n  /** Whether the Columns panel may hide it. Defaults to true. */\n  hideable?: boolean;\n  /** Whether the Columns panel may move it, DataTable's word for the same. Defaults to true. */\n  reorderable?: boolean;\n  /** Whether it can be filtered. Defaults to true. */\n  filterable?: boolean;\n  /** Whether it can be sorted. Defaults to true. */\n  sortable?: boolean;\n  /** Whether the rows can be grouped by it. Defaults to false. */\n  groupable?: boolean;\n}",
        "description": "One column as a TableToolbar over some other table is told about it.",
        "refs": [
          "FilterKind"
        ]
      },
      "TableToolbarCommand": {
        "kind": "interface",
        "definition": "interface TableToolbarCommand {\n  /** Turns the reader's text into a setup. A rejection shows as an error toast, using the error's message, and leaves the table alone. */\n  onSubmit: (request: TableToolbarCommandRequest) => Promise<TableToolbarCommandResult>;\n}",
        "description": "The AI command in a TableToolbar.",
        "refs": [
          "TableToolbarCommandRequest",
          "TableToolbarCommandResult"
        ]
      },
      "TableToolbarCommandRequest": {
        "kind": "interface",
        "definition": "interface TableToolbarCommandRequest {\n  /** What the reader typed. */\n  text: string;\n  /** The table's setup right now, so a command can refine it. */\n  view: TableView;\n  /** The columns, as the bar knows them: keys, labels, filter kinds and choices. */\n  columns: ToolbarColumn[];\n  /** Aborts when the table leaves the page while the command runs. */\n  signal: AbortSignal;\n}",
        "description": "What a TableToolbar's command handler is given.",
        "refs": [
          "TableView",
          "ToolbarColumn"
        ]
      },
      "TableToolbarCommandResult": {
        "kind": "interface",
        "definition": "interface TableToolbarCommandResult {\n  /** The whole setup to apply; applying replaces the setup, and leaving it out changes nothing. */\n  view?: TableView;\n  /** What was done or found. A toast carries it, with an Undo when the setup changed; a setup that changed with no message takes the `commandApplied` label. */\n  message?: string;\n}",
        "description": "What a TableToolbar's command handler answers with.",
        "refs": [
          "TableView"
        ]
      },
      "TableToolbarLabels": {
        "kind": "interface",
        "definition": "interface TableToolbarLabels {\n  /** The bar's accessible name. */\n  toolbar: string;\n  /** The search field's placeholder and name. */\n  search: string;\n  /** The Columns button, its panel and the column list's name. */\n  columns: string;\n  /** The Columns panel's Show all button. */\n  showAll: string;\n  /** The density switch's name. */\n  density: string;\n  /** The density switch's default segment. */\n  densityDefault: string;\n  /** The density switch's compact segment. */\n  densityCompact: string;\n  /** The result count, given the rows that match and the rows in all. */\n  count: (shown: number, total: number) => string;\n  /** The Filter icon's name, given how many filters are on. */\n  filters: (count: number) => string;\n  /** The title of the filter panel when a phone opens it as a sheet. */\n  filterSheet: string;\n  /** The folded bar's filter panel button that adds a filter. */\n  addFilter: string;\n  /** The button that puts the pickers back where they started. */\n  resetPickers: string;\n  /** The chip the filters that do not fit fold into, given how many. */\n  moreFilters: (count: number) => string;\n  /** The More button, shown when the bar is folded or `moreActions` are set, whose panel holds those, and the secondary actions and the density switch once folded. */\n  more: string;\n  /** The More panel's heading over the actions it holds. */\n  actionsSection: string;\n  /** The Sort button, given how many sorts are set. */\n  sort: (count: number) => string;\n  /** The view tabs' name. */\n  views: string;\n  /** The active view's menu button, given its name and whether the table has moved on from it (the tab's dot, said aloud). */\n  viewMenu: (name: string, unsaved: boolean) => string;\n  /** The view menu's items. */\n  saveView: string;\n  saveAsNewView: string;\n  resetView: string;\n  renameView: string;\n  deleteView: string;\n  /** The button that saves the table's setup as a new view, and a new view's name, given its number. */\n  newView: string;\n  newViewName: (count: number) => string;\n  /** The rename field's name, and its buttons. */\n  viewName: string;\n  saveName: string;\n  cancelRename: string;\n  /** The Group button, given whether the rows are grouped. */\n  group: (grouped: boolean) => string;\n  /** The Group panel's column field. */\n  groupBy: string;\n  /** The Group panel's choice for no grouping. */\n  noGrouping: string;\n  /** The Group panel's buttons that close and open every group. */\n  collapseAll: string;\n  expandAll: string;\n  /** The sort panel's button that adds a sort. */\n  addSort: string;\n  /** The sort panel's button that clears every sort. */\n  clearSorts: string;\n  /** A sort row's column field. */\n  sortColumn: string;\n  /** A sort row's direction switch, and its two choices. */\n  sortDirection: string;\n  ascending: string;\n  descending: string;\n  /** Removes one sort, given its column's header. */\n  removeSort: (column: string) => string;\n  /** Name of a sort row's move grip, given its column's header. */\n  moveSort: (column: string) => string;\n  /** Announced when a sort row moves, given its column, its new rank and how many sorts there are. */\n  movedSort: (column: string, rank: number, count: number) => string;\n  /** The bulk bar's count and its name, given how many rows are selected. */\n  selected: (count: number) => string;\n  /** The bulk bar's count once every matching row is selected, given how many. */\n  allSelected: (count: number) => string;\n  /** The command button's label. */\n  command: string;\n  /** Closes the command's row and brings the bar back. */\n  commandClose: string;\n  /** The command composer's placeholder. */\n  commandPlaceholder: string;\n  /** The command composer's send button. */\n  commandSend: string;\n  /** Shown when a command changes the table without a message of its own. */\n  commandApplied: string;\n  /** Shown when a command fails without a message of its own. */\n  commandFailed: string;\n  /** Puts the table back as it was before the last command. */\n  commandUndo: string;\n  /** Closes a command's toast in the bar's own stack; inside a ToastProvider, its `dismissLabel` applies instead. */\n  commandDismiss: string;\n  /** The bulk bar's menu of the actions that do not fit. */\n  moreBulkActions: string;\n  /** The bulk bar's button that selects every matching row, given how many match. */\n  selectAll: (count: number) => string;\n  /** The bulk bar's button that clears the selection. */\n  clearSelection: string;\n  /** On a phone, the stop in the bar's own row that hands the keyboard to the bulk bar floating at the foot of the screen, given how many rows are selected. */\n  goToBulkBar: (count: number) => string;\n  /** Name of a column's move grip in the Columns panel, given its header. */\n  moveColumn: (label: string) => string;\n  /** Announced after the panel moves a column, given its header, its new position and the column count. */\n  movedColumn: (label: string, position: number, count: number) => string;\n}",
        "description": "Every word the control bar shows or announces, beyond the filters', each defaulting to English."
      },
      "TableToolbarPicker": {
        "kind": "interface",
        "definition": "interface TableToolbarPicker {\n  /** Stable id for the picker. */\n  id: string;\n  /** What is picked, as its accessible name in the bar and its heading in the Filter panel. */\n  label: string;\n  /** The choices, as Dropdown takes them. */\n  options: DropdownOption[];\n  /** The choice in force. */\n  value?: string;\n  /** Fires with the value picked. */\n  onValueChange?: (value: string) => void;\n  /** Takes several choices, through `values` and `onValuesChange`. Mark the one that means all of them `exclusive`, so the picker always holds a value. */\n  multiple?: boolean;\n  /** With `multiple`, the choices in force. */\n  values?: string[];\n  /** With `multiple`, fires with every choice in force. */\n  onValuesChange?: (values: string[]) => void;\n  /** Whether it is set away from where it started, which the Filter icon's count adds up while the picker is folded behind it. */\n  changed?: boolean;\n}",
        "description": "One choice the bar always holds a value for: a report's dates, what it is compared with. Never empty and never removed, unlike a filter.",
        "refs": [
          "DropdownOption"
        ]
      },
      "TableToolbarSelection": {
        "kind": "interface",
        "definition": "interface TableToolbarSelection {\n  /** The selected row ids. */\n  ids: string[];\n  /** Whether every matching row is selected. */\n  allMatching: boolean;\n  /** Matching rows left out of an `allMatching` selection. */\n  except: string[];\n}",
        "description": "What a bulk action runs on. `ids` lists every selected row. `allMatching`\nsays the selection is every row that matches the search and filters,\nwhich a server can act on as a query rather than a list, leaving out\n`except`. A table that holds every row resolves `ids` in full either way."
      },
      "TableToolbarView": {
        "kind": "interface",
        "definition": "interface TableToolbarView {\n  /** Stable id for the view. */\n  id: string;\n  /** The view's name, shown as its tab's label. */\n  label: string;\n  /** The table's setup the view holds. */\n  view: DataTableView;\n}",
        "description": "One saved view of the table: its label and its setup.",
        "refs": [
          "DataTableView"
        ]
      },
      "TableView": {
        "kind": "interface",
        "definition": "interface TableView {\n  /** The view format's version, so a stored view can be read by a later one. */\n  version: 1;\n  /** The sorts, first sort first. */\n  sorts?: { key: string; direction: 'asc' | 'desc' }[];\n  /** The filters. */\n  filters?: Filter[];\n  /** The search text. */\n  search?: string;\n  /** The hidden columns' keys. */\n  hiddenColumns?: string[];\n  /** Every column key in display order. */\n  columnOrder?: string[];\n  /** The columns pinned to either edge. */\n  columnPinning?: { start?: string[]; end?: string[] };\n  /** The column widths in pixels, by key. */\n  columnWidths?: Record<string, number>;\n  /** The column keys the rows are grouped by. */\n  grouping?: string[];\n  /** The density. */\n  size?: 'default' | 'compact';\n  /** Rows per page. */\n  pageSize?: number;\n}",
        "description": "One saved setup of a table. Every field is optional: a view leaves out what it does not set.",
        "refs": [
          "Filter"
        ]
      },
      "ToolbarColumn": {
        "kind": "interface",
        "definition": "interface ToolbarColumn {\n  /** The column's key. */\n  key: string;\n  /** Its header text. */\n  label: string;\n  /** Whether the columns panel may hide it. */\n  hideable: boolean;\n  /** Whether the columns panel may move it. */\n  movable: boolean;\n  /** Whether it can be filtered. */\n  filterable: boolean;\n  /** Whether it can be sorted. */\n  sortable: boolean;\n  /** Whether the rows can be grouped by it. */\n  groupable: boolean;\n  /** Its filter kind. */\n  kind: FilterKind;\n  /** The values a choice filter offers: the column's options, else the values it holds. */\n  options: { value: string; label: string }[];\n}",
        "description": "One column as the control bar sees it.",
        "refs": [
          "FilterKind"
        ]
      }
    },
    "externalTypes": {
      "AbortSignal": "typescript",
      "Partial": "typescript",
      "Promise": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "tabs": {
    "types": {
      "Tab": {
        "kind": "interface",
        "definition": "interface Tab {\n  /** Unique tab identifier */\n  value: string;\n  /** Display label */\n  label: string;\n  /** Optional icon — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n  /** A count after the label (unread items, results), written in the resolved locale; the tab's name carries it through `countLabel`. */\n  count?: number;\n  /** Draws the count as the nav's count badge, for one that waits on the reader rather than one that only informs. It is colour alone, so the tab's `label` says it too (\"Needs you\"). */\n  attention?: boolean;\n  /** Whether this tab is disabled */\n  disabled?: boolean;\n  /** The id of the `role=\"tabpanel\"` element this tab shows, written as the tab's `aria-controls`. Set it when you render the panels yourself; with `content`, Tabs names its own panel and this id is used for it. */\n  panelId?: string;\n  /** What the tab shows. When any tab has content, Tabs renders a `role=\"tabpanel\"` for each after the tab list, the selected one shown, each named by its tab. The panels are the tab list's siblings, with no wrapper, and the ref and `className` stay on the tab list. Leave it out to render the panels yourself. */\n  content?: React.ReactNode;\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "text": {
    "types": {
      "TextTier": {
        "kind": "type",
        "definition": "type TextTier = 'paragraph' | 'paragraph-sm' | 'caption' | 'overline' | 'code';",
        "description": "A running-text type style, named as the type scale names it."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "textarea": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "theme-picker": {
    "types": {
      "ThemePickerOption": {
        "kind": "interface",
        "definition": "interface ThemePickerOption {\n  /** The theme's id, reported through `onValueChange` (a `data-brand` value, say). */\n  value: string;\n  /** The theme's name. */\n  label: string;\n  /** The swatch colour, the theme's action colour as a CSS value. Without one the swatch is an empty chip. */\n  color?: string;\n  /** The swatch's corner, so the chip shows the theme's corner language too. Defaults to a circle. */\n  swatchRadius?: string;\n  /** A line under the name, such as the faces the theme pairs. */\n  description?: string;\n  /** CSS font stack the name is set in, so each row previews its heading face. */\n  headingFont?: string;\n  /** CSS font stack the description is set in, previewing the body face. */\n  bodyFont?: string;\n}",
        "description": "One theme on offer: its name, its swatch, and optionally the faces it sets."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "theme-toggle": {
    "types": {
      "ColorModeSetting": {
        "kind": "type",
        "definition": "type ColorModeSetting = (typeof colorModeSettings)[number];"
      }
    },
    "externalTypes": {}
  },
  "thread-history": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "ThreadPanelGroup": {
        "kind": "interface",
        "definition": "interface ThreadPanelGroup {\n  /** Group heading in the rails' shared mixed-case style, e.g. a project or repo name. Omit for an unlabelled run of threads. */\n  label?: string;\n  /** Stable identity for the group's fold state, the key `collapsedSections` lists. Defaults to `label`; set it when the label is translated or may change. */\n  id?: string;\n  /** The group's threads, in display order. */\n  threads: ThreadPanelThread[];\n}",
        "refs": [
          "ThreadPanelThread"
        ]
      },
      "ThreadPanelThread": {
        "kind": "component-props",
        "component": "ThreadPanel",
        "see": "get_component(\"ThreadPanel\")"
      },
      "ThreadPanelThreadAction": {
        "kind": "interface",
        "definition": "interface ThreadPanelThreadAction {\n  /** Stable identifier reported through `onThreadAction`. */\n  id: string;\n  /** Menu row text. */\n  label: string;\n  /** Leading icon on the menu row — Material Symbol name (string) or custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** Destructive styling (the error text colour) for delete-like actions. */\n  destructive?: boolean;\n}"
      },
      "ThreadPanelThreadStatus": {
        "kind": "type",
        "definition": "type ThreadPanelThreadStatus =\n  | 'idle'\n  | 'working'\n  | 'unread'\n  | 'waiting'\n  | 'error';",
        "description": "What a thread's leading dot reports. Fill says whether the thread wants\nthe reader, colour says what it wants, motion says it is live right now:\n`idle` is a hollow neutral ring, `working` a pulsing neutral dot, and\n`unread`, `waiting` and `error` solid dots in the info, warning and error\nroles."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "thread-panel": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "Shortcut": {
        "kind": "type",
        "definition": "type Shortcut = string;",
        "description": "A shortcut in the grammar above, such as `mod+k`, `shift+?` or `g i`."
      },
      "ShortcutKeyLabels": {
        "kind": "type",
        "definition": "type ShortcutKeyLabels = Partial<Record<string, string>>;",
        "description": "The legends a shortcut is drawn with, by modifier or key name. Merged over the platform's defaults."
      },
      "ThreadPanelControl": {
        "kind": "interface",
        "definition": "interface ThreadPanelControl {\n  /** Stable identifier reported through `onControlSelect`. */\n  id: string;\n  /** Leading icon on the row — Material Symbol name (string) or custom element (ReactNode). */\n  icon: string | React.ReactNode;\n  /** Row text. */\n  label: string;\n  /** Optional href — the row renders as an `<a>` instead of a `<button>`. */\n  href?: string;\n}"
      },
      "ThreadPanelGroup": {
        "kind": "interface",
        "definition": "interface ThreadPanelGroup {\n  /** Group heading in the rails' shared mixed-case style, e.g. a project or repo name. Omit for an unlabelled run of threads. */\n  label?: string;\n  /** Stable identity for the group's fold state, the key `collapsedSections` lists. Defaults to `label`; set it when the label is translated or may change. */\n  id?: string;\n  /** The group's threads, in display order. */\n  threads: ThreadPanelThread[];\n}",
        "refs": [
          "ThreadPanelThread"
        ]
      },
      "ThreadPanelProfile": {
        "kind": "interface",
        "definition": "interface ThreadPanelProfile {\n  /** The signed-in person's display name; also seeds the Avatar's initials. */\n  name: string;\n  /** The quiet second line under the name, e.g. the person's email, plan or workspace (AppSidebar's profile block carries the email there). */\n  meta?: string;\n  /** Replace the initials Avatar with a custom element, e.g. an `<Avatar src>`; the row seats a 40px mark (Avatar at `md`). */\n  avatar?: React.ReactNode;\n}"
      },
      "ThreadPanelProject": {
        "kind": "interface",
        "definition": "interface ThreadPanelProject {\n  /** Stable identifier: `activeProjectId` matches against it and `onProjectSelect` reports it. */\n  id: string;\n  /** The project's name. */\n  label: string;\n  /** Leading icon on the row — Material Symbol name (string) or custom element (ReactNode). Omit it and the row draws the project's generated PixelAvatar, which is the default mark. */\n  icon?: string | React.ReactNode;\n  /** Seed for the generated PixelAvatar a project wears when it has no `icon`. Defaults to `label`; pass a stable id so a renamed project keeps its character. The panel spreads the inks across its projects, so neighbours differ in colour as well as shape. */\n  pixelAvatar?: string;\n  /** Small trailing annotation in the caption face, e.g. how recently the project was touched. */\n  meta?: string;\n  /** Optional href — the row renders as an `<a>` instead of a `<button>`. */\n  href?: string;\n}"
      },
      "ThreadPanelThread": {
        "kind": "interface",
        "definition": "interface ThreadPanelThread {\n  /** Stable identifier: `activeThreadId` matches against it and `onThreadSelect` reports it. */\n  id: string;\n  /** The thread's one-line title. Overflow fades out under a trailing mask rather than clipping; the full text stays readable in the row's native tooltip. */\n  title: string;\n  /** Optional href — the row renders as an `<a>` for real navigation instead of a `<button>`. */\n  href?: string;\n  /** Small trailing annotation in the caption face, e.g. a relative timestamp. */\n  meta?: string;\n  /** The title is still being generated: the row shows a shimmer bar in the title's place and hides its menu, keeping `title` (e.g. \"New chat\") as the accessible name. */\n  pending?: boolean;\n  /** This thread's own menu actions, overriding the panel-wide `threadActions`. */\n  actions?: ThreadPanelThreadAction[];\n  /** Quiet second line under the title in the caption face — a repo, an environment, a one-line summary. Overflows under the same trailing mask as the title. */\n  description?: string;\n  /** The thread's state, drawn as the dot leading the row: `idle` (nothing new, nothing running), `working` (an agent is running now), `unread` (finished, not yet seen), `waiting` (blocked on the reader) or `error` (stopped on a failure). Once any thread in the panel carries a status every row draws a dot, the rest reading `idle`, so the titles share one left edge. The dot is decorative; every state but `idle` is also read aloud through `statusLabels`. */\n  status?: ThreadPanelThreadStatus;\n  /** Legacy boolean for `status: 'unread'`, ignored when `status` is set. @deprecated Use `status: 'unread'` instead. */\n  unread?: boolean;\n  /** Trailing icon before the meta — Material Symbol name (string) or custom element (ReactNode), e.g. `cloud` for a session that lives remotely. */\n  icon?: string | React.ReactNode;\n  /** Marks the thread pinned with a trailing pin glyph, read aloud through the panel's `pinnedLabel`. A marker only: the host groups pinned threads (typically a leading group) and offers pin/unpin through the row menu. */\n  pinned?: boolean;\n}",
        "refs": [
          "ThreadPanelThreadAction",
          "ThreadPanelThreadStatus"
        ]
      },
      "ThreadPanelThreadAction": {
        "kind": "interface",
        "definition": "interface ThreadPanelThreadAction {\n  /** Stable identifier reported through `onThreadAction`. */\n  id: string;\n  /** Menu row text. */\n  label: string;\n  /** Leading icon on the menu row — Material Symbol name (string) or custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** Destructive styling (the error text colour) for delete-like actions. */\n  destructive?: boolean;\n}"
      },
      "ThreadPanelThreadStatus": {
        "kind": "type",
        "definition": "type ThreadPanelThreadStatus =\n  | 'idle'\n  | 'working'\n  | 'unread'\n  | 'waiting'\n  | 'error';",
        "description": "What a thread's leading dot reports. Fill says whether the thread wants\nthe reader, colour says what it wants, motion says it is live right now:\n`idle` is a hollow neutral ring, `working` a pulsing neutral dot, and\n`unread`, `waiting` and `error` solid dots in the info, warning and error\nroles."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "thread-tabs": {
    "types": {
      "ThreadTab": {
        "kind": "interface",
        "definition": "interface ThreadTab {\n  /** Stable identifier: `activeId` matches against it and the callbacks report it. */\n  id: string;\n  /** The tab's one-line label. Overflow fades out under a trailing mask rather than clipping; the full text stays readable in the tab's native tooltip. */\n  label: string;\n  /** The tab's leading icon — Material Symbol name (string) or custom element (ReactNode). */\n  icon?: string | React.ReactNode;\n  /** The thread's state, drawn as a dot leading the label: `working` pulses in neutral, `unread`, `waiting` and `error` are solid in the info, warning and error roles. An `idle` tab draws no dot: a strip has no left edge to keep, so only a state worth a glance takes the room. The dot is decorative; the state is also read aloud through `statusLabels`. */\n  status?: ThreadTabStatus;\n  /** Legacy boolean for `status: 'unread'`, ignored when `status` is set. @deprecated Use `status: 'unread'` instead. */\n  unread?: boolean;\n}",
        "refs": [
          "ThreadTabStatus"
        ]
      },
      "ThreadTabStatus": {
        "kind": "type",
        "definition": "type ThreadTabStatus = 'idle' | 'working' | 'unread' | 'waiting' | 'error';",
        "description": "What a tab's leading dot reports — ThreadPanel's thread statuses, so a session reads the same in the rail and in the strip."
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  },
  "time-picker": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "timeline": {
    "types": {
      "TimelineCompany": {
        "kind": "interface",
        "definition": "interface TimelineCompany {\n  /** What the entry groups under, shown beside its marker: a company or tool name, or a day. Pass a Heading to put it in the page's outline. */\n  name: React.ReactNode;\n  /** The marker at the top of the entry's stem, 32px: a logo image, or an Icon tile. With none, the marker is the plain dot the default layout draws, for a log grouped by day or period. */\n  logo?: React.ReactNode;\n  /** One or more roles nested under this entry */\n  roles?: TimelineRole[];\n  /** Anything else the entry holds beside its stem, after any roles: a day's list of changes. */\n  content?: React.ReactNode;\n}",
        "description": "A company/tool entry grouping one or more roles under a logo (`company` variant).",
        "refs": [
          "TimelineRole"
        ]
      },
      "TimelineItem": {
        "kind": "interface",
        "definition": "interface TimelineItem {\n  /** Step or event title */\n  title: string;\n  /** Small line above the title, e.g. a date range or stage tag */\n  meta?: string;\n  /** Body content under the title */\n  description?: React.ReactNode;\n  /** Icon shown in the marker (overrides dot/number) — Material Symbol name (string) or custom element (ReactNode) */\n  icon?: string | React.ReactNode;\n}"
      },
      "TimelineRole": {
        "kind": "interface",
        "definition": "interface TimelineRole {\n  /** Role or position title */\n  title: string;\n  /** Secondary line under the title, e.g. the team, org, or product the role sat in */\n  subtitle?: React.ReactNode;\n  /** Start of the date range, e.g. \"May 2024\" (omit for entries with no dates) */\n  start?: string;\n  /** End of the date range, e.g. \"Jan 2026\" (ignored when `present` is set) */\n  end?: string;\n  /** Renders a green \"Present\" in place of `end` for current roles */\n  present?: boolean;\n  /** Optional summary paragraph under the role header */\n  description?: React.ReactNode;\n  /** Optional bullet points; each entry is rendered as an `<li>` */\n  bullets?: React.ReactNode[];\n}",
        "description": "A single role/position within a company entry (`company` variant)."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "toast": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "toggle-group": {
    "types": {
      "ToggleGroupItem": {
        "kind": "interface",
        "definition": "interface ToggleGroupItem {\n  /** Unique value */\n  value: string;\n  /** Display label or icon name (Material Symbols) */\n  label: string;\n  /**\n   * Draw `label` as a Material Symbol icon instead of text. An item is an\n   * icon or a label, never both: for icon-plus-label options, use\n   * SegmentedControl, whose segments take an `icon` beside their `label`.\n   */\n  icon?: boolean;\n}"
      }
    },
    "externalTypes": {}
  },
  "toggle-switch": {
    "types": {},
    "externalTypes": {
      "ComponentPropsWithoutRef": "react"
    }
  },
  "tool-call": {
    "types": {
      "ToolCallStatus": {
        "kind": "type",
        "definition": "type ToolCallStatus = 'pending' | 'running' | 'success' | 'error';"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "toolbar": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "tooltip": {
    "types": {},
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "top-app-bar": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      },
      "TopAppBarAction": {
        "kind": "interface",
        "definition": "interface TopAppBarAction {\n  /** Unique key for this action */\n  key: string;\n  /** Icon — Material Symbol name (string) or custom element (ReactNode) */\n  icon: string | React.ReactNode;\n  /** Accessible label; also the overflow menu's row text */\n  label: string;\n  /** Click handler */\n  onClick?: () => void;\n  /** Renders the action as a link to this URL instead of a button */\n  href?: string;\n  /** Shows a dot on the icon's corner, e.g. unread notifications */\n  badge?: boolean;\n}"
      },
      "TopAppBarOverflowAction": {
        "kind": "type",
        "definition": "type TopAppBarOverflowAction = Omit<TopAppBarAction, 'href' | 'badge'>;",
        "description": "An action in the overflow menu. The menu's rows are buttons and draw no\nicon badge, so `href` and `badge` are left out rather than silently\ndropped: route from `onClick` instead.",
        "refs": [
          "TopAppBarAction"
        ]
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "HTMLElement": "typescript",
      "Omit": "typescript",
      "ReactNode": "react"
    }
  },
  "tree-view": {
    "types": {
      "TreeViewNode": {
        "kind": "interface",
        "definition": "interface TreeViewNode {\n  /** Unique identifier for the node */\n  id: string;\n  /** Text shown on the row */\n  label: string;\n  /** Icon on the row — Material Symbol name (string) or custom element (ReactNode); defaults to `folder` for branches and `draft` for leaves */\n  icon?: string | React.ReactNode;\n  /** Child nodes; a non-empty list makes the node an expandable branch */\n  children?: TreeViewNode[];\n}"
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "treemap": {
    "types": {
      "ChartStateLabels": {
        "kind": "type",
        "definition": "type ChartStateLabels = {\n  /** The headline when there is nothing to draw. */\n  emptyTitle: string;\n  /** The line under it; empty by default, since only the host knows what fills the chart. */\n  emptyDescription: string;\n  /** The headline of a failed load; the host's `error` message reads under it. */\n  errorTitle: string;\n  /** The retry button's label, shown when the host passes `onRetry`. */\n  retry: string;\n};",
        "description": "The words of a chart's empty and failed states, merged over their English defaults."
      },
      "ChartSummaryItem": {
        "kind": "interface",
        "definition": "interface ChartSummaryItem {\n  /** Label shown above the value */\n  label: string;\n  /** Formatted value to display */\n  value: string | number;\n}"
      },
      "TreemapDataItem": {
        "kind": "interface",
        "definition": "interface TreemapDataItem {\n  /** Display name for the node */\n  name: string;\n  /** Numeric size — determines rectangle area */\n  size: number;\n  /** Optional fill colour */\n  color?: string;\n  /** Nested children for hierarchical data */\n  children?: TreemapDataItem[];\n  [key: string]: unknown;\n}"
      }
    },
    "externalTypes": {
      "Partial": "typescript",
      "ReactNode": "react"
    }
  },
  "usage-card": {
    "types": {
      "UsageItem": {
        "kind": "interface",
        "definition": "interface UsageItem {\n  /** What is being budgeted, e.g. the context window or a weekly limit */\n  label: string;\n  /** Current level */\n  value: number;\n  /** Upper bound of the budget; defaults to 100 */\n  max?: number;\n  /** Readout override replacing the default percentage, e.g. a token count */\n  valueText?: string;\n  /** Caption under the bar's trailing edge, e.g. when the limit resets */\n  resetLabel?: string;\n  /** Status override; left unset, the fill recolours through the card's thresholds */\n  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';\n}",
        "description": "One budgeted quantity in the card — a meter row with an optional reset caption."
      }
    },
    "externalTypes": {}
  },
  "widget": {
    "types": {
      "LinkComponent": {
        "kind": "type",
        "definition": "type LinkComponent = React.ElementType<LinkComponentProps>;",
        "description": "A component that renders a link in place of a plain `<a>`, such as a router's.",
        "refs": [
          "LinkComponentProps"
        ]
      },
      "LinkComponentProps": {
        "kind": "type",
        "definition": "type LinkComponentProps = React.ComponentPropsWithRef<'a'> & { href: string };",
        "description": "The props a link component receives: every anchor attribute, the ref, and\nan `href` that is always a string. Next.js's `Link` takes these as they\nare; a router whose link takes `to` instead needs a one-line adapter:\n`({ href, ...props }) => <RouterLink to={href} {...props} />`."
      }
    },
    "externalTypes": {
      "ComponentPropsWithRef": "react",
      "ElementType": "react",
      "ReactNode": "react"
    }
  },
  "wizard": {
    "types": {
      "WizardStep": {
        "kind": "interface",
        "definition": "interface WizardStep {\n  /** A stable id for the step. */\n  id: string;\n  /** The step's name, in the stepper and as the heading of its content. */\n  label: string;\n  /** A line under the label in the stepper. */\n  description?: string;\n  /** What the step asks for. */\n  content: React.ReactNode;\n}",
        "description": "One step of a wizard."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "world-map": {
    "types": {
      "WorldMapBounds": {
        "kind": "type",
        "definition": "type WorldMapBounds = [number, number, number, number];",
        "description": "The framed window: `[west, south, east, north]` in degrees."
      },
      "WorldMapPoint": {
        "kind": "interface",
        "definition": "interface WorldMapPoint {\n  /** Stable identifier, referenced by `activePointId`. */\n  id: string;\n  /** Latitude in degrees, north positive. */\n  lat: number;\n  /** Longitude in degrees, east positive. */\n  lng: number;\n  /** Short label drawn beside the marker when `showLabels` is on, and the marker's accessible name. */\n  label?: string;\n  /**\n   * Marker glyph. `point` is a filled dot (something plotted), `anchor` is\n   * an outlined square (something fixed) — the same vocabulary Globe and\n   * MapLegend draw.\n   */\n  kind?: 'point' | 'anchor';\n  /**\n   * Marker colour, any CSS colour (`var(--color-chart-series-2)` works) —\n   * the flat map's channel for colour-coding a category per point. Omit for\n   * the default text colour.\n   */\n  color?: string;\n}",
        "description": "A place on the map."
      }
    },
    "externalTypes": {
      "ReactNode": "react"
    }
  },
  "ai-chat": {
    "types": {
      "AgentRailProfile": {
        "kind": "interface",
        "definition": "interface AgentRailProfile {\n  /** The agent's display name, shown under the portrait; also seeds the Avatar's initials. */\n  name: string;\n  /** The portrait's image src, handed to an `lg` Avatar. Without one the rail draws its own agent mark instead, since initials would claim a person. Ignored when `avatar` is given. */\n  avatarSrc?: string;\n  /** Replaces the default portrait with a custom element — a hero portrait, an illustrated mark. */\n  avatar?: React.ReactNode;\n  /** A short line under the name, e.g. \"Connected\". Renders with a leading status dot. */\n  status?: React.ReactNode;\n  /** Which status role the dot under the name takes. */\n  statusTone?: 'positive' | 'info' | 'warning' | 'error' | 'neutral';\n  /** Fires when the portrait's edit affordance is pressed. The pencil renders only when this is given. */\n  onEdit?: () => void;\n  /** Accessible name for the portrait's edit affordance. */\n  editLabel?: string;\n}"
      },
      "AgentRailProps": {
        "kind": "component-props",
        "component": "AgentRail",
        "see": "get_component(\"AgentRail\")"
      },
      "AgentRailTab": {
        "kind": "interface",
        "definition": "interface AgentRailTab {\n  /** Stable identifier: `value` matches against it and `onValueChange` reports it. */\n  id: string;\n  /** The tab's label, shown beside its icon and used as the pane's accessible name. */\n  label: string;\n  /** Leading icon on the tab — Material Symbol name (string) or custom element (ReactNode). Give every tab one and a squeezed rail can fall back to icons alone; give none and it keeps the labels. */\n  icon?: string | React.ReactNode;\n  /** The pane rendered while this tab is active. */\n  content?: React.ReactNode;\n  /** Whether the tab is selectable. */\n  disabled?: boolean;\n}"
      },
      "AiButtonProps": {
        "kind": "component-props",
        "component": "AiButton",
        "see": "get_component(\"AiButton\")"
      },
      "AiButtonSummary": {
        "kind": "interface",
        "definition": "interface AiButtonSummary {\n  /** Overline label above the title. */\n  overline?: string;\n  /** Title line — usually the page or subject being summarized. */\n  title: string;\n  /** Small caption beside the overline, e.g. a reading time. */\n  caption?: string;\n  /** The pre-written summary the panel reveals. */\n  text: string;\n  /** Prompt chips under the summary; a tap reports through `onSummarySuggestion`. */\n  suggestions?: PromptSuggestion[];\n}",
        "description": "The content of AiButton's summary panel.",
        "refs": [
          "PromptSuggestion"
        ]
      },
      "AppChangeCardCopy": {
        "kind": "interface",
        "definition": "interface AppChangeCardCopy {\n  /**\n   * The question an action on Ask first used to open with, on a card of its own.\n   * @deprecated Not shown: an action on Ask first goes straight to the change's own card.\n   */\n  askTitle: (assistant: string, action: string) => string;\n  /**\n   * The words under that question.\n   * @deprecated Not shown, as `askTitle`.\n   */\n  askDetail: string;\n  /** The title of the card that stands in for a change the person blocked. */\n  blockedTitle: (action: string) => string;\n  /** Under it: nothing changed, and where the setting is. */\n  blockedDetail: string;\n  /** Blocked because it does the work of another action that is. */\n  blockedByDetail: (other: string) => string;\n  /** Its status, on the badge at its title's end. */\n  blocked: string;\n  /** The way to the Permissions page (`permissionsPath` in `defineApp`), as its button reads: the page's name. */\n  openPermissions: string;\n  /** What that press says, as the person's message. */\n  sayOpenPermissions: string;\n  /** What the status badge says on the card of a change made with nothing asked. */\n  made: string;\n  /** The question on a change that waits on its permission, about the change itself. Allowing it is the confirm. */\n  askChange: (title: string) => string;\n  /** The same question where the action says what it would do in its own words (`wording.ask` on the action): given the assistant's name and those words, \"Allow Rift AI to refund ORD-1019956?\". */\n  askChangeAs: (assistant: string, what: string) => string;\n  /** Under it, beside what the change does: what Always allow would stop. */\n  askChangeDetail: (action: string) => string;\n  /** The answer that makes this one, and leaves the next to ask again. */\n  once: string;\n  /** The answer that makes this one, and the next ones at once. */\n  always: string;\n  /** The answer that turns this one down. The next still asks. */\n  refuse: string;\n  /**\n   * The answer that left a block as it was.\n   * @deprecated Not shown: a block is lifted on the Permissions page alone.\n   */\n  keepBlocked: string;\n  /** What each answer leaves on its card. `keepBlocked` is no longer shown. */\n  answered: { once: string; always: string; refuse: string; keepBlocked: string };\n  /** What each press says, as the person's message. `once` and `refuse` are no longer sent: allowing a change says `confirm`, and Don't allow says `dismiss`. */\n  say: { once: (action: string) => string; always: (action: string) => string; refuse: (action: string) => string; confirm: (title: string) => string; dismiss: string; undo: string; };\n  /** A change that can never be undone says so before it is allowed. */\n  irreversible: (reason: string) => string;\n  /** The question on several changes that wait on one answer. */\n  askChanges: (count: number) => string;\n  /** The title of the card for several changes of which some are blocked. */\n  blockedSteps: (blocked: number, count: number) => string;\n  /** The page receipt's one line: \"Navigated to Orders\". The page's name inside it becomes the link. */\n  opened: (title: string) => string;\n  /**\n   * The label of the page receipt's from and to.\n   * @deprecated Not shown: the page receipt is one row, with no from and to.\n   */\n  page: string;\n  /** The page receipt's way back, as its button reads: the page they left, behind a back arrow. */\n  back: (title: string) => string;\n  /** What that press says, as the person's message. */\n  sayBack: (title: string) => string;\n  /**\n   * The title of a control's receipt when it named no value.\n   * @deprecated The receipt is one row that says the value: `controlSetTo`.\n   */\n  controlSet: (label: string) => string;\n  /** The receipt for one control the assistant set, on its one row: the control and what it reads now. */\n  controlSetTo: (label: string, value: string) => string;\n  /** A control asked to be set to what it already reads, given its name and the value: \"Density is already Compact\". Nothing changed, so the row has no Undo. */\n  controlAlready: (label: string, value: string) => string;\n  /** The control receipt's title when the page would not take the value. */\n  controlNotSet: (label: string) => string;\n  /** What several controls set together are called as a group, for a screen reader: each is its own row. */\n  controlsSet: (count: number) => string;\n  /** The control receipt's Undo. */\n  undo: string;\n  /** What Undo says for a control that goes back to a value, as the person's message. */\n  sayUndoControl: (label: string, before: string) => string;\n  /** What Undo says for a control that goes back to empty. */\n  sayClearControl: (label: string) => string;\n  /** How an empty value reads on a control's receipt. */\n  empty: string;\n  /** The receipt for several controls of one thing set together (a table's filter and sort), given what they are parts of: \"Orders table updated\". */\n  viewChanged: (group: string) => string;\n  /** What its one Undo says, as the person's message. */\n  sayUndoView: (group: string) => string;\n  /** The way from a chart to the rows it counts, given what they are called: its button, which reads as their name (\"Orders\"), and what the press says. */\n  showRows: (noun: string) => string;\n  /** What that press says, as the person's message. */\n  sayShowRows: (noun: string) => string;\n  /**\n   * What joined the settings one Undo named when several went back in one message.\n   * @deprecated Not used: each control set has its own row and its own Undo.\n   */\n  sayJoin: string;\n  /** The receipt for a change the assistant took back when asked in words: its title, and its status. */\n  undoneTitle: (title: string) => string;\n  /** What that receipt's status badge says. */\n  undone: string;\n  /** The way from a change's card to the record it made or changed, as its button reads: the record's own name. */\n  open: (title: string) => string;\n  /** What that press says, as the person's message. */\n  sayOpen: (title: string) => string;\n  /** The way from a made change's card to its line on the Activity page, as its button reads. */\n  activity: string;\n  /** What that press says, as the person's message. */\n  sayActivity: string;\n}",
        "description": "The words the cards use, each with an English default. A button's words are\nthe destination or the action alone, behind its icon, with no verb in front:\n\"Orders\" and \"Permissions\", never \"Go to Orders\" or \"Open Permissions\". What\na press says as the person's message is a sentence of its own (`sayOpen`,\n`sayOpenPermissions`, `sayBack`), so the button stays short."
      },
      "AppShellSize": {
        "kind": "type",
        "definition": "type AppShellSize = 'default' | 'compact';",
        "description": "The row-control scale an app shell's chrome is drawn at: `default` is 40px, `compact` 32px."
      },
      "AppSidebarFooterButton": {
        "kind": "interface",
        "definition": "interface AppSidebarFooterButton {\n  /** Its text on the expanded rail and in the drawer, and its accessible name and tooltip on the collapsed rail. */\n  label: string;\n  /** A Material Symbol name, beside the label when expanded and the whole button when collapsed. */\n  icon: string;\n  /** Where it goes: renders a link through the rail's link component. */\n  href?: string;\n  /** What pressing it does. */\n  onClick?: () => void;\n}",
        "description": "The rail's optional bottom button (`footerButton`), such as a way back out of the app."
      },
      "AppSidebarItem": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarProps": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarSection": {
        "kind": "interface",
        "definition": "interface AppSidebarSection {\n  /** The heading above the group. Optional for a single section and for the first; with more than one, give the rest their heading, so every group the gaps set apart is named. A section with `content` may name its own groups instead */\n  category?: string;\n  /** Nav items in this section. Pass an empty list for a section that is all `content` */\n  items: AppSidebarItem[];\n  /** Stable identity for the section's fold state, the key `collapsedSections` lists. Defaults to `category`; set it when the heading is translated or may change, or two headings share their text */\n  id?: string;\n  /**\n   * The section's own content after its rows, for a rail whose content is\n   * more than destinations (a chat's history). On the expanded rail it sits\n   * under the section's fold, at the rail's expanded width; the collapsed\n   * rail, which has no room for it, folds it away; in the drawer it follows\n   * the section's rows on the first level. A function is told where it is\n   * drawn, so its rows can close the drawer.\n   */\n  content?: React.ReactNode | ((context: AppSidebarSectionContext) => React.ReactNode);\n  /** A button in the section's heading on the expanded rail, and a row after the section's rows in the drawer, such as a project list's add */\n  action?: AppSidebarSectionAction;\n  /**\n   * Where the section sits on the rail: `start` stacks it under the ones before\n   * it, from the top; `end` seats it at the foot of the rail, above the footer,\n   * so controls (an Appearance group, say) stand apart from the pages. List end\n   * sections last: they keep their order and stack upward from the foot. On a\n   * rail too short for both, the gap closes and the rail's rows scroll as one list,\n   * and the phone drawer lists every section in order.\n   * @default 'start'\n   */\n  placement?: 'start' | 'end';\n}",
        "refs": [
          "AppSidebarItem",
          "AppSidebarSectionAction",
          "AppSidebarSectionContext"
        ]
      },
      "AppSidebarSectionAction": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "AppSidebarSectionContext": {
        "kind": "component-props",
        "component": "AppSidebar",
        "see": "get_component(\"AppSidebar\")"
      },
      "ArtifactPanelProps": {
        "kind": "component-props",
        "component": "ArtifactPanel",
        "see": "get_component(\"ArtifactPanel\")"
      },
      "AttachmentDropZoneProps": {
        "kind": "component-props",
        "component": "AttachmentDropZone",
        "see": "get_component(\"AttachmentDropZone\")"
      },
      "AttachmentGroupProps": {
        "kind": "component-props",
        "component": "AttachmentGroup",
        "see": "get_component(\"AttachmentGroup\")"
      },
      "AttachmentItem": {
        "kind": "interface",
        "definition": "interface AttachmentItem {\n  /** Stable identity, unique within its list. */\n  id: string;\n  /** File name, extension included. */\n  name: string;\n  /** What kind of file it is. */\n  kind: FileKind;\n  /**\n   * Short label on the file's type mark, replacing the one derived from its\n   * kind and extension (`getFileTypeLabel`: \"PDF\", \"DOC\", the extension, or\n   * \"FILE\"), wherever the family draws the mark: the tile, a lone picture's\n   * badge, the viewer and a composer's queue. Set it to localise the mark or\n   * to name a format the derivation does not know.\n   */\n  typeLabel?: string;\n  /** Size in bytes. */\n  size?: number;\n  /** Mime type, when the source reported one. */\n  mimeType?: string;\n  /** Where the file is in its life. */\n  status: AttachmentStatus;\n  /** Upload progress, 0 to 100, while `status` is `uploading`. */\n  progress?: number;\n  /** Why it failed, while `status` is `error`. */\n  error?: string;\n  /** Image that fills the tile: an object URL for a picture, or a\n      host-rendered first page for a document. */\n  previewSrc?: string;\n  /** Alt text for the preview. Defaults to the name. */\n  previewAlt?: string;\n  /** Full-size image for the viewer, when the preview is a thumbnail.\n      Defaults to `previewSrc`. */\n  src?: string;\n  /** The file itself, for the viewer to show a PDF or a text file in place\n      (through DocumentViewer) and for a picture with no `src`. Distinct\n      from `src`, which is always an image. */\n  fileUrl?: string;\n  /** Intrinsic width of the preview, to reserve its shape before it loads. */\n  width?: number;\n  /** Intrinsic height of the preview. */\n  height?: number;\n  /** First lines of a pasted block, drawn as the tile's excerpt. */\n  excerpt?: string;\n}",
        "description": "One attachment as the family passes it around: what a tile draws, what a\ngroup lays out, and what `useAttachments` keeps. Plain data, so it\nserialises and crosses the server boundary; the `File` itself stays with\nwhoever owns the upload.",
        "refs": [
          "AttachmentStatus",
          "FileKind"
        ]
      },
      "AttachmentStatus": {
        "kind": "type",
        "definition": "type AttachmentStatus = 'ready' | 'uploading' | 'error' | 'unavailable';",
        "description": "Where an attachment is in its life: usable, on its way, failed, or gone."
      },
      "ChatAgentOptions": {
        "kind": "interface",
        "definition": "interface ChatAgentOptions {\n  /** The agent's portrait block. Defaults to the widget's title with the widget's `agentStatus` (\"Connected\" unless set). A profile with neither `avatar` nor `avatarSrc` wears a PixelAvatar seeded by the widget's title, the mark the header toggle wears. */\n  profile?: AgentRailProfile;\n  /** The panes, in display order. */\n  tabs: AgentRailTab[];\n  /** Open the pane at mount, where the panel is wide enough to seat it inline. Off by default: the header button opens it. */\n  defaultOpen?: boolean;\n}",
        "description": "What the built-in agent pane shows.",
        "refs": [
          "AgentRailProfile",
          "AgentRailTab"
        ]
      },
      "ChatArtifact": {
        "kind": "interface",
        "definition": "interface ChatArtifact {\n  /** Stable identity: the same id reopened is the same artifact. */\n  id: string;\n  /** The artifact's name, on the tile and in the panel's header. */\n  title: string;\n  /**\n   * How to draw it. `html` frames the `html` document, `url` frames the\n   * `url`, `code` shows the `code` alone; any other kind is drawn by the\n   * provider's `artifactRenderers`. An unknown kind with no renderer falls\n   * back to whichever of `html`, `url` and `code` it carries.\n   */\n  kind: string;\n  /** A quiet line beside the name: what it is, or which version. */\n  meta?: string;\n  /** A Material Symbol name for the tile and the header. */\n  icon?: string;\n  /** A complete HTML document, drawn in a sandboxed frame. */\n  html?: string;\n  /** A page to frame. Only http(s) URLs and same-site paths are framed. */\n  url?: string;\n  /** The source, offered as the panel's Code view. An `html` artifact offers its document when this is absent. */\n  code?: string;\n  /** The source's language. */\n  language?: string;\n  /** Whatever a custom renderer for `kind` expects. Must survive JSON. */\n  data?: unknown;\n}",
        "description": "Something the chat made that is worth more room than a turn can give it: a\ndashboard, a document, a page, a site. It travels as an ordinary card of\nkind `ARTIFACT_CARD_KIND`, so any transport that can send a card can send\none; the thread draws it as a tile, and the tile opens the artifact panel\nbeside the conversation."
      },
      "ChatArtifactRenderers": {
        "kind": "type",
        "definition": "type ChatArtifactRenderers = Record<string, (artifact: ChatArtifact) => ReactNode>;",
        "description": "Draws an artifact's preview as a React node, keyed by the artifact's\n`kind`. A kind with no renderer falls back to the built-in frames.",
        "refs": [
          "ChatArtifact"
        ]
      },
      "ChatBackdrop": {
        "kind": "type",
        "definition": "type ChatBackdrop = 'solid' | 'blur';",
        "description": "What a chat seated as a page lies on in the flush layout: the solid shell colour, or the glass and a strong blur over what lies behind."
      },
      "ChatCard": {
        "kind": "interface",
        "definition": "interface ChatCard {\n  /** The renderer key, e.g. \"chart\" or \"plan\". Unknown kinds render nothing. */\n  kind: string;\n  /** Whatever the renderer for `kind` expects. Must survive JSON. */\n  data: unknown;\n  /** The opening of a reply the host worked out before the model began, such as the readout of a change just confirmed: drawn first under the status line, which stays one row for the whole reply (its trace opens only on request) so the thinking never moves the card. */\n  lead?: boolean;\n}",
        "description": "Rich content that can cross a network: a kind the host knows how to draw\nand the data to draw it from. The provider's `renderers` map turns one\ninto a React node when the turn renders. A tool can answer with one from\nthe server handler, and a script can attach one to a reply."
      },
      "ChatCardRenderers": {
        "kind": "type",
        "definition": "type ChatCardRenderers = Record<string, (data: unknown) => ReactNode>;",
        "description": "Draws a `card` event's data as a React node. Keyed by the card's `kind`;\na kind with no renderer draws nothing."
      },
      "ChatContext": {
        "kind": "interface",
        "definition": "interface ChatContext {\n  /** What it is called: a page title, \"ORD-1000116\", \"3 orders\", a passage. The note says it, and a sent message's chip names it. */\n  label: string;\n  /** The note's whole line, for a host that words it itself. Defaults to `Looking at “<label>”`. */\n  note?: string;\n  /** The note's icon: a Material Symbol name, or your own element. Defaults to `description`. */\n  icon?: string | ReactNode;\n  /** Called by the note's clear button, which appears only when this is set: for a context that can go back to the whole page. Its name is `contextClearLabel`. */\n  onClear?: () => void;\n  /** Repeat the context above each message sent while it is set, so the thread keeps what each question was about. `true` draws `label` as a compact DocumentChip wearing `icon`; a function, called at the send, draws what it returns. A message sent with files keeps its files there instead. */\n  sent?: boolean | (() => ReactNode);\n}",
        "description": "What the chat is looking at, as the composer's context note shows it. One\nobject, so a host whose context follows the reader changes the label, the\nline, the icon, the way back and what each sent message carries together."
      },
      "ChatEvent": {
        "kind": "type",
        "definition": "type ChatEvent =\n  /** A live status step: the AgentStatus label, with an optional reasoning trace point. */\n  | { type: 'status'; label: string; point?: string }\n  /** The model serving this exchange, as a display label (\"Sonnet 5\").\n      The server's per-answer ground truth; kept in state but not rendered\n      by the widget today, whose picker follows the `models` offer event. */\n  | { type: 'model'; label: string }\n  /** What the server is offering right now: the wire value it defaults to,\n      and any values the day's budget has locked out. The picker follows\n      this: the server owns the default and the lock, the client only\n      expresses a preference. */\n  | { type: 'models'; default: string; locked: string[] }\n  /** A chunk of response text. The first delta ends the thinking phase. */\n  | { type: 'delta'; text: string }\n  /** The server-side log id for this exchange. Feedback references it, so a\n      thumbs verdict can be joined back to the logged question and answer.\n      A transport that never sends one hides the thumbs, which is what a\n      script does. */\n  | { type: 'exchange'; id: string }\n  /** Follow-up questions to offer under the finished answer. A transport that\n      can produce them yields this before `done`; the fetch transport cannot\n      (they are written from the completed answer, so waiting for them would\n      hold the turn open) and the provider fetches them after the turn\n      commits instead. */\n  | { type: 'followups'; items: string[] }\n  /** Rich content, as a React node, drawn on the live reply as it arrives\n      and kept with the committed turn. Only an in-browser transport can\n      yield one (a script, or `injectTurn`); the network form is `card`. */\n  | { type: 'content'; node: ReactNode }\n  /** Rich content as serialisable data the provider's `renderers` draw,\n      on the live reply as it arrives and with the committed turn. The form\n      a server can send. */\n  | { type: 'card'; card: ChatCard }\n  /** Questions the agent asks with answers to pick, drawn under the committed\n      turn in place of follow-ups: a turn that asks is never asked about. */\n  | { type: 'question'; set: ChatQuestionSet }\n  /** Something for the page to do in the browser (go to a page, set a\n      table's view, open a tab), run once by the provider's `pageActions` as\n      it arrives. Never re-run when the thread redraws or the panel reopens. */\n  | { type: 'action'; action: ChatPageAction }\n  /** Terminal: the response is complete. */\n  | { type: 'done' }\n  /** A guardrail response (rate limit, circuit breaker): rendered as a normal assistant message. */\n  | { type: 'notice'; text: string }\n  /** A failure the user should see, phrased for humans. */\n  | { type: 'error'; message: string };",
        "refs": [
          "ChatCard",
          "ChatPageAction",
          "ChatQuestionSet"
        ]
      },
      "ChatFeedbackVerdict": {
        "kind": "type",
        "definition": "type ChatFeedbackVerdict = 'up' | 'down';",
        "description": "The thumbs verdict a visitor can give an answer."
      },
      "ChatLayout": {
        "kind": "type",
        "definition": "type ChatLayout = 'flush' | 'floating' | 'inset';",
        "description": "The three app shell modes a chat can be seated as a page in, AppLayout's and AppSidebar's (`AppSidebarLayout`), named here so the chat draws on the shell recipe without composing the sidebar."
      },
      "ChatLinkRenderer": {
        "kind": "type",
        "definition": "type ChatLinkRenderer = (props: {\n  href: string;\n  children: ReactNode;\n  /** Call on navigation: closes the panel when it covers the page. */\n  onNavigate: () => void;\n}) => ReactNode;",
        "description": "How the widget renders a link the model wrote."
      },
      "ChatModelOption": {
        "kind": "interface",
        "definition": "interface ChatModelOption {\n  /** Stable wire value: what the picker holds and the client sends. */\n  value: string;\n  /** The provider's model id the server calls. */\n  id: string;\n  /** Display name in the picker. */\n  label: string;\n  /** One line under the name in the picker. */\n  description: string;\n  /**\n   * Whether the model takes adaptive thinking and the effort dial. A model\n   * that predates them rejects both, so the handler sends it a plain request.\n   */\n  adaptiveThinking: boolean;\n}",
        "description": "One model the widget can offer in its picker and the server handler can\nserve. Shared by both halves so the wire value the client sends is one the\nserver knows."
      },
      "ChatPageAction": {
        "kind": "interface",
        "definition": "interface ChatPageAction {\n  /** Unique within the conversation: the provider runs each id once. */\n  id: string;\n  /** Which of the provider's `pageActions` runs it. An unknown name is ignored. */\n  name: string;\n  /** What the handler is handed. Must survive JSON. */\n  input?: unknown;\n  /** The reader's own press on a card made it (the way back to a page, Undo), where a reply's did not: a host that makes room for the page on a press reads it. */\n  pressed?: boolean;\n}",
        "description": "A change for the page itself, which lives in the browser where a server\ntool cannot reach: navigation, a table's view, the open tab, the theme. A\ntool returns it and the handler streams it; the provider runs the\n`pageActions` handler of the same `name` once, as the event arrives. The\npage owns what each name may do and checks `input` itself, since it came\nfrom the model."
      },
      "ChatPlaceholderCopy": {
        "kind": "interface",
        "definition": "interface ChatPlaceholderCopy {\n  /** A completion that produced no text. */\n  empty: string;\n  /** The reader stopped the response before any text arrived. */\n  stopped: string;\n  /** The transport failed before any text arrived. */\n  failed: string;\n  /**\n   * The status line of a reply in flight before the transport reports one of\n   * its own. Defaults to \"Thinking\". Optional so a full object written\n   * against the earlier shape still type-checks.\n   */\n  thinking?: string;\n}",
        "description": "The copy the hook writes itself: the status line of a reply that has not started, and the reply it shows when a transport ends a turn with nothing to show."
      },
      "ChatPlacement": {
        "kind": "type",
        "definition": "type ChatPlacement = ChatSide | 'floating';",
        "description": "A panel's seat: a dock edge, or floating free of both.",
        "refs": [
          "ChatSide"
        ]
      },
      "ChatQuestion": {
        "kind": "type",
        "definition": "type ChatQuestion = QuestionCardQuestion;",
        "description": "One question the agent asks: a prompt and the answers on offer. The shape QuestionCard draws.",
        "refs": [
          "QuestionCardQuestion"
        ]
      },
      "ChatQuestionSet": {
        "kind": "interface",
        "definition": "interface ChatQuestionSet {\n  /** Stable identity within the conversation. */\n  id: string;\n  /** Asked one at a time when there is more than one. A set of more than one holds the composer until it is answered or skipped. */\n  questions: ChatQuestion[];\n}",
        "description": "Questions the agent asks at the end of a reply, with the answers it can\nlist: one question or a short set, each taking one option or several.\nThe reply's text asks in words too, so a transport or a renderer that\ndrops the set still leaves a conversation that reads correctly.",
        "refs": [
          "ChatQuestion"
        ]
      },
      "ChatScreenPress": {
        "kind": "type",
        "definition": "type ChatScreenPress =\n  | { /** The id the page ran it under, which its receipt shares. */ id?: string; /** The path the page opened. */ open: string; /** The path they were on. */ from?: string }\n  | { id?: string; /** The control the page set, by its id. */ control: string; /** What it reads now. */ value: string; /** What it read before the press. */ before?: string }\n  | { id?: string; /** Several controls the page set together, as one view: each as one control's press has it. */ controls: { control: string; value: string; before?: string }[] };",
        "description": "What a press on a screen receipt already did, sent with the message the\npress says: Return took the person to a page, Undo set a control back.\nThe page does it first, so the reply never does it twice; the server\nchecks every field, tells the model it is done, and opens the reply with\nthe receipt of it."
      },
      "ChatSelection": {
        "kind": "interface",
        "definition": "interface ChatSelection {\n  /** The highlighted words. */\n  text: string;\n  /** What the highlight is, read from the page's structure. */\n  kind: SelectionKind;\n  /** The nearest `data-chat-source`: what the host says the element is. */\n  source?: string;\n  /** For a heading, the heading itself; otherwise the heading of the section it sits in. */\n  heading?: string;\n  /** What it sits in: the section's text, the paragraph, the code example, or the row. */\n  around?: string;\n  /** For a cell, its column's header. */\n  column?: string;\n  /** For a cell, the first cell of its row, which usually names the row. */\n  row?: string;\n  /** The link or button the highlight sits on, when it sits on one. */\n  control?: SelectionControl;\n}",
        "description": "A highlight and what it sits in.",
        "refs": [
          "SelectionControl",
          "SelectionKind"
        ]
      },
      "ChatSide": {
        "kind": "type",
        "definition": "type ChatSide = 'left' | 'right';",
        "description": "The edge a docked panel takes, and the edge it overlays from below the dock threshold."
      },
      "ChatTabsProps": {
        "kind": "component-props",
        "component": "ChatTabs",
        "see": "get_component(\"ChatWidget\", { export: \"ChatTabs\" })"
      },
      "ChatThreadProps": {
        "kind": "component-props",
        "component": "ChatThread",
        "see": "get_component(\"ChatThread\")"
      },
      "ChatThreadsProfile": {
        "kind": "interface",
        "definition": "interface ChatThreadsProfile extends ThreadPanelProfile {\n  /** The account's menu, such as its settings and signing out. Given, the profile row is AppSidebar's account card (an EntitySwitcher holding this account and these commands), as on an app rail, and it keeps its mark on the collapsed rail. */\n  actions?: EntitySwitcherAction[];\n}",
        "description": "The signed-in person at the rail's foot: ThreadPanel's profile, plus the account's menu AppSidebar draws.",
        "refs": [
          "EntitySwitcherAction",
          "ThreadPanelProfile"
        ]
      },
      "ChatThreadsProps": {
        "kind": "component-props",
        "component": "ChatThreads",
        "see": "get_component(\"ChatWidget\", { export: \"ChatThreads\" })"
      },
      "ChatTransport": {
        "kind": "type",
        "definition": "type ChatTransport = (\n  messages: ChatTransportMessage[],\n  signal: AbortSignal\n) => AsyncIterable<ChatEvent>;",
        "description": "A transport streams events for one exchange. Abort the signal to stop it.\n\nContract notes for implementations:\n- The consumer `break`s out of its `for await` loop on `done` (and on\n  abort), which invokes the iterator's `return()`: close any underlying\n  reader or connection in a `try/finally`.\n- Check the signal between yields; the consumer also guards its own loop,\n  but a transport that ignores abort keeps its own work running.\n- There is no first-event timeout on the consumer side: a transport that\n  can hang before its first yield should implement its own watchdog.",
        "refs": [
          "ChatEvent",
          "ChatTransportMessage"
        ]
      },
      "ChatTransportMessage": {
        "kind": "interface",
        "definition": "interface ChatTransportMessage {\n  role: 'user' | 'assistant';\n  content: string;\n  /**\n   * What was attached to a user message: names and kinds, never bytes. The\n   * scripted transport reads it to answer about the files. The fetch\n   * transport drops it before the request is built, so nothing about an\n   * attachment reaches the server.\n   */\n  attachments?: { name: string; kind: AttachmentItem['kind']; size?: number }[];\n  /** The change a card's press was about (`send`'s `change`): the preview's id and nothing more, which the server looks up for itself. */\n  change?: string;\n  /** What a press on a screen receipt already did on the page (`send`'s `did`): where Return took them, what Undo set back. The server checks it and tells the model it is done. */\n  did?: ChatScreenPress;\n  /** Record the request's context on this message (`send`'s `keepContext`). */\n  keepContext?: boolean;\n  /** The context a `keepContext` message was sent with, as `getContext` read it then; sent with it on every later request and sanitised like `path`. */\n  context?: string | null;\n  /** What the reader pointed at when a `keepContext` message was sent (ReaderFocusProvider), kept the same way. */\n  focus?: SentReaderFocusState | null;\n}",
        "refs": [
          "AttachmentItem",
          "ChatScreenPress",
          "FileKind",
          "SentReaderFocusState"
        ]
      },
      "ChatWidgetProps": {
        "kind": "component-props",
        "component": "ChatWidget",
        "see": "get_component(\"ChatWidget\", { export: \"ChatWidget\" })"
      },
      "CodeBlockProps": {
        "kind": "component-props",
        "component": "CodeBlock",
        "see": "get_component(\"CodeBlock\")"
      },
      "ComposerProps": {
        "kind": "component-props",
        "component": "Composer",
        "see": "get_component(\"Composer\")"
      },
      "DrillMenuEntry": {
        "kind": "type",
        "definition": "type DrillMenuEntry = DrillMenuItem | DrillMenuSection;",
        "description": "An entry on a level: a row, or a section of rows.",
        "refs": [
          "DrillMenuItem",
          "DrillMenuSection"
        ]
      },
      "DrillMenuItem": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "DrillMenuSection": {
        "kind": "component-props",
        "component": "DrillMenu",
        "see": "get_component(\"DrillMenu\")"
      },
      "EntitySwitcherAction": {
        "kind": "component-props",
        "component": "EntitySwitcher",
        "see": "get_component(\"EntitySwitcher\")"
      },
      "FeedbackSink": {
        "kind": "type",
        "definition": "type FeedbackSink = (exchangeId: string, verdict: ChatFeedbackVerdict) => Promise<void>;",
        "description": "Sends a thumbs verdict somewhere.",
        "refs": [
          "ChatFeedbackVerdict"
        ]
      },
      "FileKind": {
        "kind": "type",
        "definition": "type FileKind =\n  | 'pdf'\n  | 'document'\n  | 'spreadsheet'\n  | 'presentation'\n  | 'image'\n  | 'audio'\n  | 'video'\n  | 'archive'\n  | 'code'\n  | 'text'\n  | 'pasted'\n  | 'generic';"
      },
      "FollowupsSource": {
        "kind": "type",
        "definition": "type FollowupsSource = (\n  question: string,\n  answer: string,\n  signal: AbortSignal,\n  /** The context the page reports as the questions are written (`getContext`), so a highlight still held keeps them on it. */\n  context?: string | null\n) => Promise<string[]>;",
        "description": "A source of follow-up questions for a finished answer."
      },
      "GreetingCopy": {
        "kind": "interface",
        "definition": "interface GreetingCopy {\n  morning: string;\n  afternoon: string;\n  evening: string;\n}",
        "description": "The three greetings, overridable by a host that speaks differently."
      },
      "MentionItem": {
        "kind": "component-props",
        "component": "Mention",
        "see": "get_component(\"Mention\")"
      },
      "MentionSource": {
        "kind": "type",
        "definition": "type MentionSource = {\n  /** The single character that opens this source. */\n  trigger: string;\n  /** The items it offers. */\n  items: MentionItem[];\n  /** Finds items for what is typed, spaces included, when `items` would be too long. */\n  search?: (query: string) => MentionItem[];\n  /** Reads an unlisted item off the start of a text. */\n  match?: (text: string) => MentionItem | null | undefined;\n  /** Accessible name for this source's menu. */\n  label?: string;\n  /** A Composer button opening this list with a search; `icon` defaults to the trigger, `label` to the source's. */\n  button?: { icon?: string | React.ReactNode; label?: string };\n};",
        "description": "Everything one trigger character opens: `@` for entities, `/` for skills.",
        "refs": [
          "MentionItem"
        ]
      },
      "ModelPickerProps": {
        "kind": "component-props",
        "component": "ModelPicker",
        "see": "get_component(\"ModelPicker\")"
      },
      "PromptSuggestion": {
        "kind": "interface",
        "definition": "interface PromptSuggestion {\n  /** Stable identifier passed to `onValueChange`. */\n  id: string;\n  /** The suggestion text shown in the chip. */\n  label: string;\n  /** Optional leading icon — Material Symbol name (string) or custom element (ReactNode). In the `cards` layout it stands in the card's cover. */\n  icon?: string | React.ReactNode;\n  /** A quiet second line under the label, drawn by the `tiles`, `cards` and `list` layouts: what the tile leads to, the full question a card asks, or the rest of a row's line beside its label. The chip layouts have no room for it and leave it out. */\n  description?: string;\n}",
        "description": "One tappable suggestion in the row."
      },
      "PromptSuggestionsProps": {
        "kind": "component-props",
        "component": "PromptSuggestions",
        "see": "get_component(\"PromptSuggestions\")"
      },
      "QuestionCardLabels": {
        "kind": "interface",
        "definition": "interface QuestionCardLabels {\n  /** The last row, when `other` is set. */\n  other: string;\n  /** The placeholder of the field it opens. */\n  otherPlaceholder: string;\n  /** Sends the answers. */\n  submit: string;\n  /** Moves to the next question. */\n  next: string;\n  /** Moves back a question. */\n  back: string;\n  /** Declines a lone question, or passes over one question of a set. */\n  skip: string;\n  /** Declines the whole set, or what is left of it once something is answered. Defaults to \"Skip all\". */\n  skipAll?: string;\n  /** Shown once skipped. */\n  skipped: string;\n  /** Shown when the moment to answer passed. */\n  unanswered: string;\n  /** The step count by a set's heading. */\n  step: (current: number, total: number) => string;\n  /** Above a one-answer question's options. */\n  chooseOne: string;\n  /** Above a several-answer question's options, from its `min` and `max`. */\n  chooseMany: (min: number, max: number, total: number) => string;\n  /** Under the option `defaultValue` picked. Defaults to \"Suggested\". */\n  suggested?: string;\n  /** Read aloud after each option picked. Defaults to \"(chosen)\". */\n  chosen?: string;\n}",
        "description": "Every word the card draws itself."
      },
      "QuestionCardQuestion": {
        "kind": "component-props",
        "component": "QuestionCard",
        "see": "get_component(\"QuestionCard\")"
      },
      "QuestionSummaryItem": {
        "kind": "interface",
        "definition": "interface QuestionSummaryItem {\n  /** The question, as it was asked. */\n  prompt: string;\n  /** Every answer given, as the person would say each one. Empty when none was. */\n  answers: string[];\n}",
        "description": "One question in a summary, and what was answered to it."
      },
      "QuestionSummaryOwnProps": {
        "kind": "type",
        "definition": "type QuestionSummaryOwnProps = {\n  /** The questions and their answers, in the order they were asked. */\n  items: QuestionSummaryItem[];\n  /** What stands in the answer's place for a question left without one. */\n  missingLabel?: string;\n  /**\n   * `card` draws the summary in its own hairline frame, as a set's record\n   * under the reply that asked it. `plain` drops the frame, for a surface\n   * that brings its own, such as the message bubble that sent the answers.\n   */\n  variant?: 'card' | 'plain';\n  /** Additional CSS classes */\n  className?: string;\n};",
        "description": "Props owned by QuestionSummary itself — everything else falls through to the root element.",
        "refs": [
          "QuestionSummaryItem"
        ]
      },
      "QuestionSummaryProps": {
        "kind": "interface",
        "definition": "interface QuestionSummaryProps\n  extends QuestionSummaryOwnProps,\n    Omit<React.ComponentPropsWithoutRef<'dl'>, keyof QuestionSummaryOwnProps> {}",
        "refs": [
          "QuestionSummaryOwnProps"
        ]
      },
      "RailSlot": {
        "kind": "type",
        "definition": "type RailSlot = boolean | ((ctx: { overlay: boolean; close: () => void }) => ReactNode);",
        "description": "A rail slot: the widget's own panel, or a render prop for a custom one."
      },
      "SelectionControl": {
        "kind": "interface",
        "definition": "interface SelectionControl {\n  /** A link goes somewhere; a button does something on the page. */\n  role: 'link' | 'button';\n  /** Its accessible name: its `aria-label`, or its visible words. */\n  name: string;\n  /** For a link, where it goes, as the page wrote it. */\n  href?: string;\n  /** For a link, whether it opens in a new tab. */\n  newTab?: boolean;\n  /** What pressing it opens, when it says. */\n  popup?: SelectionPopup;\n}",
        "description": "The link or button a highlight sits on.",
        "refs": [
          "SelectionPopup"
        ]
      },
      "SelectionKind": {
        "kind": "type",
        "definition": "type SelectionKind = 'prose' | 'heading' | 'code' | 'cell';",
        "description": "The kinds of thing a highlight can be, read from the page's structure."
      },
      "SelectionPopup": {
        "kind": "type",
        "definition": "type SelectionPopup = 'menu' | 'dialog' | 'listbox' | 'tree' | 'grid';",
        "description": "What a control opens when pressed, read from `aria-haspopup`."
      },
      "SentReaderFocus": {
        "kind": "type",
        "definition": "type SentReaderFocus =\n  | { kind: 'text'; selection: ChatSelection; table?: string; row?: string; rowName?: string; rows?: string[]; column?: string }\n  | { kind: 'rows'; table: string; label: string; ids: string[]; count: number; all: boolean }\n  | { kind: 'record'; id: string; label: string; recordKind?: string };",
        "description": "One thing the reader points at, as a request carries it: no DOM, ids capped.",
        "refs": [
          "ChatSelection"
        ]
      },
      "SentReaderFocusState": {
        "kind": "interface",
        "definition": "interface SentReaderFocusState {\n  focus: SentReaderFocus;\n  others?: SentReaderFocus[];\n}",
        "description": "The focus and what else is still ticked or open, as a request carries them.",
        "refs": [
          "SentReaderFocus"
        ]
      },
      "Starter": {
        "kind": "interface",
        "definition": "interface Starter {\n  id: string;\n  label: string;\n}",
        "description": "One conversation starter on the welcome screen."
      },
      "ThreadPanelGroup": {
        "kind": "component-props",
        "component": "ThreadPanel",
        "see": "get_component(\"ThreadPanel\")"
      },
      "ThreadPanelProfile": {
        "kind": "component-props",
        "component": "ThreadPanel",
        "see": "get_component(\"ThreadPanel\")"
      },
      "ThreadPanelProject": {
        "kind": "component-props",
        "component": "ThreadPanel",
        "see": "get_component(\"ThreadPanel\")"
      },
      "ThreadPanelProps": {
        "kind": "component-props",
        "component": "ThreadPanel",
        "see": "get_component(\"ThreadPanel\")"
      },
      "ThreadsLabels": {
        "kind": "interface",
        "definition": "interface ThreadsLabels {\n  /** The row menu's pin action. Defaults to \"Pin\". */\n  pin?: string;\n  /** The row menu's unpin action. Defaults to \"Unpin\". */\n  unpin?: string;\n  /** The row menu's rename action. Defaults to \"Rename\". */\n  rename?: string;\n  /** The row menu's delete action. Defaults to \"Delete\". */\n  delete?: string;\n  /** A new project's name, given its ordinal. Defaults to \"New project <n>\". */\n  newProject?: (index: number) => string;\n  /** A new project's meta line. Defaults to \"now\". */\n  newProjectMeta?: string;\n}",
        "description": "The words the thread engine writes into its state, each with an English default."
      },
      "ThreadsOptions": {
        "kind": "interface",
        "definition": "interface ThreadsOptions {\n  /** The history to start from. The groups' labels are the host's. */\n  groups?: ThreadPanelGroup[];\n  /** The projects section, when the rail shows one. */\n  projects?: ThreadPanelProject[];\n  /** The group pinned threads move into. Created on first pin when absent. */\n  pinnedGroup?: string;\n  /** The group a new thread is born into. Defaults to the first non-pinned group. */\n  homeGroup?: string;\n  /**\n   * The name a new thread gets once its shimmer resolves. Called with the\n   * thread's ordinal; a host with a real title generator returns a promise.\n   */\n  nameThread?: (index: number) => string | Promise<string>;\n  /** How long the naming shimmer runs. */\n  namingDelayMs?: number;\n  /** Offer pin and unpin in each row's menu, and keep the pinned group. */\n  pins?: boolean;\n  /** Keep each row's detail anatomy (description, status, icon, meta). Off strips rows to bare titles. */\n  details?: boolean;\n  /** The label of the New chat row and tab. */\n  newThreadLabel?: string;\n  /** The row actions' names and a new project's name and meta, merged over their English defaults. */\n  labels?: ThreadsLabels;\n  /** Called when a thread is selected, so a host can load its conversation. */\n  onSelect?: (threadId: string) => void;\n  onRename?: (threadId: string, title: string) => void;\n  onDelete?: (threadId: string) => void;\n  onPin?: (threadId: string, pinned: boolean) => void;\n}",
        "refs": [
          "ThreadPanelGroup",
          "ThreadPanelProject",
          "ThreadsLabels"
        ]
      },
      "ThreadTabsProps": {
        "kind": "component-props",
        "component": "ThreadTabs",
        "see": "get_component(\"ThreadTabs\")"
      },
      "ThreadTabStatus": {
        "kind": "type",
        "definition": "type ThreadTabStatus = 'idle' | 'working' | 'unread' | 'waiting' | 'error';",
        "description": "What a tab's leading dot reports — ThreadPanel's thread statuses, so a session reads the same in the rail and in the strip."
      }
    },
    "externalTypes": {
      "AbortSignal": "typescript",
      "AsyncIterable": "typescript",
      "ComponentPropsWithoutRef": "react",
      "Omit": "typescript",
      "Partial": "typescript",
      "Pick": "typescript",
      "Promise": "typescript",
      "ReactNode": "react",
      "Record": "typescript"
    }
  }
};
