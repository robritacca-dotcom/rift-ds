// AUTO-GENERATED — do not edit by hand.
// Source of truth: src/components/registry.json, src/chat/registry.json and
// the prop JSDoc in src/components and src/chat (via react-docgen-typescript
// — settings in scripts/component-docgen.mjs, shared with Storybook's props
// tables).
// Regenerate: node scripts/generate-component-api.mjs (runs via predev/prebuild).

/** One documented own prop, as it ships in the .d.ts and Storybook. */
export interface ComponentPropApi {
  name: string;
  /** The resolved TypeScript type, literal unions expanded. */
  type: string;
  /** The members of a literal union, quotes stripped and sorted: set whenever docgen reports one, a named alias (`AgentStatusState`, whose `type` is only the alias name) included. */
  values?: string[];
  required: boolean;
  /** The prop's JSDoc description — present on every own prop, build-enforced. */
  description: string;
  defaultValue?: string;
  /** The number a default written as arithmetic comes to (`50 * 1024 * 1024` is 52428800). */
  defaultResolved?: number;
  /** Set when the prop carries an @deprecated tag; the replacement guidance. */
  deprecated?: string;
  /** The in-repo types the prop's declared type mentions, each a key of the entry's `types`. */
  typeRefs?: string[];
}

/** One exported component and its documented props. */
export interface ComponentExportApi {
  component: string;
  props: ComponentPropApi[];
  /** Set when the component itself carries an @deprecated tag; the replacement guidance. */
  deprecated?: string;
}

/** One public registry entry: a component, or the chat widget. */
export interface ComponentApiEntry {
  /** A library component, or the composed chat widget (src/chat/registry.json). */
  kind: 'component' | 'widget';
  name: string;
  label: string;
  slug: string;
  /** A component category id, or 'widget'. */
  category: string;
  description: string;
  /** Whether the module declares 'use client'. */
  client: boolean;
  /** Deep import subpath; the barrel named in `barrel` also re-exports it. */
  importPath: string;
  /** 'charts' modules need the optional recharts peer; 'main' modules never do; 'chat' is the widget's own subpath with its own peers. */
  barrel: 'main' | 'charts' | 'chat';
  /** Set when the registry-named component is deprecated; the replacement guidance. */
  deprecated?: string;
  exports: ComponentExportApi[];
}

/** The full prop API for every public component, in registry (alphabetical) order, then the chat widget. */
export const componentApi: readonly ComponentApiEntry[] = [
  {
    "kind": "component",
    "name": "Accordion",
    "label": "Accordion",
    "slug": "accordion",
    "category": "data-display",
    "description": "Collapsible content sections for organising related information.",
    "client": true,
    "importPath": "rift-ds/components/Accordion/Accordion",
    "barrel": "main",
    "exports": [
      {
        "component": "Accordion",
        "props": [
          {
            "name": "items",
            "type": "AccordionItem[]",
            "required": true,
            "description": "List of accordion items",
            "typeRefs": [
              "AccordionItem"
            ]
          },
          {
            "name": "multiple",
            "type": "boolean",
            "required": false,
            "description": "Allow multiple items open at once",
            "defaultValue": "false"
          },
          {
            "name": "expanded",
            "type": "string[]",
            "required": false,
            "description": "IDs of the expanded items, for a controlled accordion. Leave it undefined\nto let the component keep its own open state, seeded from\n`defaultExpanded`."
          },
          {
            "name": "defaultExpanded",
            "type": "string[]",
            "required": false,
            "description": "IDs of initially expanded items when the accordion is uncontrolled",
            "defaultValue": "[]"
          },
          {
            "name": "onExpandedChange",
            "type": "((expanded: string[]) => void)",
            "required": false,
            "description": "Called with the IDs of the expanded items after the user opens or closes one"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ActionBar",
    "label": "Action bar",
    "slug": "action-bar",
    "category": "actions",
    "description": "A bar docked to the bottom of a long list or form, with a summary line and the primary actions over a progressive blur.",
    "client": false,
    "importPath": "rift-ds/components/ActionBar/ActionBar",
    "barrel": "main",
    "exports": [
      {
        "component": "ActionBar",
        "props": [
          {
            "name": "summary",
            "type": "ReactNode",
            "required": false,
            "description": "The summary line at the bar's start, such as \"23 students still to\nmark\". It is a polite live region, so a count that changes while the\nreader works is announced once it settles."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "The actions at the bar's end, typically one or two Buttons with the\nprimary action last. On a narrow bar they wrap below the summary and\nhold the end edge."
          },
          {
            "name": "sticky",
            "type": "boolean",
            "required": false,
            "description": "Whether the bar holds to the bottom of its scroll container while the\ncontent scrolls under it. Off, it sits in flow after the content.",
            "defaultValue": "true"
          },
          {
            "name": "blur",
            "type": "boolean",
            "required": false,
            "description": "Whether the content fades under a progressive blur that reaches above\nthe bar. Off, the bar is a solid surface with a hairline at its top\nedge.",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the root.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ActionCard",
    "label": "Action card",
    "slug": "action-card",
    "category": "ai",
    "description": "A change an assistant proposes and the reader confirms, then the record of what happened, with Undo while it can be reversed.",
    "client": false,
    "importPath": "rift-ds/components/ActionCard/ActionCard",
    "barrel": "main",
    "exports": [
      {
        "component": "ActionCard",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": true,
            "description": "What the change is, with how much it touches: \"Cancel orders: 69 orders\". Collides with the native `title` tooltip attribute on purpose: the card shows it."
          },
          {
            "name": "detail",
            "type": "ReactNode",
            "required": false,
            "description": "A quiet line under the title: what the change leaves alone, and why (\"Left as they are: 2 already shipped\")."
          },
          {
            "name": "facts",
            "type": "ActionReadoutFact[]",
            "required": false,
            "description": "What the change will do, a line each, as ActionReadout lists what one did: shown over Confirm, then kept, under the receipt, by the confirmed record. A dismissed or undone card is one row and shows none. Write them for the state the card is in.",
            "typeRefs": [
              "ActionReadoutFact"
            ]
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "The mark trailing the title: a Material Symbol name, or your own element."
          },
          {
            "name": "status",
            "type": "ActionCardStatus",
            "required": false,
            "description": "Where the change stands. Fully controlled by design: the host makes the change, so it owns whether it was made. `proposed` offers Confirm and Dismiss; the others are the card's record. Defaults to `proposed`.",
            "values": [
              "confirmed",
              "dismissed",
              "proposed",
              "undone"
            ],
            "defaultValue": "'proposed'",
            "typeRefs": [
              "ActionCardStatus"
            ]
          },
          {
            "name": "receipt",
            "type": "ReactNode",
            "required": false,
            "description": "What the confirmed card says was done: \"69 orders cancelled\". Defaults to the title."
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\"",
            "required": false,
            "description": "The colour of Confirm: `destructive` for a change that takes something away (a cancellation, a refund). Defaults to `default`.",
            "values": [
              "default",
              "destructive"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onConfirm",
            "type": "(() => void)",
            "required": false,
            "description": "Called by Confirm. The host makes the change, then sets `status` to `confirmed`."
          },
          {
            "name": "onDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Called by Dismiss. The host sets `status` to `dismissed`; nothing changed."
          },
          {
            "name": "onUndo",
            "type": "(() => void)",
            "required": false,
            "description": "Called by Undo on a confirmed card, shown only when this is set. The host reverses the change and sets `status` to `undone`."
          },
          {
            "name": "confirmLabel",
            "type": "string",
            "required": false,
            "description": "The Confirm button's words. Defaults to \"Confirm\".",
            "defaultValue": "'Confirm'"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "The Dismiss button's words. Not \"Cancel\", which beside a cancellation reads as the action itself. Defaults to \"Dismiss\".",
            "defaultValue": "'Dismiss'"
          },
          {
            "name": "undoLabel",
            "type": "string",
            "required": false,
            "description": "The Undo button's words. Defaults to \"Undo\".",
            "defaultValue": "'Undo'"
          },
          {
            "name": "confirmedLabel",
            "type": "string",
            "required": false,
            "description": "The read-out where Confirm stood, on a confirmed card that keeps its `facts`. Defaults to \"Confirmed\".",
            "defaultValue": "'Confirmed'"
          },
          {
            "name": "dismissedLabel",
            "type": "string",
            "required": false,
            "description": "What a dismissed card says after its title. Defaults to \"Not changed\".",
            "defaultValue": "'Not changed'"
          },
          {
            "name": "undoneLabel",
            "type": "string",
            "required": false,
            "description": "What an undone card says after its title. Defaults to \"Undone\".",
            "defaultValue": "'Undone'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ActionReadout",
    "label": "Action readout",
    "slug": "action-readout",
    "category": "ai",
    "description": "What a confirmed change did: a title over a list of facts, worked out from the records as they were just before it.",
    "client": false,
    "importPath": "rift-ds/components/ActionReadout/ActionReadout",
    "barrel": "main",
    "exports": [
      {
        "component": "ActionReadout",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": true,
            "description": "What was done, with how much: \"69 orders cancelled\". Collides with the native `title` tooltip attribute on purpose: the readout shows it."
          },
          {
            "name": "facts",
            "type": "ActionReadoutFact[]",
            "required": true,
            "description": "What it did, a line each: the status it moved, the money it touched, who it reached.",
            "typeRefs": [
              "ActionReadoutFact"
            ]
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "A leading mark beside the title: a Material Symbol name, or your own element."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AgentPlan",
    "label": "Agent plan",
    "slug": "agent-plan",
    "category": "ai",
    "description": "A collapsible checklist of an agent's task, with live step states and a progress readout.",
    "client": true,
    "importPath": "rift-ds/components/AgentPlan/AgentPlan",
    "barrel": "main",
    "exports": [
      {
        "component": "AgentPlan",
        "props": [
          {
            "name": "steps",
            "type": "AgentPlanStep[]",
            "required": true,
            "description": "The plan, in order. Step status drives each row's indicator and colour.",
            "typeRefs": [
              "AgentPlanStep"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Header text. Left unset, it is computed from the steps —\n\"3 steps left\", or \"All steps complete\" once everything is done.\nNote: this shadows the native `title` tooltip attribute, which AgentPlan does not expose."
          },
          {
            "name": "remainingLabel",
            "type": "((remaining: number) => string)",
            "required": false,
            "description": "The computed header while steps remain, given how many are left.\nDefaults to \"1 step left\" or \"N steps left\". Ignored when `title` is set.",
            "defaultValue": "(remaining: number) =>\n  `${remaining} step${remaining === 1 ? '' : 's'} left`"
          },
          {
            "name": "completeLabel",
            "type": "string",
            "required": false,
            "description": "The computed header once every step is complete. Defaults to\n\"All steps complete\". Ignored when `title` is set.",
            "defaultValue": "'All steps complete'"
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<AgentPlanStepStatus, string>>",
            "required": false,
            "description": "Visually hidden text announcing each step's status after its label.\nMerged over the English defaults (Not started, In progress, Completed, Failed).",
            "typeRefs": [
              "AgentPlanStepStatus"
            ]
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Open state for controlled use. Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Open state for uncontrolled use.",
            "defaultValue": "true"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires whenever the step list opens or closes."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AgentRail",
    "label": "Agent rail",
    "slug": "agent-rail",
    "category": "ai",
    "description": "The companion rail of an agent product: the agent's portrait over tabbed panes for activity, approvals, automations, and personalization.",
    "client": false,
    "importPath": "rift-ds/components/AgentRail/AgentRail",
    "barrel": "main",
    "exports": [
      {
        "component": "AgentRail",
        "props": [
          {
            "name": "profile",
            "type": "AgentRailProfile",
            "required": false,
            "description": "The agent this rail belongs to, rendered as the header's portrait block.",
            "typeRefs": [
              "AgentRailProfile"
            ]
          },
          {
            "name": "tabs",
            "type": "AgentRailTab[]",
            "required": true,
            "description": "The rail's tabs, in display order. Each carries its own pane.",
            "typeRefs": [
              "AgentRailTab"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Id of the tab on stage. The rail is fully controlled by design, so the\nhost owns the state: it holds no hooks and renders from a Server Component.\nFalls back to the first tab."
          },
          {
            "name": "onValueChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the chosen tab's id."
          },
          {
            "name": "activeTab",
            "type": "string",
            "required": false,
            "description": "Legacy name for `value`.",
            "deprecated": "Use `value` instead."
          },
          {
            "name": "onTabChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Legacy change callback; fires alongside `onValueChange`.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "tabsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the tab strip.",
            "defaultValue": "'Agent views'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the rail.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "onCollapse",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the rail's collapse affordance is pressed. The button renders\nonly when this is given, pinned to the rail's top trailing corner. It is\na chevron rather than a cross on purpose: the host's own close control\nis usually a cross a few pixels away, and two of them side by side read\nas two ways to dismiss the same thing."
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the collapse affordance.",
            "defaultValue": "'Collapse the agent panel'"
          },
          {
            "name": "collapseVariant",
            "type": "\"chevron\" | \"close\"",
            "required": false,
            "description": "How the collapse affordance is drawn. `chevron` (the default) pins a chevron to the leading corner, clear of a host's own controls. `close` pins a cross to the trailing corner, for a rail that is its card's only way out or whose host wants the way out where a panel's close usually is.",
            "values": [
              "chevron",
              "close"
            ],
            "defaultValue": "'chevron'"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered under the pane, outside its scroll — a sign-out row, a quiet hint."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AgentStatus",
    "label": "Agent status",
    "slug": "agent-status",
    "category": "ai",
    "description": "What an agent is doing right now, as a dot matrix and status line, a floating pill, a square mark for icon slots, or a ring around any element.",
    "client": true,
    "importPath": "rift-ds/components/AgentStatus/AgentStatus",
    "barrel": "main",
    "exports": [
      {
        "component": "AgentStatus",
        "props": [
          {
            "name": "state",
            "type": "AgentStatusState",
            "required": false,
            "description": "What the agent is doing. Drives the colour, the default label, and whether the matrix animates. `waiting` takes the warning status colour, `done` the positive one (with a tick) and `error` the error one (with a cross); the other three stay monochrome.",
            "values": [
              "done",
              "error",
              "idle",
              "thinking",
              "waiting",
              "working"
            ],
            "defaultValue": "'thinking'",
            "typeRefs": [
              "AgentStatusState"
            ]
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Status text. Falls back to a default for the state. Ignored when `children` are given."
          },
          {
            "name": "pattern",
            "type": "\"braille\" | \"orbit\" | \"breathe\" | \"snake\" | \"fill-sweep\" | \"pulse\" | \"columns\" | \"checkerboard\" | \"scan\" | \"rain\" | \"cascade\" | \"sparkle\" | \"wave-rows\" | \"helix\" | \"diagonal-swipe\" | \"twinkle\"",
            "required": false,
            "description": "Which dot-matrix choreography to run while the agent is active. Defaults to `orbit`. `waiting` with no pattern draws its glyph instead, a prompt whose cursor breathes (the same as AgentStatusMark); `done` and `error` draw a tick and a cross whatever the pattern.",
            "values": [
              "braille",
              "breathe",
              "cascade",
              "checkerboard",
              "columns",
              "diagonal-swipe",
              "fill-sweep",
              "helix",
              "orbit",
              "pulse",
              "rain",
              "scan",
              "snake",
              "sparkle",
              "twinkle",
              "wave-rows"
            ],
            "typeRefs": [
              "AgentStatusPattern"
            ]
          },
          {
            "name": "shimmer",
            "type": "boolean",
            "required": false,
            "description": "Sweep a highlight across the label while the agent is active. Defaults to\non for `thinking`, `working` and `waiting`, off for the resting states."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\" | \"sm\" | \"md\"",
            "required": false,
            "description": "Indicator and text scale, paired with ChatMessage's sizes: `default`\nmatches default message text, `compact` matches compact message text.\n`sm` and `md` are legacy aliases for `compact` and `default`.",
            "values": [
              "compact",
              "default",
              "md",
              "sm"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "variant",
            "type": "\"inline\" | \"bar\" | \"pill\"",
            "required": false,
            "description": "`inline` sits in a line of content; `bar` is a full-width row for the\ntop of a panel; `pill` is a glass pill for a status that floats over\nthe page while a run goes on; once it ends the dots draw a tick or a\ncross in the status colour, as in every variant. The pill does not\nposition itself.",
            "values": [
              "bar",
              "inline",
              "pill"
            ],
            "defaultValue": "'inline'"
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "A trailing control after the status text, such as a link that opens the run. Meant for the `pill` and `bar` variants."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Status text, when it needs markup the `label` string cannot express."
          }
        ]
      },
      {
        "component": "AgentStatusMark",
        "props": [
          {
            "name": "state",
            "type": "AgentStatusState",
            "required": false,
            "description": "What the agent is doing. Drives the colour and whether the dots animate, as on AgentStatus. Defaults to `working`, unlike AgentStatus's `thinking`: the mark stands in for an icon on a control (AiButton's, a pill's), where the commonest moment it is drawn is a run under way, while the labelled AgentStatus most often opens a reply.",
            "values": [
              "done",
              "error",
              "idle",
              "thinking",
              "waiting",
              "working"
            ],
            "defaultValue": "'working'",
            "typeRefs": [
              "AgentStatusState"
            ]
          },
          {
            "name": "pattern",
            "type": "\"braille\" | \"orbit\" | \"breathe\" | \"snake\" | \"fill-sweep\" | \"pulse\" | \"columns\" | \"checkerboard\" | \"scan\" | \"rain\" | \"cascade\" | \"sparkle\" | \"wave-rows\" | \"helix\" | \"diagonal-swipe\" | \"twinkle\"",
            "required": false,
            "description": "Which choreography to run while the agent is active: every AgentStatus pattern, redrawn for the square grid. Defaults to `orbit`. `waiting` with no pattern draws its glyph instead, a prompt whose cursor breathes; `done` and `error` draw a tick and a cross whatever the pattern.",
            "values": [
              "braille",
              "breathe",
              "cascade",
              "checkerboard",
              "columns",
              "diagonal-swipe",
              "fill-sweep",
              "helix",
              "orbit",
              "pulse",
              "rain",
              "scan",
              "snake",
              "sparkle",
              "twinkle",
              "wave-rows"
            ],
            "typeRefs": [
              "AgentStatusPattern"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AiButton",
    "label": "AI button",
    "slug": "ai-button",
    "category": "ai",
    "description": "The AI entry point: a turning gradient ring that reports the agent's status, with a hover-summoned summary and a panel for what the agent asks of you.",
    "client": true,
    "importPath": "rift-ds/components/AiButton/AiButton",
    "barrel": "main",
    "exports": [
      {
        "component": "AiButton",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Button text content",
            "defaultValue": "'Ask AI'"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading icon — Material Symbol name (string) or custom element (ReactNode)",
            "defaultValue": "'auto_awesome'"
          },
          {
            "name": "iconOnly",
            "type": "boolean",
            "required": false,
            "description": "Draws the button holding only its icon, on an even box, for a tight bar. The label stays as its accessible name.",
            "defaultValue": "false"
          },
          {
            "name": "tooltip",
            "type": "string | false",
            "required": false,
            "description": "The hover and focus tooltip of the icon-only form, which names itself as\nIconButton does: by default it carries `label`. Pass a string to show\ndifferent wording, or `false` to opt out. A button with a `summary`\nshows none, since its panel opens on the same hover."
          },
          {
            "name": "tooltipPosition",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Which side the tooltip opens on. `start` and `end` follow the reading direction.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Button size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the button is disabled"
          },
          {
            "name": "state",
            "type": "AgentStatusState",
            "required": false,
            "description": "What the agent behind the button is doing, in AgentStatus's vocabulary.\nThe label never changes; the icon carries the state. `thinking` and\n`working` show AgentStatusMark and spin the ring faster, `waiting` shows\nthe mark's prompt glyph in the warning colour with the ring at rest, and `done` and\n`error` turn the button to their status colours with the mark drawing a\ntick or a cross in the status colour, then return to the resting look after a\nbeat. The button stays clickable throughout, unlike Button's\n`loading`, so a click can open the conversation to watch the work.",
            "values": [
              "done",
              "error",
              "idle",
              "thinking",
              "waiting",
              "working"
            ],
            "typeRefs": [
              "AgentStatusState"
            ]
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<AgentStatusState, string>>",
            "required": false,
            "description": "What a screen reader hears when the state changes, per state, merged over the English defaults; `idle` says nothing.",
            "typeRefs": [
              "AgentStatusState"
            ]
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Optional href — renders as <a> instead of <button>"
          },
          {
            "name": "target",
            "type": "string",
            "required": false,
            "description": "Optional target attribute for links"
          },
          {
            "name": "rel",
            "type": "string",
            "required": false,
            "description": "Optional rel attribute for links"
          },
          {
            "name": "summary",
            "type": "AiButtonSummary",
            "required": false,
            "description": "A TLDR panel the button can summon: overline, title, a pre-written\nsummary revealed through a skeleton beat and a typed stream (once per\nmount — later openings show it instantly, as if cached), and optional\nprompt chips. Hovering the button opens it after the standard hover\ndelay; the pointer keeps it alive anywhere over the button or panel,\nand it hides a grace period after leaving both. Omit for the plain\nbutton.",
            "typeRefs": [
              "AiButtonSummary"
            ]
          },
          {
            "name": "summaryPlacement",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "Which side of the button the summary panel opens on.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "request",
            "type": "ReactNode",
            "required": false,
            "description": "What the agent needs from the person while `state` is `waiting`: any\ncontent, drawn in a glass panel at the button. An InterruptCard approval\nis the usual filling; a question, a form or a preview work the same way.\nIt opens each time the state becomes `waiting` and stays open without\nhover. Escape or a click on the button folds it back into the button,\nwhere the waiting mark keeps showing, and another click opens it again.\nWhile it is open the summary panel never opens."
          },
          {
            "name": "requestOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the request panel is open, for a host that owns it (say, to keep it shut while the chat shows the request). Leave undefined to let the button manage it."
          },
          {
            "name": "defaultRequestOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the request panel starts open, when the button manages it. Each later move into `waiting` opens it again.",
            "defaultValue": "true"
          },
          {
            "name": "onRequestOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires when the request panel opens or closes, including when a move into `waiting` opens it."
          },
          {
            "name": "requestPlacement",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "Which side of the button the request panel opens on.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "requestRegionLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the request panel.",
            "defaultValue": "'Waiting for you'"
          },
          {
            "name": "summaryPinned",
            "type": "boolean",
            "required": false,
            "description": "Holds the summary panel open regardless of hover — for callers that\nreveal it on their own signal (scroll depth, dwell). Hover mechanics\nstill run when it flips back off.",
            "defaultValue": "false"
          },
          {
            "name": "onSummaryDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the panel's dismiss button is pressed. The panel closes itself either way; hovering away and back re-summons it."
          },
          {
            "name": "onSummarySuggestion",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the tapped summary suggestion's `id`."
          },
          {
            "name": "summaryRegionLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "Accessible name of the summary panel, given the summary's title. Defaults to \"Summary: \" followed by the title.",
            "defaultValue": "(title: string) => `Summary: ${title}`"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the summary panel's dismiss button.",
            "defaultValue": "'Dismiss summary'"
          },
          {
            "name": "suggestionsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the summary panel's group of prompt chips.",
            "defaultValue": "'Suggested prompts'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Alert",
    "label": "Alert",
    "slug": "alert",
    "category": "feedback",
    "description": "Contextual feedback with status variants, optional dismiss, and compact sizing.",
    "client": false,
    "importPath": "rift-ds/components/Alert/Alert",
    "barrel": "main",
    "exports": [
      {
        "component": "Alert",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Alert title text.\nNote: this shadows the native `title` tooltip attribute, which Alert does not expose."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "The body under the title. Plain text is the usual case; it also takes a short run of markup, such as a sentence with a Link in it or a list of two or three items."
          },
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Alert variant determines colour and icon",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'info'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "Actions under the description: one or two compact Buttons or a Link that act on what the alert says (retry, review, undo)."
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether the alert can be dismissed",
            "defaultValue": "false"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Custom icon override — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "onDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Callback when dismiss button is clicked"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the dismiss button",
            "defaultValue": "'Dismiss alert'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AlertDialog",
    "label": "Alert dialog",
    "slug": "alert-dialog",
    "category": "overlays",
    "description": "Modal confirmation overlay with title, description, and confirm / cancel actions.",
    "client": true,
    "importPath": "rift-ds/components/AlertDialog/AlertDialog",
    "barrel": "main",
    "exports": [
      {
        "component": "AlertDialog",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the dialog is open"
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Callback when dialog requests to close"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Dialog title, rendered as the heading that names the dialog. Replaces the\nnative `title` tooltip attribute."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "Dialog description / body text"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Content between the description and the actions: a type-to-confirm\nfield, a checkbox, a short list of what will be removed. Keep it to what\nthe decision needs; a form of its own belongs in a Dialog."
          },
          {
            "name": "confirmLabel",
            "type": "string",
            "required": false,
            "description": "Confirm button label",
            "defaultValue": "'Confirm'"
          },
          {
            "name": "cancelLabel",
            "type": "string",
            "required": false,
            "description": "Cancel button label",
            "defaultValue": "'Cancel'"
          },
          {
            "name": "onConfirm",
            "type": "(() => void)",
            "required": false,
            "description": "Callback when confirm is clicked"
          },
          {
            "name": "onCancel",
            "type": "(() => void)",
            "required": false,
            "description": "Callback when cancel is clicked"
          },
          {
            "name": "confirmDisabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the confirm action is unavailable, for a decision that needs\nsomething first: the name typed into a confirm field, a box ticked.",
            "defaultValue": "false"
          },
          {
            "name": "confirmLoading",
            "type": "boolean",
            "required": false,
            "description": "Whether the confirmed action is in flight. The confirm button shows its\nspinner and takes no press, and Cancel, Escape and the backdrop are held\nuntil it finishes, so the dialog cannot close under the work. Pair it\nwith `closeOnConfirm={false}`.",
            "defaultValue": "false"
          },
          {
            "name": "closeOnConfirm",
            "type": "boolean",
            "required": false,
            "description": "Whether pressing confirm also asks the dialog to close. `true` (the\ndefault) calls `onConfirm` and then `onOpenChange(false)`. `false` calls\n`onConfirm` only, so the host keeps the dialog open while the action\nruns (`confirmLoading`) and closes it when the action settles.",
            "defaultValue": "true"
          },
          {
            "name": "initialFocus",
            "type": "RefObject<HTMLElement | null>",
            "required": false,
            "description": "The element that takes focus when the dialog opens: a ref to a field\ninside it, such as a type-to-confirm input. Without one, focus lands on\nCancel, the safe action."
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\"",
            "required": false,
            "description": "Colour of the dialog's icon, title and confirm action: `destructive`\nfor dangerous or irreversible actions.",
            "values": [
              "default",
              "destructive"
            ]
          },
          {
            "name": "variant",
            "type": "\"default\" | \"destructive\"",
            "required": false,
            "description": "Legacy name for `tone`, from before colour moved onto its own prop.",
            "values": [
              "default",
              "destructive"
            ],
            "deprecated": "Use `tone` instead."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the overlay container (the ref and native attributes go on the panel)",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AnchorNav",
    "label": "Anchor nav",
    "slug": "anchor-nav",
    "category": "navigation",
    "description": "An on-page list of anchor links that tracks the reader's position, listed by hand or read from the page's headings.",
    "client": true,
    "importPath": "rift-ds/components/AnchorNav/AnchorNav",
    "barrel": "main",
    "exports": [
      {
        "component": "AnchorNav",
        "props": [
          {
            "name": "items",
            "type": "AnchorNavItem[]",
            "required": false,
            "description": "The on-page sections to list, in document order. Leave it out and pass `fromHeadings` to read them from the page.",
            "typeRefs": [
              "AnchorNavItem"
            ]
          },
          {
            "name": "fromHeadings",
            "type": "AnchorNavHeadingSource",
            "required": false,
            "description": "Read the sections from the page's headings instead of listing them:\n`{}` lists every `h2` in `main`, and `root`, `selector` and `minItems`\nnarrow it. Ignored when `items` is passed. Renders nothing until enough\nsections are found.",
            "typeRefs": [
              "AnchorNavHeadingSource"
            ]
          },
          {
            "name": "variant",
            "type": "\"list\" | \"floating\"",
            "required": false,
            "description": "Visual form: `list` renders the inline \"On this page\" rail; `floating` collapses to a stack of short lines that expands into a panel on hover, keyboard focus, or tap, so it can ride a page edge without taking column width",
            "values": [
              "floating",
              "list"
            ],
            "defaultValue": "'list'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Header text above the list; pass an empty string to render no header.\nNote: this shadows the native `title` tooltip attribute, which AnchorNav does not expose.",
            "defaultValue": "'On this page'"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon beside the header — Material Symbol name (string) or custom element (ReactNode); pass an empty string for none",
            "defaultValue": "'toc'"
          },
          {
            "name": "activeId",
            "type": "string",
            "required": false,
            "description": "Controlled active item id — set it to drive the highlight yourself and skip scroll tracking"
          },
          {
            "name": "onActiveChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires when the tracked (or clicked) active item changes"
          },
          {
            "name": "offset",
            "type": "number",
            "required": false,
            "description": "Distance in px from the viewport top at which a section counts as current, e.g. a sticky header's height. A heading with a larger `scroll-margin-top` counts from there, so a jump to it always marks it.",
            "defaultValue": "96"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AnimatedNumber",
    "label": "Animated number",
    "slug": "animated-number",
    "category": "data-display",
    "description": "A number that counts to its value: count-up on mount, eased tweens on change, tabular digits that never jitter.",
    "client": true,
    "importPath": "rift-ds/components/AnimatedNumber/AnimatedNumber",
    "barrel": "main",
    "exports": [
      {
        "component": "AnimatedNumber",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": true,
            "description": "The number to display. Changing it tweens the display from the previous value."
          },
          {
            "name": "decimals",
            "type": "number",
            "required": false,
            "description": "Decimal places shown throughout the tween and at rest. Ignored when `format` is set.",
            "defaultValue": "0"
          },
          {
            "name": "format",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Formats the displayed number — currency, units, compact notation. Called\non every animation frame, so keep it pure and cheap."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the number is written in when no `format` is given,\nsuch as `de-DE` (`1.234,5`). Defaults to the nearest LocaleProvider's,\nelse `en-US`."
          },
          {
            "name": "duration",
            "type": "number",
            "required": false,
            "description": "Tween length in ms. Defaults to the shared `MOTION_COUNT_UP_MS` constant;\nan animation pace, so the tween is skipped entirely under reduced motion.",
            "defaultValue": "800"
          },
          {
            "name": "animateOnMount",
            "type": "boolean",
            "required": false,
            "description": "Counts up from zero on first render. Turn off to arrive settled and animate only on later changes.",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AppLayout",
    "label": "App layout",
    "slug": "app-layout",
    "category": "layout",
    "description": "Full-page template pairing the collapsible App sidebar with a content area, in flush, floating or inset mode, at either width and either density.",
    "client": true,
    "importPath": "rift-ds/components/AppLayout/AppLayout",
    "barrel": "main",
    "exports": [
      {
        "component": "AppLayout",
        "props": [
          {
            "name": "sections",
            "type": "AppSidebarSection[]",
            "required": true,
            "description": "Sidebar navigation sections",
            "typeRefs": [
              "AppSidebarSection"
            ]
          },
          {
            "name": "profile",
            "type": "AppSidebarProfile",
            "required": false,
            "description": "Sidebar profile",
            "typeRefs": [
              "AppSidebarProfile"
            ]
          },
          {
            "name": "activeKey",
            "type": "string",
            "required": false,
            "description": "Active nav item key"
          },
          {
            "name": "activeSubKey",
            "type": "string",
            "required": false,
            "description": "Active sub-item key"
          },
          {
            "name": "activeTertiaryKey",
            "type": "string",
            "required": false,
            "description": "Active third-level item key, listed in the sidebar's side panel"
          },
          {
            "name": "subNav",
            "type": "\"accordion\" | \"panel\"",
            "required": false,
            "description": "Where sub-items show: straight into the sidebar's side panel, or its\naccordion (see AppSidebar).",
            "values": [
              "accordion",
              "panel"
            ],
            "defaultValue": "'panel'"
          },
          {
            "name": "defaultExpanded",
            "type": "boolean",
            "required": false,
            "description": "Whether sidebar starts expanded",
            "defaultValue": "true"
          },
          {
            "name": "logoText",
            "type": "string",
            "required": false,
            "description": "Logo text next to icon"
          },
          {
            "name": "logo",
            "type": "ReactNode",
            "required": false,
            "description": "Custom logo element"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "Page content — centred in the main area"
          },
          {
            "name": "toolbar",
            "type": "ReactNode",
            "required": false,
            "description": "The app's bar: a search trigger, a few icon buttons, the account's\navatar. In `floating` and `inset` it sits at the top of the content\ncolumn, held there while the page scrolls, at the width the content\nruns (`width`). In `flush` it is an app bar: a fixed band above the\npage from the rail to a docked chat, as tall as the rail's brand row\nwith its padding, with one hairline under the brand row, the side\npanel's title and the bar. On a phone, below the mobile breakpoint,\nevery mode draws it as the bar pinned at the top of the page beside the\nrail's drawer button; flush does it in CSS, so the server and the\nbrowser draw the same bar at every width. Lay its items out yourself,\nfor example with an AppToolbar or a flex row; the slot only seats and\npins them."
          },
          {
            "name": "layout",
            "type": "AppSidebarLayout",
            "required": false,
            "description": "How the rail and the content meet the page, one of the three app shell\nmodes. `flush` runs the rail edge to edge on the shell\ncolour behind a hairline, the content centred beside it on the crisp\napp surface, nothing raised. `floating` floats the rail as a card on the\nshell colour, the content centred on the crisp app surface. `inset` runs the rail flush on the shell\ncolour and sets the content in a raised surface (hairline and floating\nshadow) inset from the other edges, which scrolls inside itself, and is\nthe default. How wide the content runs is `width`, apart from the mode.",
            "values": [
              "floating",
              "flush",
              "inset"
            ],
            "defaultValue": "'inset'",
            "typeRefs": [
              "AppSidebarLayout"
            ]
          },
          {
            "name": "width",
            "type": "\"contained\" | \"full\"",
            "required": false,
            "description": "How wide the content runs, in any `layout`: `contained` centres it at\nthe contained width (1120px here, or `--ds-shell-contained-width` set\non the layout); `full` runs it the whole width the mode leaves it. An\napp's working column, so it takes none of SiteLayout's site-scale\n`containedWidth` steps. `inset` no longer forces full width, as it did\nup to 1.32: pass `width=\"full\"` for that edge-to-edge inset.",
            "values": [
              "contained",
              "full"
            ],
            "defaultValue": "'contained'"
          },
          {
            "name": "size",
            "type": "AppShellSize",
            "required": false,
            "description": "The density of the app's chrome, on the row-control scale: `default`\ndraws the rail's rows and the bar's controls at 40px, `compact` at\n32px. One setting for both, so they are always in step: the rail takes\nit, and so does an AppToolbar anywhere inside the layout (the\n`toolbar` slot included) that is given no `size` of its own.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'",
            "typeRefs": [
              "AppShellSize"
            ]
          },
          {
            "name": "theme",
            "type": "\"inherit\" | \"dark\"",
            "required": false,
            "description": "Colour scheme: 'dark' pins the layout to the dark theme (the historical\nbehaviour and the default); 'inherit' drops the pin so the layout\nfollows the surrounding data-theme like any other component.",
            "values": [
              "dark",
              "inherit"
            ],
            "defaultValue": "'dark'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; passed on to the AppSidebar rail. Wins over a\nLinkProvider's; a plain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "sidebarProps",
            "type": "AppLayoutSidebarProps",
            "required": false,
            "description": "The rest of the AppSidebar rail's options, passed through as they are,\nso an app on AppLayout has the same rail as the templates and a chat:\nfolding sections (`collapsibleSections`), a footer action, the top and\nfooter slots, the profile's more button, the drawer's entries and\nlabels. The props AppLayout sets itself (the sections, the profile, the\nactive keys, `subNav`, the logo, `layout`, the expanded state, the link\ncomponent and the rail's seat) are its own.",
            "typeRefs": [
              "AppLayoutSidebarProps"
            ]
          },
          {
            "name": "mainId",
            "type": "string",
            "required": false,
            "description": "The id of the main region, the skip link's target.",
            "defaultValue": "'main'"
          },
          {
            "name": "skipLinkLabel",
            "type": "string",
            "required": false,
            "description": "The skip link's text, the page's first stop, which jumps past the sidebar and toolbar to the content. Pass an empty string for none.",
            "defaultValue": "'Skip to content'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on outer wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AppSidebar",
    "label": "App sidebar",
    "slug": "app-sidebar",
    "category": "layout",
    "description": "Collapsible navigation rail with optional top tabs that swap the whole nav; sub-items open in a side panel beside it or an accordion beneath their row.",
    "client": true,
    "importPath": "rift-ds/components/AppSidebar/AppSidebar",
    "barrel": "main",
    "exports": [
      {
        "component": "AppSidebar",
        "props": [
          {
            "name": "sections",
            "type": "AppSidebarSection[]",
            "required": false,
            "description": "Navigation sections. With `tabs`, these follow every tab's own sections, for what belongs to the whole product (settings, help)",
            "defaultValue": "[]",
            "typeRefs": [
              "AppSidebarSection"
            ]
          },
          {
            "name": "tabs",
            "type": "AppSidebarTab[]",
            "required": false,
            "description": "Top tabs, two or three, each a part of the product with a nav of its\nown (banking, payroll, books). The strip sits above `topSlot`, and\npicking a tab swaps the whole nav, the new one sliding in from the side\nof the tab picked. On the collapsed rail the strip becomes one circle\nthat steps through the tabs. A tab that changes the nav usually changes\nthe page too: slide the page with `onTabChange`'s direction",
            "typeRefs": [
              "AppSidebarTab"
            ]
          },
          {
            "name": "tab",
            "type": "string",
            "required": false,
            "description": "Key of the selected tab, for a controlled strip"
          },
          {
            "name": "defaultTab",
            "type": "string",
            "required": false,
            "description": "Key of the tab selected at first (uncontrolled). Defaults to the first tab"
          },
          {
            "name": "onTabChange",
            "type": "((tab: string, detail: { direction: AppSidebarTabDirection; }) => void)",
            "required": false,
            "description": "Fires with the picked tab's key and which way the switch moved, so the host can move its page the same way",
            "typeRefs": [
              "AppSidebarTabDirection"
            ]
          },
          {
            "name": "showTabIcon",
            "type": "boolean",
            "required": false,
            "description": "Whether the selected tab wears its icon beside its label. The others show their label alone",
            "defaultValue": "true"
          },
          {
            "name": "tabsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the tab strip",
            "defaultValue": "'Areas'"
          },
          {
            "name": "tabsCycleLabel",
            "type": "((current: string, next: string) => string)",
            "required": false,
            "description": "The collapsed rail's tab circle's accessible name, from the selected tab's label and the next one's, for a site in another language. Default: \"Areas: Banking. Switch to Payroll\", from `tabsLabel`"
          },
          {
            "name": "collapsibleSections",
            "type": "boolean",
            "required": false,
            "description": "Let the reader fold each titled section under its heading: the heading\nbecomes a toggle with a chevron, and the section's rows glide shut\nbeneath it. Every section starts open. A section is known by its\n`id`, or its `category` when it has none, the key the fold state lists. The collapsed rail and the\nphone drawer show every row whatever is folded, since neither shows\nthe headings.",
            "defaultValue": "false"
          },
          {
            "name": "collapsedSections",
            "type": "string[]",
            "required": false,
            "description": "Controlled list of folded sections, by each section's `id` (its `category` when it has none). Needs `collapsibleSections`."
          },
          {
            "name": "defaultCollapsedSections",
            "type": "string[]",
            "required": false,
            "description": "Sections folded at first (uncontrolled), by `id` (else `category`). Needs `collapsibleSections`."
          },
          {
            "name": "onCollapsedSectionsChange",
            "type": "((collapsedSections: string[]) => void)",
            "required": false,
            "description": "Fires with the full new list of folded sections whenever a heading is pressed, in both controlled and uncontrolled modes."
          },
          {
            "name": "profile",
            "type": "AppSidebarProfile",
            "required": false,
            "description": "Profile data for the bottom section",
            "typeRefs": [
              "AppSidebarProfile"
            ]
          },
          {
            "name": "activeKey",
            "type": "string",
            "required": false,
            "description": "Key of the currently active item. When one of its children is the current page (`activeSubKey` or `activeTertiaryKey`), that child carries `aria-current` instead, and this row drops its fill while the child shows below it."
          },
          {
            "name": "activeSubKey",
            "type": "string",
            "required": false,
            "description": "Key of the currently active sub-item"
          },
          {
            "name": "activeTertiaryKey",
            "type": "string",
            "required": false,
            "description": "Key of the currently active third-level item, listed in the side panel"
          },
          {
            "name": "subNav",
            "type": "\"accordion\" | \"panel\"",
            "required": false,
            "description": "Where an item's sub-items show. `panel` (the default) opens a top-level\nitem's sub-items straight into the side panel, with their children as\nthe panel's accordion, and the collapsed rail shows each label under its\nicon. `accordion` opens them under the row instead, and a sub-item's own\nchildren open in a side panel as level 3. On small screens both modes\ndrill in inside the drawer instead.",
            "values": [
              "accordion",
              "panel"
            ],
            "defaultValue": "'panel'"
          },
          {
            "name": "defaultPanelOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the side panel starts open when there is one to show",
            "defaultValue": "true"
          },
          {
            "name": "panelOpen",
            "type": "boolean",
            "required": false,
            "description": "Controlled open state of the side panel"
          },
          {
            "name": "onPanelOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called when the side panel opens or collapses"
          },
          {
            "name": "defaultExpanded",
            "type": "boolean",
            "required": false,
            "description": "Whether sidebar starts expanded",
            "defaultValue": "false"
          },
          {
            "name": "expanded",
            "type": "boolean",
            "required": false,
            "description": "Controlled expanded state"
          },
          {
            "name": "onExpandedChange",
            "type": "((expanded: boolean) => void)",
            "required": false,
            "description": "Callback when expand/collapse changes"
          },
          {
            "name": "collapsible",
            "type": "boolean",
            "required": false,
            "description": "Whether the reader can collapse the rail. `false` keeps it expanded: no\ntoggle, and a click on the rail opens nothing.",
            "defaultValue": "true"
          },
          {
            "name": "responsive",
            "type": "AppSidebarResponsive",
            "required": false,
            "description": "How the rail decides between its rail and its drawer form. `viewport`\n(the default) follows the window: the rail folds on entering the tablet\nband and turns into the drawer at the mobile breakpoint. `container`\ndoes the same by the width of the rail's parent, for a rail inside a\nframed host. `rail` and `drawer` leave the decision to the host, which\nmeasures its own room (a chat does, at its own widths). Every value but\n`viewport` needs `fixed={false}`: the drawer then covers the parent, not\nthe page, and holds no page scroll lock.",
            "values": [
              "container",
              "drawer",
              "rail",
              "viewport"
            ],
            "defaultValue": "'viewport'",
            "typeRefs": [
              "AppSidebarResponsive"
            ]
          },
          {
            "name": "drawerOpen",
            "type": "boolean",
            "required": false,
            "description": "Controlled open state of the drawer form"
          },
          {
            "name": "defaultDrawerOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the drawer form starts open (uncontrolled)",
            "defaultValue": "false"
          },
          {
            "name": "onDrawerOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called when the drawer opens or closes, including every close of its own: the scrim, the close button, Escape, a destination row, and growing back into the rail form"
          },
          {
            "name": "foldForPanel",
            "type": "boolean",
            "required": false,
            "description": "Fold the rail to its icon form when the side panel opens and its parent\nhas too little room for the expanded rail, the panel and a readable\ncolumn beside them: under 1000px (the 280px rail, the 240px panel and a\n480px column), or 920px at the compact size (the 240px rail and the\n200px panel). For a rail in a narrow host, such as a chat.",
            "defaultValue": "false"
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend an item's `keys` hint is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "onProfileMore",
            "type": "(() => void)",
            "required": false,
            "description": "Callback when profile more button clicked"
          },
          {
            "name": "layout",
            "type": "AppSidebarLayout",
            "required": false,
            "description": "How the rail meets the page, one of the three app shell modes. `flush`\nruns it edge to edge on the shell colour behind a hairline divider,\nnothing raised. `floating` floats it off the viewport edges as a card on\nthe shell colour beside the crisp app surface: inset with rounded\ncorners, a hairline and the floating shadow (the inset defaults to 20px and is\noverridable via the --ds-sidebar-float-inset custom property). `inset`\nruns it flush on the app shell colour, beside a raised content surface\ninset from the edges, as AppLayout's `inset` layout draws it. Inside a\nhost that marks itself a shell (AppLayout, a chat or template page), the\nrail reads that host's mode from the shell recipe. Defaults to\n`inset` (or `floating` while the deprecated `floating` is set).",
            "values": [
              "floating",
              "flush",
              "inset"
            ],
            "defaultValue": "'inset'",
            "typeRefs": [
              "AppSidebarLayout"
            ]
          },
          {
            "name": "size",
            "type": "AppShellSize",
            "required": false,
            "description": "The density of the rail's rows, on the row-control scale AppToolbar\nuses: `default` rows are 40px with 24px icons, `compact` rows 32px with\n20px icons and a smaller avatar, on a narrower rail: 56px collapsed,\nicons only in panel mode too (no captions), and 240px expanded. Inside an AppLayout the rail takes the layout's `size` when it\nis given none, so it and the bar stay at one density.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'",
            "typeRefs": [
              "AppShellSize"
            ]
          },
          {
            "name": "floating",
            "type": "boolean",
            "required": false,
            "description": "Floats the rail as a card, the same as `layout=\"floating\"`.",
            "defaultValue": "false",
            "deprecated": "Use `layout=\"floating\"`."
          },
          {
            "name": "fixed",
            "type": "boolean",
            "required": false,
            "description": "Pin the rail to the viewport. `true` (the default) fixes it to the\nviewport's start edge at the viewport's height, with the side panel and\nthe phone drawer fixed beside it, as a full-page app wants. `false`\nlays it out in its parent instead, for a framed preview or a layout that\nis not the whole page: the parent is a flex row with a definite height,\nthe rail is its first item at the parent's height (sticky, so it holds\nwhile the parent scrolls), and the content beside it gives way as the\nrail expands and the side panel opens. On a phone the trigger, the scrim\nand the drawer stay inside the parent too.",
            "defaultValue": "true"
          },
          {
            "name": "topSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered under the logo row, above the nav; fades out while collapsed"
          },
          {
            "name": "persistentTopSlot",
            "type": "boolean",
            "required": false,
            "description": "Keeps `topSlot` shown while collapsed instead of fading it, clipped by the sweeping rail as the nav rows are, for content that draws its own collapsed form: a switcher that holds its mark on the rail's axis and fades the rest. The slot carries `data-expanded`, so its content can key off the rail's state",
            "defaultValue": "false"
          },
          {
            "name": "footerSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered above the profile block; fades out while collapsed"
          },
          {
            "name": "drawerTopEntries",
            "type": "DrillMenuEntry[]",
            "required": false,
            "description": "Rows above the sections in the phone drawer, in DrillMenu's shape, such\nas a switcher that drills into its choices. When set, the drawer shows\nthese in `topSlot`'s place, since a dropdown has no room to open on a\nfull-screen menu.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "drawerBottomEntries",
            "type": "DrillMenuEntry[]",
            "required": false,
            "description": "Rows after the sections in the phone drawer, in DrillMenu's shape, such\nas appearance settings that drill into their choices. When set, the\ndrawer shows these in `footerSlot`'s place.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "footerAction",
            "type": "ReactNode",
            "required": false,
            "description": "One primary action at the rail's foot, below the profile and full width,\nas the site header's drawer pins its call to action: in the expanded\nrail and the phone drawer alike, where it stays in view while the\nlevels above it scroll. The collapsed rail has no room for it, so it\nfades out with the labels and is inert."
          },
          {
            "name": "collapsedFooterSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered above the profile block while the rail is collapsed, in `footerSlot`'s place: the same controls at their smallest, such as a SegmentedControl's or ThemeToggle's `cycle` circle, stacked and centred on the rail's axis. The two forms share one cell and crossfade with the rail, and whichever is hidden is inert"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "logo",
            "type": "ReactNode",
            "required": false,
            "description": "Logo element — defaults to the built-in brand mark"
          },
          {
            "name": "logoText",
            "type": "string",
            "required": false,
            "description": "Text shown next to logo when expanded",
            "defaultValue": "'Rift'"
          },
          {
            "name": "showMobileTrigger",
            "type": "boolean",
            "required": false,
            "description": "Below the mobile breakpoint the rail hides and this fixed hamburger\nbutton opens it as an overlay drawer instead. Set false when the\nhost renders its own trigger in the page chrome.",
            "defaultValue": "true"
          },
          {
            "name": "openLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the mobile hamburger trigger that opens the drawer",
            "defaultValue": "'Open navigation'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the toggle when it closes the mobile drawer",
            "defaultValue": "'Close navigation'"
          },
          {
            "name": "expandLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the toggle (and the collapsed logo) when it expands the rail",
            "defaultValue": "'Expand sidebar'"
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the toggle when it collapses the rail",
            "defaultValue": "'Collapse sidebar'"
          },
          {
            "name": "profileMoreLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the profile block's more button",
            "defaultValue": "'Profile options'"
          },
          {
            "name": "menuLabel",
            "type": "string",
            "required": false,
            "description": "The phone drawer's menu: the accessible name of its navigation, and what\nthe back row says on every second level",
            "defaultValue": "'Menu'"
          },
          {
            "name": "drawerBackLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "The phone drawer's back row's accessible name, given the title of the level it\nreturns to, for a site in another language. The drill menu's own default.",
            "defaultValue": "(title) => `Back to ${title}`"
          },
          {
            "name": "drawerOverviewLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "The text of the overview row a drilled level opens with when its row has\na page of its own, given that row's label, for a site in another\nlanguage. The drill menu's own default.",
            "defaultValue": "(label) => `${label} overview`"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Draws the rail as placeholders while the app's navigation loads: each\nrow a dot where its icon sits and a bar where its label sits, each\nheading and the profile likewise, at the rail's own size and state, so\nnothing moves when the rows arrive. The rows follow `sections` when\nit is given, else a generic set. The logo, the toggle and the slots\nstay as they are, and the side panel waits for the rows.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`. Default \"Loading\".",
            "defaultValue": "'Loading'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AppToolbar",
    "label": "App toolbar",
    "slug": "app-toolbar",
    "category": "layout",
    "description": "The bar along the top of an app’s page: the search, borderless icon controls, the AI button and a primary action, folding in steps as it narrows.",
    "client": true,
    "importPath": "rift-ds/components/AppToolbar/AppToolbar",
    "barrel": "main",
    "exports": [
      {
        "component": "AppToolbar",
        "props": [
          {
            "name": "onSearch",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Opens the app's search, usually a CommandPalette. When given, the bar\nstarts with a search field, never narrower than a usable field, folded\nto its icon when the bar is narrow. The field is a CommandPaletteTrigger\nthe bar draws itself: pass this handler rather than seating a trigger\nof your own beside the bar, which the bar cannot fold."
          },
          {
            "name": "searchLabel",
            "type": "string",
            "required": false,
            "description": "The search field's prompt and accessible name. Default \"Search or ask anything\".",
            "defaultValue": "'Search or ask anything'"
          },
          {
            "name": "searchKeys",
            "type": "string",
            "required": false,
            "description": "The shortcut the search field shows, in the shortcut grammar. The\npalette owns the key itself; this only draws it.",
            "defaultValue": "'mod+k'",
            "typeRefs": [
              "Shortcut"
            ]
          },
          {
            "name": "searchGlass",
            "type": "boolean",
            "required": false,
            "description": "Frosts the search field, in both its forms, for a bar that rides over a\nbusy ground (a map or a shader under the top of the page), so its prompt\nreads over it. The other controls are ghost buttons and draw no fill.",
            "defaultValue": "false"
          },
          {
            "name": "actions",
            "type": "AppToolbarAction[]",
            "required": false,
            "description": "The icon controls at the end, borderless: notifications, a calendar,\nhelp, settings. On a narrow bar every one after the first moves into a\nMore menu, except those that open a panel or are links, and except\nwhen only one could move, which stays in the bar.",
            "defaultValue": "[]",
            "typeRefs": [
              "AppToolbarAction"
            ]
          },
          {
            "name": "onChat",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Opens the app's AI chat. When given, an AiButton follows the icon\ncontrols, folded to its icon when the bar is narrow."
          },
          {
            "name": "chatLabel",
            "type": "string",
            "required": false,
            "description": "The AI chat button's label. Default \"Ask AI\".",
            "defaultValue": "'Ask AI'"
          },
          {
            "name": "chatState",
            "type": "AgentStatusState",
            "required": false,
            "description": "What the agent behind the AI button is doing, in AgentStatus's\nvocabulary, so the button can show it working.",
            "values": [
              "done",
              "error",
              "idle",
              "thinking",
              "waiting",
              "working"
            ],
            "defaultValue": "'idle'",
            "typeRefs": [
              "AgentStatusState"
            ]
          },
          {
            "name": "chatExpanded",
            "type": "boolean",
            "required": false,
            "description": "Whether the chat the AI button opens is open now, announced as the button's expanded state."
          },
          {
            "name": "primaryAction",
            "type": "AppToolbarPrimaryAction",
            "required": false,
            "description": "The page's primary action, last in the row: a primary Button with a\nleading icon, the AI button's size, folded to its icon when the bar is\nnarrow.",
            "typeRefs": [
              "AppToolbarPrimaryAction"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The size of every control in the bar, on the row-control scale:\n`default` is 40px, `compact` 32px. The search, the icon controls, the\nAI button and the primary action always share one height. Inside an\nAppLayout the bar takes the layout's `size` when it is given none, so\nthe bar and the rail stay at one density.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the actions' links render with, such as Next.js's `Link`,\nso they navigate through the app's router. Wins over a LinkProvider's;\na plain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "toolbarLabel",
            "type": "string",
            "required": false,
            "description": "The bar's accessible name. Default \"App toolbar\".",
            "defaultValue": "'App toolbar'"
          },
          {
            "name": "moreLabel",
            "type": "string",
            "required": false,
            "description": "The More menu button's name, shown when the bar is narrow. Default \"More\".",
            "defaultValue": "'More'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the bar",
            "defaultValue": "''"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Draws the bar as placeholders while the app loads: each control the bar\nwas given becomes a shape of its size, folding with the bar's width as\nthe control would, so nothing moves when the controls arrive.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`. Default \"Loading\".",
            "defaultValue": "'Loading'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AreaChart",
    "label": "Area chart",
    "slug": "area-chart",
    "category": "charts",
    "description": "Filled area chart for showing volume over time, with stacked and single-series variants.",
    "client": true,
    "importPath": "rift-ds/components/Chart/AreaChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "AreaChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects"
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'label'"
          },
          {
            "name": "series",
            "type": "AreaSeriesConfig[]",
            "required": true,
            "description": "One or more area series to render",
            "typeRefs": [
              "AreaSeriesConfig"
            ]
          },
          {
            "name": "stacked",
            "type": "boolean",
            "required": false,
            "description": "Whether areas stack on top of each other",
            "defaultValue": "false"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale."
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show the legend under a multi-series chart",
            "defaultValue": "true"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "onActiveChange",
            "type": "ChartActiveHandler",
            "required": false,
            "description": "Called when the active point changes: with the row of `data` under the\npointer or the keyboard cursor and its index, and with `null, null` once\nneither is on the plot. For a headline figure that follows the cursor.",
            "typeRefs": [
              "ChartActiveHandler"
            ]
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ArtifactCard",
    "label": "Artifact card",
    "slug": "artifact-card",
    "category": "ai",
    "description": "The tile a chat leaves in the thread for something it made, a toggle that opens the artifact in its panel.",
    "client": false,
    "importPath": "rift-ds/components/ArtifactCard/ArtifactCard",
    "barrel": "main",
    "exports": [
      {
        "component": "ArtifactCard",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": true,
            "description": "The artifact's name. Collides with the native `title` tooltip attribute on purpose: the card shows its name, it does not hide it in a tooltip."
          },
          {
            "name": "meta",
            "type": "ReactNode",
            "required": false,
            "description": "A quiet line under the name: what kind of thing this is, or which version."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "The leading mark — Material Symbol name (string) or custom element (ReactNode).",
            "defaultValue": "'draft'"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether this card's artifact is on stage in its panel. The card holds the on-stage fill, announces itself pressed, and its trailing cue turns from open to close.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ArtifactPanel",
    "label": "Artifact panel",
    "slug": "artifact-panel",
    "category": "ai",
    "description": "A preview with its source a switch away: the panel a chat opens beside the conversation, or an inline live example on a page.",
    "client": true,
    "importPath": "rift-ds/components/ArtifactPanel/ArtifactPanel",
    "barrel": "main",
    "exports": [
      {
        "component": "ArtifactPanel",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": false,
            "description": "The artifact's name, shown in the header and used as the panel's accessible name. Collides with the native `title` tooltip attribute on purpose: a panel has a heading, not a tooltip. Required for the `panel` layout; an `inline` example may leave it out, and is then named by `viewLabel`."
          },
          {
            "name": "layout",
            "type": "\"inline\" | \"panel\"",
            "required": false,
            "description": "Where it sits. `panel` (the default) fills the box a host gives it,\nbeside a conversation, and the host paints the card. `inline` is a\nself-contained frame in the flow of a page, sized by its content: its\nown card, a centred preview stage, and the source a switch away, the\nlive example of a component's documentation.",
            "values": [
              "inline",
              "panel"
            ],
            "defaultValue": "'panel'"
          },
          {
            "name": "lines",
            "type": "CodeLine[]",
            "required": false,
            "description": "The source highlighted, as `highlight()` from `rift-ds/code/highlight` returns it, passed to the code view's CodeBlock. Offers the Code view on its own; `code`, when also given, is the text the copy button copies.",
            "typeRefs": [
              "CodeLine"
            ]
          },
          {
            "name": "meta",
            "type": "ReactNode",
            "required": false,
            "description": "A quiet line beside the name: what kind of thing this is, or which version."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading mark in the header — Material Symbol name (string) or custom element (ReactNode)."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The preview, as live React content. Wins over `html` and `src`."
          },
          {
            "name": "html",
            "type": "string",
            "required": false,
            "description": "The preview, as a complete HTML document drawn in a sandboxed frame. Wins over `src`. A document that honours `prefers-color-scheme` follows the `color-scheme` of the page around the panel, so set that with your theme and the preview turns light or dark with it."
          },
          {
            "name": "src",
            "type": "string",
            "required": false,
            "description": "The preview, as a URL drawn in a sandboxed frame: a deployed page, a site."
          },
          {
            "name": "sandbox",
            "type": "string",
            "required": false,
            "description": "The frame's `sandbox` tokens for `html` and `src`. The default lets a document run its own scripts and forms in an origin of its own, with no reach into the host page; widen it only for a source you trust.",
            "defaultValue": "'allow-scripts allow-forms'"
          },
          {
            "name": "frameTitle",
            "type": "string",
            "required": false,
            "description": "Accessible name for the preview frame. Defaults to the title when that is a string."
          },
          {
            "name": "code",
            "type": "string",
            "required": false,
            "description": "The artifact's source. Given, the header offers a Code view beside the preview (or shows the code alone when there is no preview)."
          },
          {
            "name": "language",
            "type": "string",
            "required": false,
            "description": "The source's language, shown on the code view."
          },
          {
            "name": "view",
            "type": "ArtifactPanelView",
            "required": false,
            "description": "The view on stage, when the host owns the state.",
            "values": [
              "code",
              "preview"
            ],
            "typeRefs": [
              "ArtifactPanelView"
            ]
          },
          {
            "name": "defaultView",
            "type": "ArtifactPanelView",
            "required": false,
            "description": "The view the panel opens on when it keeps its own state.",
            "values": [
              "code",
              "preview"
            ],
            "typeRefs": [
              "ArtifactPanelView"
            ]
          },
          {
            "name": "onViewChange",
            "type": "((view: ArtifactPanelView) => void)",
            "required": false,
            "description": "Fires with the chosen view.",
            "typeRefs": [
              "ArtifactPanelView"
            ]
          },
          {
            "name": "expanded",
            "type": "boolean",
            "required": false,
            "description": "Whether the host is showing the panel at its expanded size. The panel never sizes itself: this only picks the toggle's icon and name.",
            "defaultValue": "false"
          },
          {
            "name": "onExpandedChange",
            "type": "((expanded: boolean) => void)",
            "required": false,
            "description": "Fires with the next state when the expand toggle is pressed. The toggle renders only when this is given."
          },
          {
            "name": "onClose",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the close button is pressed. The button renders only when this is given."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Extra header controls, seated ahead of the expand and close buttons: a download, a share, a version menu."
          },
          {
            "name": "previewLabel",
            "type": "string",
            "required": false,
            "description": "Label for the preview segment of the view switch.",
            "defaultValue": "'Preview'"
          },
          {
            "name": "codeLabel",
            "type": "string",
            "required": false,
            "description": "Label for the code segment of the view switch.",
            "defaultValue": "'Code'"
          },
          {
            "name": "viewLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the view switch, and for the panel itself when `title` is left out (an untitled `inline` example).",
            "defaultValue": "'Artifact view'"
          },
          {
            "name": "expandLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the expand toggle while the panel is at its resting size.",
            "defaultValue": "'Expand the artifact'"
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the expand toggle while the panel is expanded.",
            "defaultValue": "'Collapse the artifact'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the close button.",
            "defaultValue": "'Close the artifact'"
          },
          {
            "name": "codeBlockLabels",
            "type": "Pick<CodeBlockProps, \"codeLabel\" | \"copyLabel\" | \"copyText\" | \"copiedLabel\">",
            "required": false,
            "description": "The words the code view's CodeBlock writes, merged over its English defaults: the copy button's name and text (\"Copy code\", \"Copy\", \"Copied\") and the code region's name (\"Code: <language>\").",
            "typeRefs": [
              "CodeBlockProps"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AttachmentDropZone",
    "label": "Attachment drop zone",
    "slug": "attachment-drop-zone",
    "category": "ai",
    "description": "A wrapper that makes a whole surface a file drop target, with an outlined overlay while files hover over it.",
    "client": true,
    "importPath": "rift-ds/components/Attachment/AttachmentDropZone",
    "barrel": "main",
    "exports": [
      {
        "component": "AttachmentDropZone",
        "props": [
          {
            "name": "onFilesSelected",
            "type": "((files: File[]) => void)",
            "required": false,
            "description": "Fires with the files dropped anywhere on the zone."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Stops the zone reacting to drags; its children behave as if it were not there.",
            "defaultValue": "false"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon above the overlay's headline: a Material Symbol name, or any\ncustom element. Pass `null` for none.",
            "defaultValue": "'upload_file'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Headline of the overlay shown while files are dragged over the zone.",
            "defaultValue": "'Drop files to attach'"
          },
          {
            "name": "hint",
            "type": "string",
            "required": false,
            "description": "Second line of the overlay: what may be dropped, e.g. accepted types and limits."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The surface that accepts drops: a chat panel, a thread and its composer."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AttachmentGroup",
    "label": "Attachment group",
    "slug": "attachment-group",
    "category": "ai",
    "description": "The files on a sent message: one picture at its own shape, or a grid of tiles that collapses behind a count.",
    "client": true,
    "importPath": "rift-ds/components/Attachment/AttachmentGroup",
    "barrel": "main",
    "exports": [
      {
        "component": "AttachmentGroup",
        "props": [
          {
            "name": "items",
            "type": "AttachmentItem[]",
            "required": true,
            "description": "The files on the message, in order.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Which edge the layout hugs: `end` for the sender's own turns.",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Most cells shown before the rest collapse. Over the limit, the last\ncell becomes a \"+N\" button standing for the hidden files.",
            "defaultValue": "4"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the overflow is expanded, for controlled use. Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the overflow starts expanded, for uncontrolled use.",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires when the overflow expands or collapses."
          },
          {
            "name": "viewer",
            "type": "boolean",
            "required": false,
            "description": "Open a pressed file in the built-in AttachmentViewer, which steps\nthrough the rest of the group. Turn it off to handle presses yourself\nthrough `onItemClick`.",
            "defaultValue": "true"
          },
          {
            "name": "onItemClick",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Fires when a file is pressed, whether or not the viewer opens.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "renderPreview",
            "type": "((item: AttachmentItem) => ReactNode)",
            "required": false,
            "description": "Passed to the viewer: draws a file it cannot, such as the pages of a PDF.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "onDownload",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Passed to the viewer: fires when Download is pressed, and renders the buttons.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "onRetry",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Passed to the viewer: fires when \"Try again\" is pressed on a file that failed to load.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Tile size, passed to every tile.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible label for the list.",
            "defaultValue": "'Attachments'"
          },
          {
            "name": "showMoreLabel",
            "type": "((hidden: number) => string)",
            "required": false,
            "description": "Builds the accessible label of the \"+N\" button from the hidden count.",
            "defaultValue": "(hidden) => `Show ${hidden} more`"
          },
          {
            "name": "showLessLabel",
            "type": "string",
            "required": false,
            "description": "Text of the collapse button under an expanded group.",
            "defaultValue": "'Show fewer'"
          },
          {
            "name": "attachmentTileLabels",
            "type": "Pick<AttachmentTileProps, \"uploadingLabel\" | \"errorLabel\" | \"unavailableLabel\" | \"progressLabel\">",
            "required": false,
            "description": "The status lines and progress name every tile writes, merged over the tile's English defaults (\"Uploading…\", \"Upload failed\", \"Unavailable\").",
            "typeRefs": [
              "AttachmentTileProps"
            ]
          },
          {
            "name": "attachmentViewerLabels",
            "type": "Pick<AttachmentViewerProps, \"closeLabel\" | \"downloadLabel\" | \"previousLabel\" | \"nextLabel\" | \"retryLabel\" | \"noPreviewLabel\" | \"failedLabel\" | \"failedDescription\" | \"formatPosition\">",
            "required": false,
            "description": "The words the built-in viewer writes, merged over its English defaults: its buttons (\"Download\", \"Close\", \"Previous file\", \"Next file\", \"Try again\"), its fallback headlines and the position text (\"2 of 5\").",
            "typeRefs": [
              "AttachmentViewerProps"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale file sizes are written in, such as `de-DE` (`1,5 MB`). Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AttachmentTile",
    "label": "Attachment tile",
    "slug": "attachment-tile",
    "category": "ai",
    "description": "One file as a square: a picture, a coloured mark for well-known formats, or a neutral badge, with upload states.",
    "client": false,
    "importPath": "rift-ds/components/Attachment/AttachmentTile",
    "barrel": "main",
    "exports": [
      {
        "component": "AttachmentTile",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "File name, extension included. Truncates in the middle so the extension stays visible."
          },
          {
            "name": "kind",
            "type": "FileKind",
            "required": false,
            "description": "What kind of file it is, which picks the type mark: a coloured lettered\nglyph for the well-known formats, a neutral extension badge for the\nrest. Derive it with `getFileKind`.",
            "values": [
              "archive",
              "audio",
              "code",
              "document",
              "generic",
              "image",
              "pasted",
              "pdf",
              "presentation",
              "spreadsheet",
              "text",
              "video"
            ],
            "defaultValue": "'generic'",
            "typeRefs": [
              "FileKind"
            ]
          },
          {
            "name": "typeLabel",
            "type": "string",
            "required": false,
            "description": "Short uppercase label on the type mark. Defaults from the kind and the extension."
          },
          {
            "name": "status",
            "type": "AttachmentStatus",
            "required": false,
            "description": "Where the file is in its life. Anything but `ready` shows the name with a status line.",
            "values": [
              "error",
              "ready",
              "unavailable",
              "uploading"
            ],
            "defaultValue": "'ready'",
            "typeRefs": [
              "AttachmentStatus"
            ]
          },
          {
            "name": "progress",
            "type": "number",
            "required": false,
            "description": "Upload progress, 0 to 100, reported to assistive technology while `uploading`."
          },
          {
            "name": "previewSrc",
            "type": "string",
            "required": false,
            "description": "Image that fills the tile while `ready`: an object URL for a picture, or\na first page the host rendered for a document. A non-image kind keeps\nits type mark over the corner."
          },
          {
            "name": "previewAlt",
            "type": "string",
            "required": false,
            "description": "Alt text for the preview. Defaults to the file name."
          },
          {
            "name": "previewMark",
            "type": "boolean",
            "required": false,
            "description": "Whether the type mark sits over the corner of a preview. Defaults to on\nfor a document's first page, which still has to say what format it is,\nand off for a picture, which is its own description. A sent message\nturns it on for pictures too."
          },
          {
            "name": "excerpt",
            "type": "string",
            "required": false,
            "description": "First lines of a pasted block, drawn as a faded excerpt filling the tile while `ready`."
          },
          {
            "name": "meta",
            "type": "string",
            "required": false,
            "description": "Secondary line under the name while `ready`, e.g. \"1.2 MB\". Callers keep their own formatting."
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "Why the file failed. Replaces `errorLabel` on the status line."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Tile size. Compact shrinks the square and drops the secondary line of a\nready file. Unrelated to any native `size` attribute: the root is a div.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onClick",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Click handler. Its presence makes the tile body a button."
          },
          {
            "name": "onRemove",
            "type": "(() => void)",
            "required": false,
            "description": "Remove handler. Its presence renders the corner remove button."
          },
          {
            "name": "uploadingLabel",
            "type": "string",
            "required": false,
            "description": "Status line while `uploading`.",
            "defaultValue": "'Uploading…'"
          },
          {
            "name": "errorLabel",
            "type": "string",
            "required": false,
            "description": "Status line while `error`, when no `error` message is given.",
            "defaultValue": "'Upload failed'"
          },
          {
            "name": "unavailableLabel",
            "type": "string",
            "required": false,
            "description": "Status line while `unavailable`.",
            "defaultValue": "'Unavailable'"
          },
          {
            "name": "removeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the remove button. Defaults to \"Remove\" and the file name."
          },
          {
            "name": "progressLabel",
            "type": "((name: string) => string)",
            "required": false,
            "description": "Accessible name of the upload progress spinner while `uploading`, given the file name. Defaults to \"Uploading\" followed by the name.",
            "defaultValue": "(fileName: string) => `Uploading ${fileName}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AttachmentViewer",
    "label": "Attachment viewer",
    "slug": "attachment-viewer",
    "category": "ai",
    "description": "A preview dialog for a message's files, with download, stepping, and plain states for files it cannot show.",
    "client": true,
    "importPath": "rift-ds/components/Attachment/AttachmentViewer",
    "barrel": "main",
    "exports": [
      {
        "component": "AttachmentViewer",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the viewer is open."
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Fires when the viewer asks to close: the close button, Escape, or the backdrop."
          },
          {
            "name": "items",
            "type": "AttachmentItem[]",
            "required": true,
            "description": "The files the viewer steps through, in order.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "activeId",
            "type": "string",
            "required": false,
            "description": "Id of the file on show, for controlled use. Pair with `onActiveChange`."
          },
          {
            "name": "defaultActiveId",
            "type": "string",
            "required": false,
            "description": "Id of the file shown first, for uncontrolled use. Defaults to the first item."
          },
          {
            "name": "onActiveChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the id of the file stepped to."
          },
          {
            "name": "renderPreview",
            "type": "((item: AttachmentItem) => ReactNode)",
            "required": false,
            "description": "Draws a file the viewer cannot: the pages of a PDF, a media player, a\nrendered spreadsheet. Return nothing to fall back to the built-in view.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "onDownload",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Fires with the file on show when Download is pressed. Its presence renders the buttons.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "onRetry",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Fires with a file that failed to load when \"Try again\" is pressed. Its presence renders the button.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether Escape, the backdrop and the close button dismiss the viewer.",
            "defaultValue": "true"
          },
          {
            "name": "downloadLabel",
            "type": "string",
            "required": false,
            "description": "Text of the Download buttons.",
            "defaultValue": "'Download'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the close button.",
            "defaultValue": "'Close'"
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the previous-file button.",
            "defaultValue": "'Previous file'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the next-file button.",
            "defaultValue": "'Next file'"
          },
          {
            "name": "retryLabel",
            "type": "string",
            "required": false,
            "description": "Text of the retry button.",
            "defaultValue": "'Try again'"
          },
          {
            "name": "noPreviewLabel",
            "type": "string",
            "required": false,
            "description": "Headline when a file has nothing the viewer can draw.",
            "defaultValue": "'No preview for this file type'"
          },
          {
            "name": "failedLabel",
            "type": "string",
            "required": false,
            "description": "Headline when a file failed to load or is no longer available.",
            "defaultValue": "'Couldn’t load this file'"
          },
          {
            "name": "failedDescription",
            "type": "string",
            "required": false,
            "description": "Sentence under `failedLabel`, when the file carries no error message of its own.",
            "defaultValue": "'The link may have expired.'"
          },
          {
            "name": "formatPosition",
            "type": "((position: number, total: number) => string)",
            "required": false,
            "description": "Builds the position text, e.g. \"2 of 5\", from a one-based index and the total.",
            "defaultValue": "(position, total) => `${position} of ${total}`"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale file sizes are written in, such as `de-DE` (`1,5 MB`). Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the portal container, not the panel.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Avatar",
    "label": "Avatar",
    "slug": "avatar",
    "category": "data-display",
    "description": "A person's or an organisation's image, with initials and icon fallback, a status indicator, and multiple sizes.",
    "client": true,
    "importPath": "rift-ds/components/Avatar/Avatar",
    "barrel": "main",
    "exports": [
      {
        "component": "Avatar",
        "props": [
          {
            "name": "src",
            "type": "string",
            "required": false,
            "description": "Image source URL"
          },
          {
            "name": "alt",
            "type": "string",
            "required": false,
            "description": "Alt text for the image, also the avatar's accessible name. A passed `aria-label` takes precedence. An organisation's avatar (`shape=\"square\"`) should pass it, or it is announced as a user's."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "User's name — used for initials fallback"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Avatar size",
            "values": [
              "lg",
              "md",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "shape",
            "type": "\"circle\" | \"square\"",
            "required": false,
            "description": "`circle` for a person; `square` for an organisation (a company, a bank, a vendor, an integration): rounded corners on the radius scale, a logo fitted whole rather than cropped, and a building glyph when there is no image or name.",
            "values": [
              "circle",
              "square"
            ],
            "defaultValue": "'circle'"
          },
          {
            "name": "round",
            "type": "boolean",
            "required": false,
            "description": "Draw a true circle whatever the theme's radius, for either shape. Without it a `circle` follows the theme's pill radius, which a theme may square off, and a `square` keeps its rounded corners. A container's `roundMarks` (Table, DataTable) does the same for every avatar inside it.",
            "defaultValue": "false"
          },
          {
            "name": "fill",
            "type": "\"neutral\" | AvatarFill",
            "required": false,
            "description": "Which of the six fills the initials sit on. Picked from the name when\nunset, so a person keeps one colour everywhere; `neutral` keeps the\nplain grey. An AvatarGroup\nsets it on its avatars so neighbours in the stack differ.",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6",
              "neutral"
            ],
            "typeRefs": [
              "AvatarFill"
            ]
          },
          {
            "name": "status",
            "type": "\"online\" | \"away\" | \"offline\" | \"busy\"",
            "required": false,
            "description": "Online status indicator",
            "values": [
              "away",
              "busy",
              "offline",
              "online"
            ]
          },
          {
            "name": "statusLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the status dot. Defaults to the `status` value itself (e.g. \"online\")."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "AvatarGroup",
    "label": "Avatar group",
    "slug": "avatar-group",
    "category": "data-display",
    "description": "Overlapping avatar stack with a +N counter for the overflow.",
    "client": false,
    "importPath": "rift-ds/components/AvatarGroup/AvatarGroup",
    "barrel": "main",
    "exports": [
      {
        "component": "AvatarGroup",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The avatars to stack, in display order — normally `Avatar` elements."
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Avatars shown before the rest collapse into a \"+N\" counter.",
            "defaultValue": "5"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Size applied to every avatar in the stack and to the overflow counter.\nCloned onto the children so the group cannot render mixed sizes.",
            "values": [
              "lg",
              "md",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "round",
            "type": "boolean",
            "required": false,
            "description": "Draw every avatar in the stack, its ring and the overflow counter as a\ntrue circle whatever the theme's radius, through the shared mark hook\n(`--ds-mark-radius`) the avatars read.",
            "defaultValue": "false"
          },
          {
            "name": "overflowLabel",
            "type": "string | ((count: number) => string)",
            "required": false,
            "description": "Accessible label for the overflow counter. Defaults to \"N more\" (for\nexample \"4 more\"), with N the number of hidden avatars. Pass a function\ngiven that count to localise or add context, e.g.\n`(count) => \\`${count} more reviewers\\``; a plain string replaces the\nlabel outright, whatever the count."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "BackToTop",
    "label": "Back to top",
    "slug": "back-to-top",
    "category": "navigation",
    "description": "A round button in the page's corner that appears on a long scroll and takes the reader back to the top.",
    "client": true,
    "importPath": "rift-ds/components/BackToTop/BackToTop",
    "barrel": "main",
    "exports": [
      {
        "component": "BackToTop",
        "props": [
          {
            "name": "threshold",
            "type": "number",
            "required": false,
            "description": "How far, in px, the page scrolls before the button appears. `0` shows it at once.",
            "defaultValue": "640"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name and tooltip of the button.",
            "defaultValue": "'Back to top'"
          },
          {
            "name": "focusTarget",
            "type": "string",
            "required": false,
            "description": "The id of the element to move focus to after the jump (the page's main\nregion, say), so a keyboard reader continues from the top too. Leave it\nout to keep focus on the button."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Badge",
    "label": "Badge",
    "slug": "badge",
    "category": "data-display",
    "description": "Small inline status labels with info, positive, warning, error, and neutral variants.",
    "client": false,
    "importPath": "rift-ds/components/Badge/Badge",
    "barrel": "main",
    "exports": [
      {
        "component": "Badge",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "Badge label text"
          },
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Badge variant determines colour",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'neutral'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Banner",
    "label": "Banner",
    "slug": "banner",
    "category": "feedback",
    "description": "Full-width status strip for page-level announcements, with an action slot and optional dismissal.",
    "client": false,
    "importPath": "rift-ds/components/Banner/Banner",
    "barrel": "main",
    "exports": [
      {
        "component": "Banner",
        "props": [
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Status variant determines colour and default icon",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'info'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Short leading emphasis before the body text. Deliberately shadows the native `title` attribute — a banner never needs a hover tooltip."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Banner body content — a single line of text, rendered inside the banner's paragraph"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Custom icon override — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "Action slot on the trailing edge, for a compact Button or link"
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether the banner shows a dismiss button",
            "defaultValue": "false"
          },
          {
            "name": "onDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Callback when the dismiss button is clicked"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the dismiss button.",
            "defaultValue": "'Dismiss banner'"
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\"",
            "required": false,
            "description": "Horizontal alignment of the banner content",
            "values": [
              "center",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "BarChart",
    "label": "Bar chart",
    "slug": "bar-chart",
    "category": "charts",
    "description": "Vertical bars for comparing values across categories or time, with summary stats and tooltips.",
    "client": true,
    "importPath": "rift-ds/components/Chart/BarChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "BarChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects"
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'label'"
          },
          {
            "name": "yKey",
            "type": "string",
            "required": false,
            "description": "Key in data for y-axis values",
            "defaultValue": "'value'"
          },
          {
            "name": "dataLabel",
            "type": "string",
            "required": false,
            "description": "Display name for the data series (shown in tooltip)",
            "defaultValue": "'Value'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "barColor",
            "type": "string",
            "required": false,
            "description": "Bar fill colour — CSS value or token reference"
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "onActiveChange",
            "type": "ChartActiveHandler",
            "required": false,
            "description": "Called when the active point changes: with the row of `data` under the\npointer or the keyboard cursor and its index, and with `null, null` once\nneither is on the plot. For a headline figure that follows the cursor.",
            "typeRefs": [
              "ChartActiveHandler"
            ]
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "BentoTile",
    "label": "Bento tile",
    "slug": "bento-tile",
    "category": "data-display",
    "description": "A feature tile for a bento grid, with a safe content area, a shader pair, solid or transparent background, and an overlay it opens into.",
    "client": true,
    "importPath": "rift-ds/components/BentoTile/BentoTile",
    "barrel": "main",
    "exports": [
      {
        "component": "BentoTile",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": true,
            "description": "The tile's heading, also the overlay's title.\nNote: this shadows the native `title` tooltip attribute, which BentoTile does not expose."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A line under the heading."
          },
          {
            "name": "headingLevel",
            "type": "2 | 4 | 3 | 5 | 6",
            "required": false,
            "description": "The heading level the title renders at, to fit the page's outline. Never `1`: a tile is never the page's top heading.",
            "values": [
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "defaultValue": "3"
          },
          {
            "name": "background",
            "type": "\"solid\" | \"shader\" | \"transparent\"",
            "required": false,
            "description": "What sits behind the content: the container surface with a shader pair\nover it (a wash of light in the bottom-left corner with a line texture\nlaid over it, the default), the plain surface, or nothing.",
            "values": [
              "shader",
              "solid",
              "transparent"
            ],
            "defaultValue": "'shader'"
          },
          {
            "name": "highlight",
            "type": "1 | 2 | 4 | 3 | 5 | 6",
            "required": false,
            "description": "Which of the six shader pairs the tile wears: pair N is ambient colour N\nwith texture N. Unset, tiles rotate through the set by their position\namong their siblings, so a grid of shader tiles comes out told apart.",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ]
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\" | \"end\"",
            "required": false,
            "description": "Where the content sits in the space under the heading. Content that does not fit fades out at the edge it overflows.",
            "values": [
              "center",
              "end",
              "start"
            ],
            "defaultValue": "'center'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The tile's content. Inert while the tile is expandable, since the whole tile is then the control."
          },
          {
            "name": "expandedContent",
            "type": "ReactNode",
            "required": false,
            "description": "What the overlay shows under the title. Passing it makes the tile expandable."
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the overlay is open (controlled)."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the overlay starts open (uncontrolled).",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called when the overlay opens or closes."
          },
          {
            "name": "expandLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the expand control. Defaults to \"Open\" and the title, when the title is a string."
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the overlay's close control.",
            "defaultValue": "'Close'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the tile.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "BentoTileArt",
    "label": "Bento tile art",
    "slug": "bento-tile-art",
    "category": "effects",
    "description": "The texture half of a bento tile's shader pair: six fine patterns in one vocabulary, fading in from a corner.",
    "client": false,
    "importPath": "rift-ds/components/BentoTile/BentoTileArt",
    "barrel": "main",
    "exports": [
      {
        "component": "BentoTileArt",
        "props": [
          {
            "name": "pattern",
            "type": "BentoTileArtPattern",
            "required": false,
            "description": "Which pattern to draw. Unset, it follows its tile's shader pair (pinned by `highlight`, or by position); outside a tile it draws `dots`.",
            "values": [
              "dots",
              "grid",
              "lines",
              "rays",
              "rings",
              "waves"
            ],
            "typeRefs": [
              "BentoTileArtPattern"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the layer.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "BottomNav",
    "label": "Bottom nav",
    "slug": "bottom-nav",
    "category": "navigation",
    "description": "Mobile tab bar for three to five destinations, in the Rift style or as iOS Liquid Glass or Material 3 Expressive.",
    "client": true,
    "importPath": "rift-ds/components/BottomNav/BottomNav",
    "barrel": "main",
    "exports": [
      {
        "component": "BottomNav",
        "props": [
          {
            "name": "items",
            "type": "BottomNavItem[]",
            "required": true,
            "description": "Destinations, three to five of them",
            "typeRefs": [
              "BottomNavItem"
            ]
          },
          {
            "name": "activeKey",
            "type": "string",
            "required": false,
            "description": "Key of the destination for the current page"
          },
          {
            "name": "onValueChange",
            "type": "((key: string) => void)",
            "required": false,
            "description": "Called with a destination's key when it is pressed"
          },
          {
            "name": "platform",
            "type": "\"default\" | \"ios\" | \"android\"",
            "required": false,
            "description": "Which platform's tab bar to draw. `default` is the Rift bar; `ios` is the\niOS 26 Liquid Glass capsule floating over content with a sliding lens\nbehind the selection; `android` is the Material 3 Expressive navigation\nbar with a pill indicator behind the selected icon.",
            "values": [
              "android",
              "default",
              "ios"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "search",
            "type": "BottomNavSearch",
            "required": false,
            "description": "A destination set apart from the rest, search unless its `icon` says\notherwise. On iOS it is its own glass circle beside the bar; elsewhere it\njoins the bar as the last destination.",
            "typeRefs": [
              "BottomNavSearch"
            ]
          },
          {
            "name": "minimized",
            "type": "boolean",
            "required": false,
            "description": "iOS only: shrinks the bar to the selected destination alone, the way the\nsystem bar minimises while the page scrolls down. Ignored on other platforms.",
            "defaultValue": "false"
          },
          {
            "name": "fixed",
            "type": "boolean",
            "required": false,
            "description": "Pins the bar to the bottom of the viewport, above the home-indicator safe area",
            "defaultValue": "false"
          },
          {
            "name": "aria-label",
            "type": "string",
            "required": false,
            "description": "Accessible name of the navigation landmark. Defaults to \"Tabs\", distinct\nfrom a site header's \"Primary\", so a screen carrying both announces two\ndifferent navs",
            "defaultValue": "'Tabs'"
          },
          {
            "name": "badgeLabel",
            "type": "((badge: string | number | true) => string)",
            "required": false,
            "description": "Visually hidden text read after a destination's label when it carries a\nbadge, given the item's `badge`. Defaults to \", new\" for a dot (`true`)\nand \", 3 new\" for a count; the leading comma and space are part of the text.",
            "defaultValue": "(badge: number | string | true) =>\n  badge === true ? ', new' : `, ${badge} new`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Breadcrumb",
    "label": "Breadcrumb",
    "slug": "breadcrumb",
    "category": "navigation",
    "description": "Hierarchical navigation trail showing the user's location within the site.",
    "client": false,
    "importPath": "rift-ds/components/Breadcrumb/Breadcrumb",
    "barrel": "main",
    "exports": [
      {
        "component": "Breadcrumb",
        "props": [
          {
            "name": "items",
            "type": "BreadcrumbItem[]",
            "required": true,
            "description": "Ordered list of breadcrumb items",
            "typeRefs": [
              "BreadcrumbItem"
            ]
          },
          {
            "name": "maxItems",
            "type": "number",
            "required": false,
            "description": "Maximum visible items before collapsing (min 2: first + last)"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the nav landmark.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Button",
    "label": "Button",
    "slug": "button",
    "category": "actions",
    "description": "Primary, secondary and tertiary emphasis, each in a default, neutral or destructive tone, with icons, loading, and default and compact sizes.",
    "client": true,
    "importPath": "rift-ds/components/Button/Button",
    "barrel": "main",
    "exports": [
      {
        "component": "Button",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Button text content. When it is absent, plain-text `children` stand in\nfor it (with a development warning), and failing both the button reads\n\"Button\".",
            "defaultValue": "'Button'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Plain text to use as the label when `label` is absent. Anything richer than text is ignored; prefer `label`."
          },
          {
            "name": "iconLeft",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon for left side — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "iconRight",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon for right side — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "variant",
            "type": "\"destructive\" | \"neutral\" | \"primary\" | \"secondary\" | \"tertiary\"",
            "required": false,
            "description": "Emphasis: `primary` (filled), `secondary` (outlined) or `tertiary`\n(ghost). The colour is `tone`'s job. `neutral` and `destructive` are\nlegacy values from before the split: `neutral` renders as\n`variant=\"primary\" tone=\"neutral\"` and `destructive` as\n`variant=\"secondary\" tone=\"destructive\"`.",
            "values": [
              "destructive",
              "neutral",
              "primary",
              "secondary",
              "tertiary"
            ],
            "defaultValue": "'primary'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\" | \"neutral\"",
            "required": false,
            "description": "Colour, independent of emphasis. `default` carries the action colour,\n`neutral` the greys, `destructive` the danger colour. Tertiary is\nalready grey, so `neutral` leaves it unchanged; a tertiary\n`destructive` takes the outlined look, since a danger action needs a\nvisible edge. Left unset, a legacy `variant` (`neutral` or\n`destructive`) supplies the tone instead.",
            "values": [
              "default",
              "destructive",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Button size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "iconOnly",
            "type": "boolean",
            "required": false,
            "description": "Draws the button holding only its icon, on an even box. The label stays\nas its accessible name. For an icon action that also names itself on\nhover, use IconButton, which wears a tooltip.",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the button is disabled"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Shows a spinner in the left icon slot and blocks interaction while an\nasync action runs. Keeps the variant's full-colour appearance (unlike\n`disabled`) and sets `aria-busy` on the rendered element."
          },
          {
            "name": "glass",
            "type": "boolean",
            "required": false,
            "description": "Frosts the button for a busy ground (a shader, a photo, a chart): the\npage behind it is blurred, an outlined or ghost button takes the glass\nfill at rest and a filled one lets a little of the ground through its\ncolour. Hover and press are the variant's own. Works on every `variant`\nand `tone`."
          },
          {
            "name": "type",
            "type": "\"button\" | \"submit\" | \"reset\"",
            "required": false,
            "description": "The button's native type. Defaults to `button`, so a button inside a form\nnever submits it by accident; set `submit` on the form's submit button, or\n`reset`. Ignored when `href` renders a link.",
            "values": [
              "button",
              "reset",
              "submit"
            ],
            "defaultValue": "'button'"
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Optional href — renders as <a> instead of <button>"
          },
          {
            "name": "target",
            "type": "string",
            "required": false,
            "description": "Optional target attribute for links"
          },
          {
            "name": "rel",
            "type": "string",
            "required": false,
            "description": "Optional rel attribute for links"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "ariaCurrent",
            "type": "boolean",
            "required": false,
            "description": "Marks this link as the current page (adds aria-current=\"page\")"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "priority",
            "type": "\"destructive\" | \"primary\" | \"secondary\" | \"tertiary\"",
            "required": false,
            "description": "Legacy alias for `variant`.",
            "values": [
              "destructive",
              "primary",
              "secondary",
              "tertiary"
            ],
            "deprecated": "Use `variant` instead."
          },
          {
            "name": "state",
            "type": "\"default\" | \"active\" | \"disabled\" | \"hover\"",
            "required": false,
            "description": "Documentation-only interaction state.",
            "values": [
              "active",
              "default",
              "disabled",
              "hover"
            ],
            "deprecated": "Use `disabled` for the disabled state.\n\nDocumentation-only affordance for rendering a *static* interaction state in\nStorybook and the showcase site. Real hover/active styling comes from CSS\npseudo-classes and needs no prop — for docs, prefer `className=\"ds-button--hover\"`."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Legacy alias for `iconLeft` — Material Symbol name (string) or custom element (ReactNode).",
            "deprecated": "Use `iconLeft` instead."
          },
          {
            "name": "text",
            "type": "boolean",
            "required": false,
            "description": "Legacy toggle for showing the text label.",
            "defaultValue": "true",
            "deprecated": "Use `iconOnly`, the spelling the button family shares."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ButtonGroup",
    "label": "Button group",
    "slug": "button-group",
    "category": "actions",
    "description": "Horizontal and vertical button group layouts for related actions and navigation patterns.",
    "client": false,
    "importPath": "rift-ds/components/ButtonGroup/ButtonGroup",
    "barrel": "main",
    "exports": [
      {
        "component": "ButtonGroup",
        "props": [
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Orientation of the button group",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'horizontal'"
          },
          {
            "name": "buttons",
            "type": "ButtonProps[]",
            "required": true,
            "description": "Array of button configurations",
            "typeRefs": [
              "ButtonProps"
            ]
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the group.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS class",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Card",
    "label": "Card",
    "slug": "card",
    "category": "data-display",
    "description": "A titled preview tile for index grids, with a case-study variant carrying a cover, company logo and dek.",
    "client": true,
    "importPath": "rift-ds/components/Card/Card",
    "barrel": "main",
    "exports": [
      {
        "component": "Card",
        "props": [
          {
            "name": "variant",
            "type": "\"default\" | \"case-study\"",
            "required": false,
            "description": "Card variant",
            "values": [
              "case-study",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Card title displayed below the preview.\nNote: this shadows the native `title` tooltip attribute, which Card does not expose."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Preview content rendered inside the card (default variant only)"
          },
          {
            "name": "interactive",
            "type": "boolean",
            "required": false,
            "description": "Whether the card is interactive (hoverable)",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Where the card goes. With it the card renders as a link in either\nvariant, through `linkComponent`: the default variant becomes a link\nnamed by its title and wears the interactive lift, and the case-study\nvariant links its whole tile. A case-study card without it, or one\nmarked `placeholder`, is a still tile that does not lift."
          },
          {
            "name": "coverSrc",
            "type": "string",
            "required": false,
            "description": "Cover image src"
          },
          {
            "name": "cover",
            "type": "ReactNode",
            "required": false,
            "description": "Cover content rendered in place of the image — for a cover that is drawn\nrather than photographed (an SVG, a chart, a live preview). Takes\nprecedence over `coverSrc`, and fills the same fixed-ratio slot."
          },
          {
            "name": "coverAlt",
            "type": "string",
            "required": false,
            "description": "Cover image alt text"
          },
          {
            "name": "companyLogo",
            "type": "string",
            "required": false,
            "description": "Path to the company logo shown in the eyebrow"
          },
          {
            "name": "companyName",
            "type": "string",
            "required": false,
            "description": "Company name shown in the eyebrow"
          },
          {
            "name": "dek",
            "type": "string",
            "required": false,
            "description": "Subtitle / dek line below the title"
          },
          {
            "name": "placeholder",
            "type": "boolean",
            "required": false,
            "description": "Render as a disabled placeholder (no href, dimmed, not interactive)",
            "defaultValue": "false"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CardStack",
    "label": "Card stack",
    "slug": "card-stack",
    "category": "data-display",
    "description": "A deck of cards showing one at a time, flipped through with a lift-and-settle animation.",
    "client": true,
    "importPath": "rift-ds/components/CardStack/CardStack",
    "barrel": "main",
    "exports": [
      {
        "component": "CardStack",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The cards, in order. The first child starts on top."
          },
          {
            "name": "index",
            "type": "number",
            "required": false,
            "description": "Controlled top card, as an index into `children`. Pair with\n`onIndexChange`. Omit to let the stack own its position."
          },
          {
            "name": "defaultIndex",
            "type": "number",
            "required": false,
            "description": "Initial top card when uncontrolled.",
            "defaultValue": "0"
          },
          {
            "name": "onIndexChange",
            "type": "((index: number) => void)",
            "required": false,
            "description": "Fires when the top card changes, with the new index."
          },
          {
            "name": "peek",
            "type": "number",
            "required": false,
            "description": "How many card edges peek out behind the top card.",
            "defaultValue": "2"
          },
          {
            "name": "loop",
            "type": "boolean",
            "required": false,
            "description": "Wrap from the last card back to the first. Off, the stack stops at both ends.",
            "defaultValue": "true"
          },
          {
            "name": "advanceOnClick",
            "type": "boolean",
            "required": false,
            "description": "Clicking the top card flips to the next. Clicks that land on a link or\ncontrol inside the card are left alone, so a card can still carry its\nown actions.",
            "defaultValue": "true"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the stack, e.g. \"Open roles\"."
          },
          {
            "name": "positionLabel",
            "type": "((position: number, count: number) => string)",
            "required": false,
            "description": "Visually hidden status announcing the top card's place in the deck, given\nits 1-based position and the card count. Defaults to \"Card 2 of 5\".",
            "defaultValue": "(position: number, total: number) => `Card ${position} of ${total}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Carousel",
    "label": "Carousel",
    "slug": "carousel",
    "category": "data-display",
    "description": "Sliding content viewer with navigation arrows, dot indicators, auto-play, and keyboard support.",
    "client": true,
    "importPath": "rift-ds/components/Carousel/Carousel",
    "barrel": "main",
    "exports": [
      {
        "component": "Carousel",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Carousel slides"
          },
          {
            "name": "showDots",
            "type": "boolean",
            "required": false,
            "description": "Show dot indicators",
            "defaultValue": "true"
          },
          {
            "name": "showArrows",
            "type": "boolean",
            "required": false,
            "description": "Show previous/next navigation arrows",
            "defaultValue": "true"
          },
          {
            "name": "autoPlay",
            "type": "boolean",
            "required": false,
            "description": "Auto-play slides",
            "defaultValue": "false"
          },
          {
            "name": "autoPlayInterval",
            "type": "number",
            "required": false,
            "description": "Auto-play interval in milliseconds",
            "defaultValue": "5000"
          },
          {
            "name": "loop",
            "type": "boolean",
            "required": false,
            "description": "Whether navigation should loop",
            "defaultValue": "false"
          },
          {
            "name": "slide",
            "type": "number",
            "required": false,
            "description": "Index of the active slide (zero-based), for a controlled carousel. Leave\nit undefined to let the component keep its own position, seeded from\n`defaultSlide`."
          },
          {
            "name": "defaultSlide",
            "type": "number",
            "required": false,
            "description": "Index of the slide shown on first render when the carousel is uncontrolled (zero-based)",
            "defaultValue": "0"
          },
          {
            "name": "onSlideChange",
            "type": "((index: number) => void)",
            "required": false,
            "description": "Called with the index of the slide being moved to"
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-slide arrow",
            "defaultValue": "'Previous slide'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-slide arrow",
            "defaultValue": "'Next slide'"
          },
          {
            "name": "slideLabel",
            "type": "((position: number, count: number) => string)",
            "required": false,
            "description": "Accessible name of each slide, given its 1-based position and the slide count",
            "defaultValue": "(position: number, count: number) => `Slide ${position} of ${count}`"
          },
          {
            "name": "slideRoleDescription",
            "type": "string",
            "required": false,
            "description": "Role description announced for each slide",
            "defaultValue": "'slide'"
          },
          {
            "name": "dotsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the dot indicators' tab list",
            "defaultValue": "'Slide indicators'"
          },
          {
            "name": "dotLabel",
            "type": "((position: number) => string)",
            "required": false,
            "description": "Accessible name of each dot indicator, given its slide's 1-based position",
            "defaultValue": "(position: number) => `Go to slide ${position}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ChatHeader",
    "label": "Chat header",
    "slug": "chat-header",
    "category": "ai",
    "description": "The top row of a chat surface, with the conversation title and its controls.",
    "client": false,
    "importPath": "rift-ds/components/ChatHeader/ChatHeader",
    "barrel": "main",
    "exports": [
      {
        "component": "ChatHeader",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": false,
            "description": "The chat or assistant name. Deliberately shadows the native `title`\ntooltip attribute — a header's title is content, not a tooltip. Pass a\nstring for the default treatment, or your own heading element."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Trailing controls: a new-chat IconButton, a view switcher, a close\nbutton. The slot only lays them out — each control owns its behaviour."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ChatMarker",
    "label": "Chat marker",
    "slug": "chat-marker",
    "category": "ai",
    "description": "An inline conversation separator for date breaks and system notes.",
    "client": false,
    "importPath": "rift-ds/components/ChatMarker/ChatMarker",
    "barrel": "main",
    "exports": [
      {
        "component": "ChatMarker",
        "props": [
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading icon — a Material Symbol name, or any custom element."
          },
          {
            "name": "line",
            "type": "boolean",
            "required": false,
            "description": "Draw the flanking divider lines. Turn off for a bare centred note.",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The marker text, e.g. \"Today\" or \"Chat renamed\"."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ChatMessage",
    "label": "Chat message",
    "slug": "chat-message",
    "category": "ai",
    "description": "A single chat turn with avatar, author, timestamp, and bubble or plain content aligned by role.",
    "client": false,
    "importPath": "rift-ds/components/ChatMessage/ChatMessage",
    "barrel": "main",
    "exports": [
      {
        "component": "ChatMessage",
        "props": [
          {
            "name": "role",
            "type": "\"user\" | \"assistant\"",
            "required": false,
            "description": "Which side of the conversation this turn belongs to. Drives alignment\nand the default surface: user turns are right-aligned bubbles,\nassistant turns are surface-less full-width text. Shadows the ARIA\nrole attribute; the root renders no ARIA role.",
            "values": [
              "assistant",
              "user"
            ],
            "defaultValue": "'assistant'"
          },
          {
            "name": "avatar",
            "type": "ReactNode",
            "required": false,
            "description": "Avatar slot, e.g. an `<Avatar>`. Omit for no gutter at all."
          },
          {
            "name": "showAvatar",
            "type": "boolean",
            "required": false,
            "description": "Show the passed avatar. When false the avatar is hidden but its gutter\nspace is kept, so consecutive rows in a run stay aligned.",
            "defaultValue": "true"
          },
          {
            "name": "author",
            "type": "string",
            "required": false,
            "description": "Display name shown above the content."
          },
          {
            "name": "timestamp",
            "type": "string",
            "required": false,
            "description": "Time shown beside the author, e.g. \"2:41 PM\". Free text, so callers keep their own formatting."
          },
          {
            "name": "grouped",
            "type": "boolean",
            "required": false,
            "description": "Consecutive-message mode: hides the avatar (keeping its gutter), drops\nthe author and timestamp, and tightens the spacing to the row above.",
            "defaultValue": "false"
          },
          {
            "name": "bubble",
            "type": "boolean",
            "required": false,
            "description": "Override the role's default surface. Explicit true on an assistant turn\nrenders a received bubble; explicit false on a user turn renders plain text."
          },
          {
            "name": "tail",
            "type": "boolean",
            "required": false,
            "description": "Square the speaker-side bottom corner of the bubble — bottom-right on a\nsent bubble, bottom-left on a received one. Only meaningful when a\nbubble renders.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Compact drops the type one size step and tightens the bubble padding.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "pending",
            "type": "boolean",
            "required": false,
            "description": "Waiting for the first content: renders a three-dot pulse in place of children.",
            "defaultValue": "false"
          },
          {
            "name": "pendingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible text announced for the pending state.",
            "defaultValue": "'Waiting for a reply'"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Action row under the content, revealed on hover and keyboard focus (always visible on touch) — `showActions` pins it on."
          },
          {
            "name": "showActions",
            "type": "boolean",
            "required": false,
            "description": "Always show the action row instead of revealing it on hover and focus.\nFor surfaces where the actions are part of the response — a copy or\nfeedback row — rather than a secondary affordance.",
            "defaultValue": "false"
          },
          {
            "name": "attachments",
            "type": "ReactNode",
            "required": false,
            "description": "Files sent with this turn, drawn outside the bubble on the speaker's\nside, above the text. Pass an AttachmentGroup. A turn that carries\nfiles and no text draws no bubble at all."
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "Footer slot under the content — a sources row, an edited note."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The message content. The package ships no markdown renderer; render\nmarkdown yourself, ideally wrapped in Prose, and pass the result."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ChatThread",
    "label": "Chat thread",
    "slug": "chat-thread",
    "category": "ai",
    "description": "A scrollable conversation column with edge fades, send anchoring, and a subtle scrollbar.",
    "client": true,
    "importPath": "rift-ds/components/ChatThread/ChatThread",
    "barrel": "main",
    "exports": [
      {
        "component": "ChatThread",
        "props": [
          {
            "name": "anchor",
            "type": "boolean",
            "required": false,
            "description": "Scroll a newly appended turn to the top of the viewport, pushing the\nprior conversation upward. When a user turn and the agent's pending\nturn are appended in the same update, the first new child is the one\nanchored — the response streams in below it. Detection diffs the DOM\nchild count, so replacing turns in place (a future regenerate or\nedit-last-turn) neither re-anchors nor resizes the spacer.",
            "defaultValue": "true"
          },
          {
            "name": "flow",
            "type": "\"top-down\" | \"bottom-up\"",
            "required": false,
            "description": "Which way the conversation reads. `top-down` (the default) is the send\nchoreography above: each new turn floats to the top of the viewport and\nthe answer streams in below it. `bottom-up` is the classic message\nthread: turns stack from the bottom edge, the newest always just above\nthe composer, and the view follows a streaming answer down for as long\nas the reader stays at the bottom. Scrolling up to reread lets go;\nreturning to the bottom, or the next send, takes hold again.",
            "values": [
              "bottom-up",
              "top-down"
            ],
            "defaultValue": "'top-down'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the scrollable conversation region. Defaults to \"Conversation\"; a native `aria-label` wins when both are passed.",
            "defaultValue": "'Conversation'",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "jumpLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the scroll-to-bottom control.",
            "defaultValue": "'Scroll to the latest message'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The conversation, in order: ChatMessages, ChatMarkers."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Checkbox",
    "label": "Checkbox",
    "slug": "checkbox",
    "category": "forms",
    "description": "Custom checkbox with check and indeterminate states, keyboard accessible with animated transitions.",
    "client": true,
    "importPath": "rift-ds/components/Checkbox/Checkbox",
    "barrel": "main",
    "exports": [
      {
        "component": "Checkbox",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text rendered under the label text. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the checkbox invalid, draws its box in the error colour and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the label while the helper text keeps its place. Setting it marks the checkbox invalid."
          },
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether the checkbox is checked, controlled. Leave undefined to let the\ncheckbox keep its own state, seeded from `defaultChecked`."
          },
          {
            "name": "defaultChecked",
            "type": "boolean",
            "required": false,
            "description": "Whether the checkbox starts checked when uncontrolled (`checked` undefined).",
            "defaultValue": "false"
          },
          {
            "name": "indeterminate",
            "type": "boolean",
            "required": false,
            "description": "Whether the checkbox is in an indeterminate state",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the checkbox is disabled",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onCheckedChange",
            "type": "((checked: boolean) => void)",
            "required": false,
            "description": "Called with the next checked state when toggled"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((checked: boolean) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onCheckedChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the checkbox submits with an enclosing form\nthrough a hidden input: `value` while checked, nothing while unchecked\nor disabled, as a native checkbox does."
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The value submitted under `name` while checked. Defaults to \"on\", the native checkbox's.",
            "defaultValue": "'on'"
          }
        ]
      },
      {
        "component": "CheckboxGroup",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Group label"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text rendered below the group. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the group invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the group while the helper text keeps its place. Setting it marks the group invalid; Field's spec owns the wiring."
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Marks the group required and renders the required marker on its label",
            "defaultValue": "false"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name shared by every item. When set, each checked item submits\nits `value` under this name through a hidden input, so a form reads the\nselection as repeated entries, as a set of native checkboxes does; a disabled\nitem submits nothing."
          },
          {
            "name": "items",
            "type": "{ label: string; value: string; disabled?: boolean | undefined; }[]",
            "required": true,
            "description": "Checkbox options"
          },
          {
            "name": "values",
            "type": "string[]",
            "required": false,
            "description": "Currently selected values, controlled. Leave undefined to let the group\nkeep its own selection, seeded from `defaultValues`."
          },
          {
            "name": "defaultValues",
            "type": "string[]",
            "required": false,
            "description": "Selected values on first render when uncontrolled (`values` undefined).",
            "defaultValue": "[]"
          },
          {
            "name": "direction",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Layout direction",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'vertical'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValuesChange",
            "type": "((values: string[]) => void)",
            "required": false,
            "description": "Called with the next selected values"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((values: string[]) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValuesChange` instead."
          }
        ]
      },
      {
        "component": "CheckboxIndicator",
        "props": [
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether the box shows its check.",
            "defaultValue": "false"
          },
          {
            "name": "indeterminate",
            "type": "boolean",
            "required": false,
            "description": "Whether the box shows the minus of an indeterminate state (ignored when `checked`).",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Box size: `default` is 24px, `compact` 20px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "CheckIcon",
        "props": [
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes; the default is the checkbox icon's, which sizes and colours it.",
            "defaultValue": "'ds-checkbox__icon'"
          }
        ]
      },
      {
        "component": "MinusIcon",
        "props": [
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes; the default is the checkbox icon's, which sizes and colours it.",
            "defaultValue": "'ds-checkbox__icon'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Checklist",
    "label": "Checklist",
    "slug": "checklist",
    "category": "data-display",
    "description": "Tasks with a done state each, an owner and an action, under a count done and a progress bar.",
    "client": true,
    "importPath": "rift-ds/components/Checklist/Checklist",
    "barrel": "main",
    "exports": [
      {
        "component": "Checklist",
        "props": [
          {
            "name": "items",
            "type": "ChecklistItem[]",
            "required": true,
            "description": "The tasks, in the order they are best done.",
            "typeRefs": [
              "ChecklistItem"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "The checklist's heading, which names its section.\nNote: this shadows the native `title` tooltip attribute, which Checklist does not expose."
          },
          {
            "name": "values",
            "type": "string[]",
            "required": false,
            "description": "The ids of the done tasks, for a controlled list. Leave undefined to let the list keep its own, seeded from `defaultValues`."
          },
          {
            "name": "defaultValues",
            "type": "string[]",
            "required": false,
            "description": "The ids done on first render when the list is uncontrolled."
          },
          {
            "name": "onValuesChange",
            "type": "((values: string[]) => void)",
            "required": false,
            "description": "Fires with every done id after a task is ticked or unticked."
          },
          {
            "name": "readOnly",
            "type": "boolean",
            "required": false,
            "description": "Shows the done marks without letting them change, for a list that reports what the host already knows (a setup's steps, a review's checks).",
            "defaultValue": "false"
          },
          {
            "name": "showProgress",
            "type": "boolean",
            "required": false,
            "description": "Shows how many tasks are done, as a count and a bar, under the heading. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "progressLabel",
            "type": "((done: string, total: string) => string)",
            "required": false,
            "description": "The progress count, given the done and total tasks already written in the resolved locale. Defaults to \"3 of 5 done\".",
            "defaultValue": "(done: string, total: string) => `${done} of ${total} done`"
          },
          {
            "name": "ownerLabel",
            "type": "((name: string) => string)",
            "required": false,
            "description": "The owner avatar's accessible name, given the owner's name. Defaults to \"Owner: <name>\".",
            "defaultValue": "(name: string) => `Owner: ${name}`"
          },
          {
            "name": "doneLabel",
            "type": "string",
            "required": false,
            "description": "A read-only row's state, read after its label. Defaults to \"Done\".",
            "defaultValue": "'Done'"
          },
          {
            "name": "notDoneLabel",
            "type": "string",
            "required": false,
            "description": "A read-only row's state when it is not done. Defaults to \"Not done\".",
            "defaultValue": "'Not done'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the counts are written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Row density: `compact` for a checklist in a side panel.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "headingLevel",
            "type": "2 | 4 | 3",
            "required": false,
            "description": "The title's place in the outline. Defaults to 3, a part of a section.",
            "values": [
              "2",
              "3",
              "4"
            ],
            "defaultValue": "3"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Chip",
    "label": "Chip",
    "slug": "chip",
    "category": "data-display",
    "description": "Compact pills for attributes, filters, and inline metadata.",
    "client": false,
    "importPath": "rift-ds/components/Chip/Chip",
    "barrel": "main",
    "exports": [
      {
        "component": "Chip",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "required": true,
            "description": "Chip label — string for plain text, ReactNode for richer content (e.g. a numbered prefix)"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading icon — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "selected",
            "type": "boolean",
            "required": false,
            "description": "Selected state (filter-style chips): renders the active fill, coloured by `tone`"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "Colour of the selected fill: `default` takes the action colour, `neutral`\nfills it grey, for filter rows whose selection should read quietly.",
            "values": [
              "default",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Disabled state",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\" | \"large\"",
            "required": false,
            "description": "Chip size — `large` matches the default Button and paragraph body scale, for pills that are a primary tap target rather than metadata",
            "values": [
              "compact",
              "default",
              "large"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onClick",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Click handler — presence makes the chip an interactive <button>. On a\nremovable chip it is attached to the main region's button rather than\nthe root span."
          },
          {
            "name": "onRemove",
            "type": "(() => void)",
            "required": false,
            "description": "Remove handler — renders a trailing close button (input-style chips)"
          },
          {
            "name": "removeLabel",
            "type": "string | ((label: string) => string)",
            "required": false,
            "description": "Accessible label for the remove button. Defaults to \"Remove\". Pass a\nfunction to name each chip's button after its own label, so a row of\nchips does not announce one name for every button: it is given the\nlabel's text (a rich label's text content), e.g.\n`(label) => \\`Remove ${label}\\``. A plain string is used as given.",
            "defaultValue": "'Remove'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CodeBlock",
    "label": "Code block",
    "slug": "code-block",
    "category": "data-display",
    "description": "Monospace code with a header and one-click copy, optional highlighting, line numbers and tabs.",
    "client": true,
    "importPath": "rift-ds/components/CodeBlock/CodeBlock",
    "barrel": "main",
    "exports": [
      {
        "component": "CodeBlock",
        "props": [
          {
            "name": "code",
            "type": "string",
            "required": false,
            "description": "The code to display, as a plain string. Required unless `lines` or `tabs` supply it."
          },
          {
            "name": "lines",
            "type": "CodeLine[]",
            "required": false,
            "description": "The code highlighted, one array of tokens per line, as returned by\n`highlight()` from `rift-ds/code/highlight`. Each token is coloured by\nits role. Without it the code is monochrome. When `code` is left out,\nthe copy button copies the text of these lines.",
            "typeRefs": [
              "CodeLine"
            ]
          },
          {
            "name": "language",
            "type": "string",
            "required": false,
            "description": "Language tag shown in the header, e.g. \"tsx\", \"css\""
          },
          {
            "name": "filename",
            "type": "string",
            "required": false,
            "description": "Filename shown in the header, e.g. \"tokens-light.css\""
          },
          {
            "name": "showLineNumbers",
            "type": "boolean",
            "required": false,
            "description": "Show a line number before each line.",
            "defaultValue": "false"
          },
          {
            "name": "highlightLines",
            "type": "number[]",
            "required": false,
            "description": "Line numbers (counted from 1) to mark with a highlighted background, e.g. the lines a step changed."
          },
          {
            "name": "tabs",
            "type": "CodeBlockTab[]",
            "required": false,
            "description": "Several snippets behind a row of tabs in the header (an install command\nfor each package manager, the same example in two languages). Replaces\nthe filename and language. `packageManagerTabs()` from `rift-ds/code`\nwrites the install case.",
            "typeRefs": [
              "CodeBlockTab"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The selected tab's value (controlled)."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The initially selected tab's value (uncontrolled). Defaults to the first tab."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the tab's value when the reader picks a tab."
          },
          {
            "name": "syncKey",
            "type": "string",
            "required": false,
            "description": "Share the selected tab with every CodeBlock on the page that has the\nsame key, and remember it for the reader's next visit (in\nlocalStorage). Ignored while `value` is controlled."
          },
          {
            "name": "tabsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the tab list.",
            "defaultValue": "'Code variants'"
          },
          {
            "name": "showCopy",
            "type": "boolean",
            "required": false,
            "description": "Show the copy-to-clipboard button",
            "defaultValue": "true"
          },
          {
            "name": "onCopied",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the copied text (the shown tab's code, or the text of `lines`) as it is sent to the clipboard, through the async API or its textarea fallback (the write is not awaited), so a host can count copies."
          },
          {
            "name": "maxHeight",
            "type": "string | number",
            "required": false,
            "description": "Max height of the block; code scrolls vertically inside while the header stays pinned. Numbers are px."
          },
          {
            "name": "collapsible",
            "type": "boolean",
            "required": false,
            "description": "Show a chevron beside the filename that collapses/expands the code area",
            "defaultValue": "false"
          },
          {
            "name": "defaultCollapsed",
            "type": "boolean",
            "required": false,
            "description": "Start collapsed (only applies when collapsible)",
            "defaultValue": "false"
          },
          {
            "name": "copyLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the copy button before it is pressed",
            "defaultValue": "'Copy code'"
          },
          {
            "name": "copyText",
            "type": "string",
            "required": false,
            "description": "Visible text on the copy button before it is pressed",
            "defaultValue": "'Copy'"
          },
          {
            "name": "copiedLabel",
            "type": "string",
            "required": false,
            "description": "Text and accessible name the copy button shows once the code is copied",
            "defaultValue": "'Copied'"
          },
          {
            "name": "expandLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the collapse toggle while the code is collapsed",
            "defaultValue": "'Expand code'"
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the collapse toggle while the code is showing",
            "defaultValue": "'Collapse code'"
          },
          {
            "name": "codeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the scrollable code region. Defaults to\n\"Code: <filename>\", then \"Code: <language>\", then \"Code\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CodeDiff",
    "label": "Code diff",
    "slug": "code-diff",
    "category": "ai",
    "description": "Unified diff view for code changes, with added, removed, and context lines.",
    "client": false,
    "importPath": "rift-ds/components/CodeDiff/CodeDiff",
    "barrel": "main",
    "exports": [
      {
        "component": "CodeDiff",
        "props": [
          {
            "name": "diff",
            "type": "string",
            "required": true,
            "description": "A unified-format diff body. Lines starting with `+` render as additions,\n`-` as removals, `@@ …"
          },
          {
            "name": "filename",
            "type": "string",
            "required": false,
            "description": "Filename shown in a header bar above the diff, with an additions/deletions summary"
          },
          {
            "name": "showLineNumbers",
            "type": "boolean",
            "required": false,
            "description": "Show the old and new line number gutters",
            "defaultValue": "true"
          },
          {
            "name": "diffLabel",
            "type": "((filename?: string) => string)",
            "required": false,
            "description": "Accessible name for the scrolling diff region, given the `filename` when\nthere is one. Defaults to \"Code diff: <filename>\", or \"Code diff\" without one.",
            "defaultValue": "(filename: string | undefined) =>\n  filename ? `Code diff: ${filename}` : 'Code diff'"
          },
          {
            "name": "changeLabels",
            "type": "Partial<CodeDiffChangeLabels>",
            "required": false,
            "description": "Visually hidden text announced before each changed line, so the change\ntype is not carried by colour and the marker alone. Merged over the\nEnglish defaults: `added` \"Added line:\", `removed` \"Removed line:\".",
            "typeRefs": [
              "CodeDiffChangeLabels"
            ]
          },
          {
            "name": "statsLabel",
            "type": "((additions: number, deletions: number) => string)",
            "required": false,
            "description": "The header's additions and deletions summary as a screen reader hears it,\ngiven both counts; the visible `+3 -1` is hidden from assistive technology.\nDefaults to \"3 added, 1 removed\".",
            "defaultValue": "(additions: number, deletions: number) =>\n  `${additions} added, ${deletions} removed`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ColorPicker",
    "label": "Colour picker",
    "slug": "color-picker",
    "category": "forms",
    "description": "Swatch trigger opening a saturation area, hue and alpha sliders, and a hex field; controlled or uncontrolled.",
    "client": true,
    "importPath": "rift-ds/components/ColorPicker/ColorPicker",
    "barrel": "main",
    "exports": [
      {
        "component": "ColorPicker",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Field label text"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current colour as a hex string — 3, 6 or 8 digit, with or without `#`"
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initial colour for uncontrolled use",
            "defaultValue": "'#118AB2'"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the colour as an uppercase hex string\n(`#RRGGBB`, or `#RRGGBBAA` when `showAlpha` and alpha < 100%). Fires\nlive while dragging."
          },
          {
            "name": "showText",
            "type": "boolean",
            "required": false,
            "description": "Show the current hex value as text inside the trigger",
            "defaultValue": "false"
          },
          {
            "name": "showAlpha",
            "type": "boolean",
            "required": false,
            "description": "Add an alpha (opacity) slider and emit 8-digit hex when alpha < 100%",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Whether the field is required",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "When set, a hidden `<input type=\"hidden\">` carries the current hex value\nunder this name so the picker participates in native form submission."
          },
          {
            "name": "panelLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the open panel. Defaults to the field label followed by \"colour picker\", or \"Colour picker\" without a label."
          },
          {
            "name": "saturationLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the saturation and brightness area.",
            "defaultValue": "'Saturation and brightness'"
          },
          {
            "name": "saturationValueText",
            "type": "((saturation: number, brightness: number) => string)",
            "required": false,
            "description": "Spoken value of the saturation and brightness area, given both as whole percentages.",
            "defaultValue": "(saturation: number, brightness: number) =>\n        `Saturation ${saturation}%, brightness ${brightness}%`"
          },
          {
            "name": "hueLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the hue slider.",
            "defaultValue": "'Hue'"
          },
          {
            "name": "alphaLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the alpha slider, shown with `showAlpha`.",
            "defaultValue": "'Alpha'"
          },
          {
            "name": "hexLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the hex text field.",
            "defaultValue": "'Hex colour value'"
          },
          {
            "name": "triggerLabel",
            "type": "((hex: string) => string)",
            "required": false,
            "description": "Accessible name of the swatch trigger when there is no visible `label`,\ngiven the current hex value. Defaults to \"Choose colour, \" followed by the\nhex (`Choose colour, #118AB2`). A passed `aria-label` still wins.",
            "defaultValue": "(hex: string) => `Choose colour, ${hex}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the trigger",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ComboChart",
    "label": "Combo chart",
    "slug": "combo-chart",
    "category": "charts",
    "description": "Bar and line series in one chart, with an optional second y-axis for pairs in different units, like spend and ROAS.",
    "client": true,
    "importPath": "rift-ds/components/Chart/ComboChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "ComboChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects"
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'label'"
          },
          {
            "name": "barKey",
            "type": "string",
            "required": true,
            "description": "Key in data for the bar series"
          },
          {
            "name": "barLabel",
            "type": "string",
            "required": false,
            "description": "Display name for the bar series, shown in the tooltip; defaults to the key"
          },
          {
            "name": "lineKey",
            "type": "string",
            "required": true,
            "description": "Key in data for the line series"
          },
          {
            "name": "lineLabel",
            "type": "string",
            "required": false,
            "description": "Display name for the line series, shown in the tooltip; defaults to the key"
          },
          {
            "name": "barColor",
            "type": "string",
            "required": false,
            "description": "Bar fill colour (CSS value or token reference)"
          },
          {
            "name": "lineColor",
            "type": "string",
            "required": false,
            "description": "Line stroke colour (CSS value or token reference)"
          },
          {
            "name": "secondaryAxis",
            "type": "boolean",
            "required": false,
            "description": "Plot the line on its own right-hand y-axis, for series in different units",
            "defaultValue": "true"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Tick formatter for the bar series' axis, such as a currency. Defaults to a short number in the chart's locale."
          },
          {
            "name": "secondaryAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Tick formatter for the line series' axis when `secondaryAxis` draws it, such as a percent. Defaults to a short number in the chart's locale."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "onActiveChange",
            "type": "ChartActiveHandler",
            "required": false,
            "description": "Called when the active point changes: with the row of `data` under the\npointer or the keyboard cursor and its index, and with `null, null` once\nneither is on the plot. For a headline figure that follows the cursor.",
            "typeRefs": [
              "ChartActiveHandler"
            ]
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Combobox",
    "label": "Combobox",
    "slug": "combobox",
    "category": "forms",
    "description": "A filterable select that narrows options as the user types, with multi-select chips, grouping, and async loading.",
    "client": true,
    "importPath": "rift-ds/components/Combobox/Combobox",
    "barrel": "main",
    "exports": [
      {
        "component": "Combobox",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Combobox label text"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Placeholder shown in the text field when nothing is selected",
            "defaultValue": "'Search…'"
          },
          {
            "name": "value",
            "type": "string | string[]",
            "required": false,
            "description": "Selected value, controlled — a `string` in single mode, `string[]` when\n`multiple` is set. Leave undefined to let the combobox keep its own\nselection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string | string[]",
            "required": false,
            "description": "Selection on first render when uncontrolled (`value` undefined) — a\n`string` in single mode, `string[]` when `multiple` is set. Omitted, the\nselection starts empty."
          },
          {
            "name": "options",
            "type": "ComboboxOption[]",
            "required": true,
            "description": "Available options (flat list)",
            "typeRefs": [
              "ComboboxOption"
            ]
          },
          {
            "name": "groups",
            "type": "ComboboxOptionGroup[]",
            "required": false,
            "description": "Optional grouped options — when provided, `options` is ignored",
            "typeRefs": [
              "ComboboxOptionGroup"
            ]
          },
          {
            "name": "multiple",
            "type": "boolean",
            "required": false,
            "description": "Allow selecting more than one option; selections render as removable chips",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the combobox is disabled",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Whether the combobox is required",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Show a loading affordance in the menu — for async option fetching",
            "defaultValue": "false"
          },
          {
            "name": "emptyMessage",
            "type": "string",
            "required": false,
            "description": "Message shown when the filter matches no options",
            "defaultValue": "'No results found'"
          },
          {
            "name": "loadingMessage",
            "type": "string",
            "required": false,
            "description": "Status text shown in the menu while `loading` is set. Defaults to \"Loading…\".",
            "defaultValue": "'Loading…'"
          },
          {
            "name": "clearable",
            "type": "boolean",
            "required": false,
            "description": "Show a clear button once something is selected",
            "defaultValue": "false"
          },
          {
            "name": "clearLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the clear button. Defaults to \"Clear selection\".",
            "defaultValue": "'Clear selection'"
          },
          {
            "name": "removeLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "Accessible name of a chip's remove button in `multiple` mode, given the\noption's label. Defaults to \"Remove <label>\".",
            "defaultValue": "(optionLabel) => `Remove ${optionLabel}`"
          },
          {
            "name": "onValueChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Called with the new selection — a `string` in single mode,\n`string[]` when `multiple` is set."
          },
          {
            "name": "onSearchChange",
            "type": "((query: string) => void)",
            "required": false,
            "description": "Called as the user types, for async/server-side filtering"
          },
          {
            "name": "manualFiltering",
            "type": "boolean",
            "required": false,
            "description": "Skip built-in filtering — use when options are filtered upstream",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the selection submits with an enclosing form\nunder this name through hidden inputs: the selected option's `value` in\nsingle mode (nothing while no value is set), one entry per selected value in\n`multiple` mode, nothing while disabled. The search text the user types\nis never submitted. Also the fallback for the element id (`id || name || generated`)."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CommandPalette",
    "label": "Command palette",
    "slug": "command-palette",
    "category": "overlays",
    "description": "A modal Cmd+K launcher that searches a grouped command list, with keyboard navigation and shortcut hints.",
    "client": true,
    "importPath": "rift-ds/components/CommandPalette/CommandPalette",
    "barrel": "main",
    "exports": [
      {
        "component": "CommandPalette",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the palette is open"
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Callback when the palette requests to open or close"
          },
          {
            "name": "groups",
            "type": "CommandPaletteGroup[]",
            "required": true,
            "description": "Commands, grouped under headings",
            "typeRefs": [
              "CommandPaletteGroup"
            ]
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Placeholder for the search field",
            "defaultValue": "'Type a command or search…'"
          },
          {
            "name": "emptyMessage",
            "type": "string",
            "required": false,
            "description": "Message shown when the query matches nothing",
            "defaultValue": "'No matching commands'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Show a loading affordance in place of results",
            "defaultValue": "false"
          },
          {
            "name": "loadingMessage",
            "type": "string",
            "required": false,
            "description": "Status text shown in place of results while `loading` is set. Defaults to \"Loading…\".",
            "defaultValue": "'Loading…'"
          },
          {
            "name": "hotkey",
            "type": "boolean",
            "required": false,
            "description": "Bind Cmd+K / Ctrl+K globally to toggle the palette. Set to false when the\nhost app owns the shortcut.",
            "defaultValue": "true"
          },
          {
            "name": "hotkeyKeys",
            "type": "string | string[]",
            "required": false,
            "description": "The shortcuts that toggle the palette when `hotkey` is on, in the\nshortcut grammar. Defaults to `['meta+k', 'ctrl+k']`, so both answer on\nevery platform. They go through the shared shortcut listener, so they\nfire from a text field and over an open dialog.",
            "defaultValue": "['meta+k', 'ctrl+k']",
            "typeRefs": [
              "Shortcut"
            ]
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend a command's `keys` is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "onSelect",
            "type": "((command: CommandPaletteCommand) => void)",
            "required": false,
            "description": "Called with the chosen command, after its own `onSelect`. Replaces the\nnative `onSelect` (text-selection) handler on the panel.",
            "typeRefs": [
              "CommandPaletteCommand"
            ]
          },
          {
            "name": "onSearchChange",
            "type": "((query: string) => void)",
            "required": false,
            "description": "Called as the user types, for async/server-side search"
          },
          {
            "name": "manualFiltering",
            "type": "boolean",
            "required": false,
            "description": "Skip built-in filtering — use when commands are filtered upstream",
            "defaultValue": "false"
          },
          {
            "name": "hideFooter",
            "type": "boolean",
            "required": false,
            "description": "Hide the hint row at the bottom of the panel",
            "defaultValue": "false"
          },
          {
            "name": "hintLabels",
            "type": "{ navigate?: string; select?: string; close?: string | undefined; escapeKey?: string | undefined; }",
            "required": false,
            "description": "The words in the hint row, merged over the English defaults: the text\nbeside each key (\"to navigate\", \"to select\", \"to close\") and `escapeKey`,\nthe visible name on the Escape key cap (\"esc\")."
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the close button",
            "defaultValue": "'Close command palette'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the overlay container (the ref and native attributes go on the panel)",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CommandPaletteTrigger",
    "label": "Command palette trigger",
    "slug": "command-palette-trigger",
    "category": "actions",
    "description": "The entry point to a command palette: a button dressed as a search field, with the shortcut's keycaps, at the row-control height.",
    "client": false,
    "importPath": "rift-ds/components/CommandPaletteTrigger/CommandPaletteTrigger",
    "barrel": "main",
    "exports": [
      {
        "component": "CommandPaletteTrigger",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "The prompt the field shows, which is also the button's accessible name.",
            "defaultValue": "'Search or ask anything'"
          },
          {
            "name": "shortcut",
            "type": "string[]",
            "required": false,
            "description": "The keyboard shortcut drawn as literal keycaps at the end, one key per entry, in place of `keys`. Pass an empty array for none."
          },
          {
            "name": "keys",
            "type": "string",
            "required": false,
            "description": "The keyboard shortcut drawn at the end, in the shortcut grammar, in the\nreader's platform legends. Defaults to `mod+k`: ⌘ K on a Mac and Ctrl K\nelsewhere, announced as both, since CommandPalette answers to either.\n`shortcut` wins when it is given.",
            "defaultValue": "'mod+k'",
            "typeRefs": [
              "Shortcut"
            ]
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend `keys` is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading icon — Material Symbol name (string) or custom element (ReactNode).",
            "defaultValue": "'search'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Control size, on the row-control scale: `default` is 40px, `compact` 32px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "iconOnly",
            "type": "boolean",
            "required": false,
            "description": "Fold to the icon alone, an even box the row height across, for a row with no room for the field. The label stays the accessible name.",
            "defaultValue": "false"
          },
          {
            "name": "tooltip",
            "type": "string | false",
            "required": false,
            "description": "The hover and focus tooltip of the icon-only form, which names itself as\nIconButton does: by default it carries `label`. Pass a string to show\ndifferent wording, or `false` to opt out."
          },
          {
            "name": "tooltipPosition",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Which side the tooltip opens on; below by default, since the trigger usually sits in a top bar. `start` and `end` follow the reading direction.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'bottom'"
          },
          {
            "name": "glass",
            "type": "boolean",
            "required": false,
            "description": "Frosts the field for a busy ground (a map, a shader, a photo): the page\nbehind it is blurred and the field takes the glass fill at rest, as\nButton's `glass` does, so its prompt reads over whatever is behind it.\nHover is the field's own.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Composer",
    "label": "Composer",
    "slug": "composer",
    "category": "ai",
    "description": "An auto-growing message input with send and stop states, a page-context note, a file tray fed by picker, paste and drop, and Enter-to-send.",
    "client": true,
    "importPath": "rift-ds/components/Composer/Composer",
    "barrel": "main",
    "exports": [
      {
        "component": "Composer",
        "props": [
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current value for controlled use. Pair with `onValueChange`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initial value for uncontrolled use."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries work unmodified."
          },
          {
            "name": "onSubmit",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the current value on Enter (without Shift) and on the send\nbutton — never while `streaming`, never while a file in `files` is\nstill uploading, and never when there is nothing to send. Text is\nenough, and so is a ready file on its own, in which case the value is\nan empty string. Composer does not clear the value: the consumer owns\nit and clears it after a successful submit. Shadows the native\n`onSubmit` attribute, which never fires on a textarea anyway."
          },
          {
            "name": "streaming",
            "type": "boolean",
            "required": false,
            "description": "A response is streaming: the send button becomes a stop button, submit\nis blocked, and Enter is inert. The gradient ring is lit and turning\nwhile this is true, unless `aiGlow` is `false`.",
            "defaultValue": "false"
          },
          {
            "name": "onStop",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the stop button is pressed while `streaming`."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The mini composer's density (`inline` as `true`), matching a table's or a bar's: `compact` takes the smaller text, height and button. Every other composer has the one size, so it ignores this.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "inline",
            "type": "boolean | \"chat\"",
            "required": false,
            "description": "One row with the send button on the text's line. `true` makes the shell exactly `size`'s control height, so it lines up with an Input or a table's toolbar: the mini composer, for AI input inside other content such as a table, never for a chat. `chat` gives the button a full-size control and room around it: for a chat with nothing to seat in a footer, where a `context` note inside takes a line of its own over the row. Above one row (`maxRows`), typing grows the shell with the send button held in the bottom corner. A placeholder stays on one line and ends in an ellipsis.",
            "defaultValue": "false"
          },
          {
            "name": "maxRows",
            "type": "number",
            "required": false,
            "description": "Growth cap in text rows before the textarea scrolls internally. Defaults to 12 in a chat composer, or 3 in the mini composer.",
            "defaultValue": "inline === true ? 3 : 12"
          },
          {
            "name": "aiGlow",
            "type": "boolean | \"streaming\"",
            "required": false,
            "description": "AiButton's slowly rotating gradient ring and glow on the shell, the\nsystem's \"a model is at work here\" signal. `'streaming'`, the default,\nlights it only while `streaming` is true and keeps the plain selected\nborder on focus, so the ring means the agent is working and nothing\nelse, and a resting composer never competes with a reply's live status.\n`true` also lights it whenever the field is focused, in place of the\nselected border. `false` never lights it.",
            "defaultValue": "'streaming'"
          },
          {
            "name": "glass",
            "type": "boolean",
            "required": false,
            "description": "Draws the shell as glass: the translucent glass fill over a backdrop\nblur, for a composer standing on an image or a shader rather than a\nplain page, so what is behind shows through softened. The AI glow's\nhalo, drawn to sit behind an opaque shell, stands down; its ring stays.\nOff by default.",
            "defaultValue": "false"
          },
          {
            "name": "context",
            "type": "ReactNode",
            "required": false,
            "description": "Contextual note rendered as a full-width, non-interactive chip — the\n\"what the model is looking at\" line a chat host pins over the message\n(\"Looking at “Page name”\"). `contextPlacement` decides where it sits.\nOne line: a note too long for the shell truncates with an ellipsis.\nComposer owns the chip's chrome; the caller passes the text."
          },
          {
            "name": "contextPlacement",
            "type": "\"inside\" | \"above\"",
            "required": false,
            "description": "Where the `context` chip sits. `inside` (the default) pins it at the very\ntop of the shell, above any attachments. `above` lifts it out of the\nshell into its own bar a small gap above it, so it reads as what the\nmodel can see rather than part of the message being typed. Either way\nits icon starts on the shell's text rail, and a click on it focuses the\ntextarea.",
            "values": [
              "above",
              "inside"
            ],
            "defaultValue": "'inside'"
          },
          {
            "name": "contextIcon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon at the left of the context chip — Material Symbol name (string,\ne.g. `visibility`, `article`) or custom element (ReactNode). Decorative\nand hidden from assistive technology — the chip's text carries the\nmeaning. None by default, matching the ai set's icon-free-unless-asked\nconvention."
          },
          {
            "name": "onContextClear",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the context chip's clear button, which appears only when this\nis set: for a host whose note follows something the reader focused (a\nselection, a highlighted passage) and can go back to the page as a whole."
          },
          {
            "name": "contextClearLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the context chip's clear button. Defaults to \"Clear context\".",
            "defaultValue": "'Clear context'"
          },
          {
            "name": "files",
            "type": "AttachmentItem[]",
            "required": false,
            "description": "The files queued on this message, drawn as a scrolling row of square\ntiles above the textarea. Controlled by the caller: Composer draws the\nlist and reports what was added or removed, and never stores a file.\n`useAttachments` is the usual owner.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "onFilesSelected",
            "type": "((files: File[]) => void)",
            "required": false,
            "description": "Fires with the files a person picked, pasted or dropped. Providing it\narms all three: the attach button and its picker, file paste in the\ntextarea, and drop on the shell."
          },
          {
            "name": "onFileRemove",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the id of the file whose remove button was pressed. Its presence renders the buttons."
          },
          {
            "name": "onFileClick",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Fires with a queued file when its tile is pressed. Its presence makes the tiles buttons.",
            "typeRefs": [
              "AttachmentItem"
            ]
          },
          {
            "name": "accept",
            "type": "string",
            "required": false,
            "description": "File types the picker offers, in the native `accept` syntax."
          },
          {
            "name": "multiple",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker allows several files at once.",
            "defaultValue": "true"
          },
          {
            "name": "attachButton",
            "type": "boolean",
            "required": false,
            "description": "Whether the built-in attach button shows when `onFilesSelected` is set.",
            "defaultValue": "true"
          },
          {
            "name": "pasteThreshold",
            "type": "number",
            "required": false,
            "description": "Pasted text at least this many characters long becomes an attachment\ninstead of landing in the textarea. Off unless set, and inert without\n`onPasteAsAttachment`."
          },
          {
            "name": "onPasteAsAttachment",
            "type": "((text: string) => void)",
            "required": false,
            "description": "Receives pasted text that met `pasteThreshold`."
          },
          {
            "name": "attachLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the attach button.",
            "defaultValue": "'Attach files'"
          },
          {
            "name": "dropLabel",
            "type": "string",
            "required": false,
            "description": "Text shown on the shell while files are dragged over it.",
            "defaultValue": "'Drop files to attach'"
          },
          {
            "name": "filesLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the list of queued files.",
            "defaultValue": "'Attachments'"
          },
          {
            "name": "attachmentTileLabels",
            "type": "(Pick<AttachmentTileProps, \"uploadingLabel\" | \"errorLabel\" | \"unavailableLabel\" | \"progressLabel\"> & { removeLabel?: ((name: string) => string); })",
            "required": false,
            "description": "The words each queued file's tile writes, merged over the tile's English\ndefaults: its status lines (\"Uploading…\", \"Upload failed\", \"Unavailable\"),\nits progress spinner's name, and its remove button's name, which is given\nthe file name and defaults to \"Remove\" followed by it.",
            "typeRefs": [
              "AttachmentTileProps"
            ]
          },
          {
            "name": "formatFileAnnouncement",
            "type": "((change: { type: \"failed\" | \"added\" | \"removed\"; names: string[]; }) => string)",
            "required": false,
            "description": "Builds the sentence announced to assistive technology when files join\nthe queue, leave it, or fail.",
            "defaultValue": "({\n  type,\n  names,\n}: {\n  type: 'added' | 'removed' | 'failed';\n  names: string[];\n}) => {\n  const list = names.join(', ');\n  if (type === 'added') return `Attached ${list}`;\n  if (type === 'removed') return `Removed ${list}`;\n  return `Could not attach ${list}`;\n}"
          },
          {
            "name": "attachments",
            "type": "ReactNode",
            "required": false,
            "description": "Free-form row rendered above the textarea, after any `files`.",
            "deprecated": "Use `files` with `onFilesSelected` and `onFileRemove`, which draw the queue as tiles."
          },
          {
            "name": "mentions",
            "type": "MentionSource[]",
            "required": false,
            "description": "What a person can reference while typing, one source per trigger\ncharacter: `@` for entities, `/` for skills. Typing a trigger at the\nstart of a word opens a menu of that source's items, filtered as the\nword grows. Arrows move through it, Enter or Tab writes the choice into\nthe text, Escape closes it. A mention is drawn in the tag colour\nwherever its exact name stands in the text; the value stays a plain\nstring.",
            "typeRefs": [
              "MentionSource"
            ]
          },
          {
            "name": "onMentionSelect",
            "type": "((item: MentionItem, trigger: string) => void)",
            "required": false,
            "description": "Fires with the item a person chose from the mention menu, and the trigger that opened it.",
            "typeRefs": [
              "MentionItem"
            ]
          },
          {
            "name": "mentionPlacement",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "Which side of the trigger's line the mention menu opens on: `top` lays\nit over the text above, `bottom` over the text below. `top` suits a\ncomposer at the foot of a view.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "formatMentionAnnouncement",
            "type": "((count: number) => string)",
            "required": false,
            "description": "Builds the sentence announced to assistive technology when the mention menu opens or its matches change.",
            "defaultValue": "(count: number) =>\n  count === 1 ? '1 suggestion' : `${count} suggestions`"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Leading actions on the left of the action bar, after the attach button (a model picker)."
          },
          {
            "name": "trailingActions",
            "type": "ReactNode",
            "required": false,
            "description": "Trailing actions on the right of the action bar, just before the send\nbutton (dictation, voice mode)."
          },
          {
            "name": "sendLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the send button.",
            "defaultValue": "'Send message'"
          },
          {
            "name": "stopLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the stop button.",
            "defaultValue": "'Stop generating'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale file sizes are written in, such as `de-DE` (`1,5 MB`). Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the shell, not the <textarea>.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ContactCard",
    "label": "Contact card",
    "slug": "contact-card",
    "category": "data-display",
    "description": "Linked contact method with icon, label, and value.",
    "client": true,
    "importPath": "rift-ds/components/ContactCard/ContactCard",
    "barrel": "main",
    "exports": [
      {
        "component": "ContactCard",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "Primary label — e.g. \"Email\""
          },
          {
            "name": "value",
            "type": "string",
            "required": true,
            "description": "Visible value or description — e.g. \"hello@example.com\""
          },
          {
            "name": "href",
            "type": "string",
            "required": true,
            "description": "Link destination"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon used when no logo is set — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "logo",
            "type": "string",
            "required": false,
            "description": "Path to a logo image — preferred over icon when both are provided"
          },
          {
            "name": "external",
            "type": "boolean",
            "required": false,
            "description": "Opens link in a new tab and shows open_in_new indicator",
            "defaultValue": "false"
          },
          {
            "name": "copyable",
            "type": "boolean",
            "required": false,
            "description": "Renders a copy button beside the trailing icon. Pressing it calls\n`onCopy(value)`; ContactCard never writes to the clipboard itself.",
            "defaultValue": "false"
          },
          {
            "name": "onCopy",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the card's value when the copy control is pressed: the copy\nbutton, or the whole card when `copyOnClick` is set. ContactCard does not\ntouch the clipboard, so write the value there in this handler.\nNote: this replaces the native `onCopy` clipboard-event handler, which\nContactCard does not expose."
          },
          {
            "name": "copyOnClick",
            "type": "boolean",
            "required": false,
            "description": "Renders the whole card as a button that calls `onCopy(value)` on click,\nwith no navigation. The copying itself is the `onCopy` handler's job.",
            "defaultValue": "false"
          },
          {
            "name": "copyLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the copy control: the copy button, or the whole card\nwhen `copyOnClick` is set. Defaults to \"Copy <value>\", and to\n\"Copy <value> to clipboard\" on a `copyOnClick` card; both defaults assume\nyour `onCopy` writes the value to the clipboard."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ContextMenu",
    "label": "Context menu",
    "slug": "context-menu",
    "category": "overlays",
    "description": "Right-click menu at the pointer with groups, sub-menus, and shortcut hints.",
    "client": true,
    "importPath": "rift-ds/components/ContextMenu/ContextMenu",
    "barrel": "main",
    "exports": [
      {
        "component": "ContextMenu",
        "props": [
          {
            "name": "items",
            "type": "DropdownMenuEntry[]",
            "required": true,
            "description": "Menu entries — DropdownMenu's model (items, groups, separators). A context menu draws an item's label, icon, shortcut, selected and destructive states; it does not draw `description` or `checked`, and `closeOnSelect` is not read.",
            "typeRefs": [
              "DropdownMenuEntry"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the menu. A native `aria-label` wins when both are passed, and names the menu rather than the wrapper.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend an item's `keys` is written with, such as `{ ctrl: 'Strg' }` for a German keyboard.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The right-clickable area the menu is attached to"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ContributionGraph",
    "label": "Contribution graph",
    "slug": "contribution-graph",
    "category": "charts",
    "description": "A year of activity, one cell per day.",
    "client": false,
    "importPath": "rift-ds/components/ContributionGraph/ContributionGraph",
    "barrel": "main",
    "exports": [
      {
        "component": "ContributionGraph",
        "props": [
          {
            "name": "days",
            "type": "ContributionDay[]",
            "required": true,
            "description": "One entry per day. Each is drawn on its own weekday's row, so a day left out is an empty cell.",
            "typeRefs": [
              "ContributionDay"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header.\nNote: this replaces the native `title` tooltip attribute, which the graph does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "caption",
            "type": "string",
            "required": false,
            "description": "Summary line shown under the grid, e.g. \"496 contributions in the last year\""
          },
          {
            "name": "fill",
            "type": "boolean",
            "required": false,
            "description": "Whether the week columns stretch to fill the graph's width. Defaults to\n`true`. Set `false` to keep every column at the base cell size, so a short\nrun of weeks draws small squares at the start of its box instead of large ones.",
            "defaultValue": "true"
          },
          {
            "name": "showMonthLabels",
            "type": "boolean",
            "required": false,
            "description": "Show month labels above the grid",
            "defaultValue": "true"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show the Less → More legend under the grid",
            "defaultValue": "true"
          },
          {
            "name": "gridLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the grid of day cells, which renders as one image. Falls back to `caption`, then to \"Contribution activity\"."
          },
          {
            "name": "lessLabel",
            "type": "string",
            "required": false,
            "description": "The legend's low-end word. Defaults to \"Less\".",
            "defaultValue": "'Less'"
          },
          {
            "name": "moreLabel",
            "type": "string",
            "required": false,
            "description": "The legend's high-end word. Defaults to \"More\".",
            "defaultValue": "'More'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the dates are written in: the default month labels\nabove the grid (\"Jan\" to \"Dec\" in `en-US`) and the date in each cell's\ndefault tooltip (\"Jul 8, 2026\"), and the weekday each column starts on. Defaults to `en-US`.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "weekStartsOn",
            "type": "Weekday",
            "required": false,
            "description": "The weekday each column starts on, 0 (Sunday) to 6 (Saturday). Defaults to\nthe first day of the week in `locale`: Sunday in `en-US`, Monday in `de-DE`.",
            "values": [
              "0",
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "typeRefs": [
              "Weekday"
            ]
          },
          {
            "name": "monthLabels",
            "type": "string[]",
            "required": false,
            "description": "The month labels above the grid: twelve entries, January first.\nDefaults to the short month names in `locale` (\"Jan\" to \"Dec\" in\n`en-US`); a list of any other length falls back to the default."
          },
          {
            "name": "cellLabel",
            "type": "((count: number, date: Date) => string)",
            "required": false,
            "description": "A day cell's tooltip, given its count and date. Defaults to \"No\ncontributions\", \"1 contribution\" or \"N contributions\", then \"on\" and the\ndate in `locale`'s short form (e.g. \"Jul 8, 2026\")."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Draws the grid with every day empty, pulsing, while the activity is being fetched: the weeks `days` covers, or half a year when it is empty.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CopyButton",
    "label": "Copy button",
    "slug": "copy-button",
    "category": "actions",
    "description": "A button that puts a value on the clipboard and confirms it, with text or as an icon alone.",
    "client": true,
    "importPath": "rift-ds/components/CopyButton/CopyButton",
    "barrel": "main",
    "exports": [
      {
        "component": "CopyButton",
        "props": [
          {
            "name": "value",
            "type": "string | (() => string)",
            "required": true,
            "description": "The text put on the clipboard, or a function that returns it at the moment of the press (for a value that changes, such as the current URL)."
          },
          {
            "name": "onCopied",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the copied text as it is sent to the clipboard (the write is not awaited), so a host can count copies or announce them."
          },
          {
            "name": "copyText",
            "type": "string",
            "required": false,
            "description": "Visible text before a copy. When `iconOnly`, it is the accessible name and the tooltip instead, unless `copyLabel` is set.",
            "defaultValue": "'Copy'"
          },
          {
            "name": "copyLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name before a copy. Defaults to `copyText`."
          },
          {
            "name": "copiedLabel",
            "type": "string",
            "required": false,
            "description": "Visible text and accessible name for a moment after a copy.",
            "defaultValue": "'Copied'"
          },
          {
            "name": "iconOnly",
            "type": "boolean",
            "required": false,
            "description": "Show only the glyph, with the label in a tooltip, as an IconButton.",
            "defaultValue": "false"
          },
          {
            "name": "tooltipPosition",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Where the icon-only form's tooltip sits, as on IconButton.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "variant",
            "type": "\"secondary\" | \"tertiary\"",
            "required": false,
            "description": "Visual emphasis, as on Button.",
            "values": [
              "secondary",
              "tertiary"
            ],
            "defaultValue": "'tertiary'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "Colour, as on Button: `neutral` draws the secondary outline in the neutral greys rather than the action colour, for a utility control such as a page's \"Copy link\".",
            "values": [
              "default",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Control size, as on Button.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'compact'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Disable the button.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "CurrencyInput",
    "label": "Currency input",
    "slug": "currency-input",
    "category": "forms",
    "description": "An amount of money as a decimal string, read in the locale's marks and grouped once the field is left.",
    "client": true,
    "importPath": "rift-ds/components/CurrencyInput/CurrencyInput",
    "barrel": "main",
    "exports": [
      {
        "component": "CurrencyInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text above the field."
          },
          {
            "name": "value",
            "type": "string | null",
            "required": false,
            "description": "The amount as a decimal string (`\"1234.50\"`), or `null` for none (controlled). An empty string, as a form library holds it, reads as none too. Pair with `onValueChange`.",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "defaultValue",
            "type": "string | null",
            "required": false,
            "description": "The amount the field starts with (uncontrolled).",
            "defaultValue": "null",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "onValueChange",
            "type": "((value: string | null) => void)",
            "required": false,
            "description": "Called with the amount as a normalised decimal string as the reader types, or `null` while the field holds no number. Fires alongside the native `onChange`.",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "currency",
            "type": "string",
            "required": false,
            "description": "The ISO 4217 code of the currency, such as `USD`, `EUR` or `JPY`. Defaults to `USD`.",
            "defaultValue": "'USD'"
          },
          {
            "name": "currencyDisplay",
            "type": "\"symbol\" | \"code\" | \"none\"",
            "required": false,
            "description": "How the currency shows inside the field: its symbol, its code, or nothing (when the label already says it). The side it sits on follows the locale.",
            "values": [
              "code",
              "none",
              "symbol"
            ],
            "defaultValue": "'symbol'"
          },
          {
            "name": "fractionDigits",
            "type": "number",
            "required": false,
            "description": "Digits after the point. Defaults to the currency's own: 0 for JPY, 2 for USD, 3 for KWD."
          },
          {
            "name": "allowNegative",
            "type": "boolean",
            "required": false,
            "description": "Accept a negative amount (a refund, an adjustment). Defaults to false.",
            "defaultValue": "false"
          },
          {
            "name": "min",
            "type": "string",
            "required": false,
            "description": "The smallest amount, as a decimal string. A value below it is raised to it when the field loses focus.",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "max",
            "type": "string",
            "required": false,
            "description": "The largest amount, as a decimal string. A value above it is lowered to it when the field loses focus.",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "step",
            "type": "string",
            "required": false,
            "description": "How much the Up and Down arrow keys add or take away, as a decimal string. Defaults to `\"1\"`.",
            "defaultValue": "'1'",
            "typeRefs": [
              "DecimalString"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the amount is read and written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text below the field."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message under the field; setting it marks the field invalid."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state without a message of its own."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "The form field name. The form receives the normalised decimal string through a hidden input, never the formatted text."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the wrapper.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DataTable",
    "label": "Data table",
    "slug": "data-table",
    "category": "data-display",
    "description": "The wired table: typed columns, sorting, filters, editing, grouping with totals, row details, saved views, thousands of rows, and rows from a server.",
    "client": true,
    "importPath": "rift-ds/components/DataTable/DataTable",
    "barrel": "main",
    "exports": [
      {
        "component": "DataTable",
        "props": [
          {
            "name": "columns",
            "type": "DataTableColumn<R>[]",
            "required": true,
            "description": "Column definitions.",
            "typeRefs": [
              "DataTableColumn"
            ]
          },
          {
            "name": "rows",
            "type": "R[]",
            "required": true,
            "description": "Row data, as raw values the table can sort and search."
          },
          {
            "name": "pageSize",
            "type": "number",
            "required": false,
            "description": "Rows per page, for controlled use (or as a fixed setting). Setting this or `defaultPageSize` turns on the built-in pagination."
          },
          {
            "name": "defaultPageSize",
            "type": "number",
            "required": false,
            "description": "Rows per page to start with, for uncontrolled use; `pageSizeOptions` then lets the reader change it."
          },
          {
            "name": "onPageSizeChange",
            "type": "((pageSize: number) => void)",
            "required": false,
            "description": "Fires with the new page size when the reader picks one from `pageSizeOptions`."
          },
          {
            "name": "pageSizeOptions",
            "type": "number[]",
            "required": false,
            "description": "The page sizes the footer offers in a Rows per page picker. Leave unset for no picker."
          },
          {
            "name": "page",
            "type": "number",
            "required": false,
            "description": "The current page, counting from 1, for controlled use. Pair with `onPageChange`. A page past the last shows the last, and one below 1 shows the first."
          },
          {
            "name": "defaultPage",
            "type": "number",
            "required": false,
            "description": "The page to start on, counting from 1, for uncontrolled use."
          },
          {
            "name": "onPageChange",
            "type": "((page: number) => void)",
            "required": false,
            "description": "Fires with the new page, counting from 1: from the pager, and back to 1 when a search, filter, sort or page size change starts over."
          },
          {
            "name": "pageSizeLabel",
            "type": "string",
            "required": false,
            "description": "The page size picker's label. Defaults to \"Rows per page\".",
            "defaultValue": "'Rows per page'"
          },
          {
            "name": "phoneLayout",
            "type": "\"scroll\" | \"stack\"",
            "required": false,
            "description": "How the table reads when it is narrower than a phone (its own width,\nunder `BREAKPOINT_PHONE_PX`, so a table in a narrow panel counts):\n`scroll` keeps the rows and scrolls sideways with the row header\npinned; `stack` draws each row as a card, its row header as the title\nand every other column as a label and value pair. Defaults to `scroll`.",
            "values": [
              "scroll",
              "stack"
            ],
            "defaultValue": "'scroll'"
          },
          {
            "name": "selectable",
            "type": "boolean",
            "required": false,
            "description": "Adds a checkbox column with a select-all header.",
            "defaultValue": "false"
          },
          {
            "name": "selectedIds",
            "type": "string[]",
            "required": false,
            "description": "Selected row ids for controlled use. Pair with `onSelectionChange`."
          },
          {
            "name": "defaultSelectedIds",
            "type": "string[]",
            "required": false,
            "description": "Initially selected row ids for uncontrolled use."
          },
          {
            "name": "onSelectionChange",
            "type": "((ids: string[]) => void)",
            "required": false,
            "description": "Fires with the full list of selected row ids after every change."
          },
          {
            "name": "sort",
            "type": "DataTableSort | null",
            "required": false,
            "description": "Sort state for controlled use. Pair with `onSortChange`; `null` means unsorted.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "defaultSort",
            "type": "DataTableSort",
            "required": false,
            "description": "Initial sort state for uncontrolled use.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "onSortChange",
            "type": "((sort: DataTableSort | null) => void)",
            "required": false,
            "description": "Fires with the new sort state — `null` when a third click clears the sort.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "sorts",
            "type": "DataTableSort[]",
            "required": false,
            "description": "Every sort, first sort first, for controlled use: the several-column form of `sort`, and wins over it when both are given. Pair with `onSortsChange`.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "defaultSorts",
            "type": "DataTableSort[]",
            "required": false,
            "description": "Initial sorts for uncontrolled use.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "onSortsChange",
            "type": "((sorts: DataTableSort[]) => void)",
            "required": false,
            "description": "Fires with every sort after one changes, first sort first. `onSortChange` fires too, with the first or `null`.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The link component a `link` column's cells and `rowHref` render through, so the app's router handles them. Defaults to the nearest `LinkProvider`'s, else a plain anchor.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "rowHref",
            "type": "((row: R) => string)",
            "required": false,
            "description": "Makes each row a link to the address it returns. The row header's content\n(the `rowHeader` column, else the first column shown) becomes the link,\nso a keyboard and a screen reader reach it as one, and a click anywhere\nelse on the row follows it, except on the row's own controls or while\ntext is being selected. A row it returns `undefined` for stays plain. A\nrow header's `render` should not draw a link of its own alongside it."
          },
          {
            "name": "onRowClick",
            "type": "((row: R) => void)",
            "required": false,
            "description": "Makes each row open something in place (a drawer, a dialog) instead of\nnavigating: the row header's content becomes a button that calls it, and\na click anywhere else on the row presses that button, except on the\nrow's own controls. `rowHref` wins on a row both give an action."
          },
          {
            "name": "virtualize",
            "type": "boolean | \"auto\"",
            "required": false,
            "description": "Draws only the rows in view, so a table of thousands scrolls as\nsmoothly as one of ten. `auto` (the default) does it for an unpaged,\nungrouped table of more than 200 rows; `true` always; `false` never.\nA virtualised table scrolls inside its frame (`maxHeight`, 640px when\nunset), keeps its header in view, and still sends its first screen of\nrows in the server's HTML.",
            "defaultValue": "'auto'"
          },
          {
            "name": "onLoadMore",
            "type": "(() => void)",
            "required": false,
            "description": "Called when the reader scrolls near the end of the rows while `hasMore` is set, to fetch the next batch. Called once per batch: append the rows and it can fire again."
          },
          {
            "name": "hasMore",
            "type": "boolean",
            "required": false,
            "description": "Whether more rows can be fetched: shows a loading row at the end and calls `onLoadMore` as it comes into view.",
            "defaultValue": "false"
          },
          {
            "name": "manual",
            "type": "boolean",
            "required": false,
            "description": "Hands sorting, filtering, search and paging to the host, for a table\nwhose rows live on a server. The table stops doing them itself and\nreports every change through its pairs (`onSortsChange`,\n`onFiltersChange`, `onSearchChange`, `onPageChange`,\n`onPageSizeChange`); pass back `rows` already sorted, filtered and\npaged. Totals, grouping and Select all work over the rows given, and\nSelect all N from a TableToolbar selects every match as a query.",
            "defaultValue": "false"
          },
          {
            "name": "rowCount",
            "type": "number",
            "required": false,
            "description": "Every row that matches on the server, in `manual` mode: drives the pager, the result count and Select all N. Defaults to the rows given."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Whether rows are being fetched. With no rows yet the body shows skeleton rows; with rows on screen they stay, dimmed and inert, under a thin progress line, so the table never blanks.",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. With no rows it replaces the body with an error state and the footer's count and paging are left out; over rows already on screen it shows as a Banner above them. Pair with `onRetry`."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "loadLabels",
            "type": "Partial<DataTableLoadLabels>",
            "required": false,
            "description": "The words of loading and failed loads, merged over their English defaults: the skeleton rows' name, the loading row, a failed load's title and its retry button.",
            "typeRefs": [
              "DataTableLoadLabels"
            ]
          },
          {
            "name": "renderDetail",
            "type": "((row: R) => ReactNode)",
            "required": false,
            "description": "Renders a row's details: adds a chevron column, and an opened row shows this beneath it, across the table's width. Rendered only once opened."
          },
          {
            "name": "expandedIds",
            "type": "string[]",
            "required": false,
            "description": "The ids of the rows whose details are open, for controlled use. Pair with `onExpandedIdsChange`."
          },
          {
            "name": "defaultExpandedIds",
            "type": "string[]",
            "required": false,
            "description": "The rows open to begin with, for uncontrolled use."
          },
          {
            "name": "onExpandedIdsChange",
            "type": "((ids: string[]) => void)",
            "required": false,
            "description": "Fires with the open rows' ids after one opens or closes."
          },
          {
            "name": "expandMode",
            "type": "\"multiple\" | \"single\"",
            "required": false,
            "description": "Whether several rows' details can be open at once (`multiple`, the default) or opening one closes the rest (`single`).",
            "values": [
              "multiple",
              "single"
            ],
            "defaultValue": "'multiple'"
          },
          {
            "name": "onViewChange",
            "type": "((view: TableView) => void)",
            "required": false,
            "description": "Fires with the table's setup as a view whenever any part of it changes, so a host can keep the reader's last view.",
            "typeRefs": [
              "DataTableView"
            ]
          },
          {
            "name": "view",
            "type": "TableView",
            "required": false,
            "description": "The whole setup in one value (sorts, filters, search, grouping, hidden and\nordered columns, pins, widths, density, page size), for controlled use:\nwhenever it changes the table shows it, so one piece of state outside the\ntable, a chat's card or a saved link, can set every part at once. A part it\nleaves out falls back to the table's opening setup. Pair with\n`onViewChange`, and hand back what it reports, so the reader's own changes\nstay.",
            "typeRefs": [
              "DataTableView"
            ]
          },
          {
            "name": "defaultView",
            "type": "TableView",
            "required": false,
            "description": "The setup to start with, for uncontrolled use: the table's first render, the server's HTML too, is already this view.",
            "typeRefs": [
              "DataTableView"
            ]
          },
          {
            "name": "grouping",
            "type": "string[]",
            "required": false,
            "description": "The column keys the rows are grouped by, for controlled use; this milestone draws the first. Pair with `onGroupingChange`."
          },
          {
            "name": "defaultGrouping",
            "type": "string[]",
            "required": false,
            "description": "The grouping to start with, for uncontrolled use."
          },
          {
            "name": "onGroupingChange",
            "type": "((grouping: string[]) => void)",
            "required": false,
            "description": "Fires with the new grouping, from a header menu or a TableToolbar."
          },
          {
            "name": "totalsRow",
            "type": "boolean",
            "required": false,
            "description": "Adds a totals row to the table's foot, sticky at its bottom edge: each cell a menu picking its calculation over every matching row.",
            "defaultValue": "false"
          },
          {
            "name": "totals",
            "type": "Record<string, Total>",
            "required": false,
            "description": "Each column's footer calculation, by key, for controlled use. A column left out shows its `aggregate`, or nothing. Pair with `onTotalsChange`.",
            "typeRefs": [
              "DataTableTotal"
            ]
          },
          {
            "name": "defaultTotals",
            "type": "Record<string, Total>",
            "required": false,
            "description": "The footer calculations to start with, for uncontrolled use.",
            "typeRefs": [
              "DataTableTotal"
            ]
          },
          {
            "name": "onTotalsChange",
            "type": "((totals: Record<string, Total>) => void)",
            "required": false,
            "description": "Fires with every footer calculation after one is picked.",
            "typeRefs": [
              "DataTableTotal"
            ]
          },
          {
            "name": "multiSort",
            "type": "boolean",
            "required": false,
            "description": "Lets the table sort by several columns: Shift-click a header, or pick Add to sort from its menu, to add the column after the current sorts. Each sorted header shows its rank while more than one sorts.",
            "defaultValue": "false"
          },
          {
            "name": "searchable",
            "type": "boolean",
            "required": false,
            "description": "Shows the built-in search field, matching against every column's raw value.",
            "defaultValue": "false"
          },
          {
            "name": "searchPlaceholder",
            "type": "string",
            "required": false,
            "description": "Placeholder for the search field.",
            "defaultValue": "'Search'"
          },
          {
            "name": "toolbar",
            "type": "ReactNode",
            "required": false,
            "description": "The table's own control bar, drawn in the frame's head beside the\nsearch field. Pass `<TableToolbar />` for the standard one (search,\nfilters as chips, the Columns panel, the density switch and the result\ncount, reading and setting this table's state with no props), so the\ncontrols sit in the table rather than in a row above it; any other node\nis a slot for controls of your own."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The table's density, and the controls' with it: `default` rows with the\nsearch field and pager at the default row-control height, `compact` rows\nwith both at the compact one. Controls inside the rows (checkboxes, grips,\nmenu and action buttons) stay compact at either density, so a row's\nheight is its text's. Defaults to `default`. Unlike a static size, it is\nstate the reader can change from a TableToolbar's density switch: passing\nit controls that state, paired with `defaultSize` and `onSizeChange`.",
            "values": [
              "compact",
              "default"
            ]
          },
          {
            "name": "striped",
            "type": "boolean",
            "required": false,
            "description": "Alternating row backgrounds, passed through to the underlying Table.",
            "defaultValue": "false"
          },
          {
            "name": "caption",
            "type": "string",
            "required": false,
            "description": "Accessible caption for the underlying table (visually hidden)."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when no rows match — defaults to a built-in empty state."
          },
          {
            "name": "selectAllLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the select-all checkbox in the header, shown with `selectable`.",
            "defaultValue": "'Select all rows on this page'"
          },
          {
            "name": "selectRowLabel",
            "type": "((row: R) => string)",
            "required": false,
            "description": "Accessible name of a row's checkbox, given the row. Defaults to \"Select\"\nfollowed by the value of the `rowHeader` column (else the first column),\nand to \"Select row\" with the id only when that value is empty.",
            "defaultValue": "(row: R) => {\n    const nameKey = (columnsProp.find((col) => col.rowHeader) ?? columnsProp[0])?.key;\n    const name = nameKey === undefined ? undefined : row.values[nameKey];\n    return name == null || name === '' ? `Select row ${row.id}` : `Select ${name}`;\n  }"
          },
          {
            "name": "sortLabel",
            "type": "((header: string, direction: \"desc\" | \"asc\" | null) => string)",
            "required": false,
            "description": "Accessible name of a sortable header's button, given the column's header\ntext (its `key` when the header is not a string) and its current sort\ndirection, `null` when unsorted. Defaults to the header text alone: the\nsort state is the header's `aria-sort`, so naming it here too would read\nit twice.",
            "defaultValue": "(header: string) => header",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "sortAnnouncement",
            "type": "((header: string, direction: \"desc\" | \"asc\" | null) => string)",
            "required": false,
            "description": "Announced when the sort changes, given the header text and the new direction, `null` when cleared. Defaults to \"Sorted by Name, ascending\" or \"Sort cleared\".",
            "defaultValue": "(header: string, direction: DataTableSort['direction'] | null) =>\n    direction === null ? 'Sort cleared' : `Sorted by ${header}, ${direction === 'asc' ? 'ascending' : 'descending'}`",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "sortRankLabel",
            "type": "((name: string, rank: number, direction: \"desc\" | \"asc\") => string)",
            "required": false,
            "description": "With several sorts, names a header's sort button after the first: given the `sortLabel` name, its rank and its direction. Defaults to \"Owner, sort 2, ascending\". The first sort's header carries `aria-sort` instead.",
            "defaultValue": "(name: string, rank: number, direction: DataTableSort['direction']) =>\n    `${name}, sort ${rank}, ${direction === 'asc' ? 'ascending' : 'descending'}`",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "pageAnnouncement",
            "type": "((page: number, pageCount: number, first: number, last: number, total: number) => string)",
            "required": false,
            "description": "Announced when the page changes, given the page, the page count, the first and last row shown and the total. Defaults to \"Page 2 of 7, rows 21 to 40 of 140\".",
            "defaultValue": "(page: number, pageCount: number, first: number, last: number, total: number) =>\n    `Page ${page} of ${pageCount}, rows ${first} to ${last} of ${total}`"
          },
          {
            "name": "resultsLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "Footer count of the rows that match, given the count. Defaults to \"1 result\" or \"N results\".",
            "defaultValue": "(count: number) => `${count} result${count === 1 ? '' : 's'}`"
          },
          {
            "name": "selectedLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "Footer count shown instead of the results while rows are selected, given the count. Defaults to \"N selected\".",
            "defaultValue": "(count: number) => `${count} selected`"
          },
          {
            "name": "paginationLabels",
            "type": "Pick<PaginationProps, \"aria-label\" | \"previousLabel\" | \"nextLabel\" | \"pageLabel\" | \"readoutLabel\">",
            "required": false,
            "description": "The built-in pager's words, merged over its English defaults: the arrows'\nnames (\"Previous page\", \"Next page\"), the readout (\"Page 2 of 4\") and the\nlandmark's name (\"Pagination\"). The pager follows the table's `size`:\nnumbered pages at the default size (named by `pageLabel`), a \"Page X of Y\"\nreadout when compact (`readoutLabel`).",
            "typeRefs": [
              "PaginationProps"
            ]
          },
          {
            "name": "emptyStateLabels",
            "type": "Partial<Pick<EmptyStateProps, \"title\" | \"description\">>",
            "required": false,
            "description": "The built-in empty state's words, merged over its English defaults\n(\"No matching rows\", \"Adjust the search or filters and try again.\").\nIgnored when `emptyState` replaces the whole node.",
            "typeRefs": [
              "EmptyStateProps"
            ]
          },
          {
            "name": "resizableColumns",
            "type": "boolean",
            "required": false,
            "description": "Lets every column be resized by dragging its header's edge, double-clicking it to fit, or Alt+Left and Alt+Right on a focused header. A column's own `resizable` wins.",
            "defaultValue": "false"
          },
          {
            "name": "reorderableColumns",
            "type": "boolean",
            "required": false,
            "description": "Lets every column be moved by dragging its header, from its menu, or Ctrl+Shift+Left and Ctrl+Shift+Right on a focused header. A column's own `reorderable` wins.",
            "defaultValue": "false"
          },
          {
            "name": "columnMenu",
            "type": "boolean",
            "required": false,
            "description": "Adds a menu to every header: sort, pin, move, hide, fit and reset, as each column allows. Opened from the header's options button, Alt+Down, Shift+F10 or a right-click.",
            "defaultValue": "false"
          },
          {
            "name": "reorderableRows",
            "type": "boolean",
            "required": false,
            "description": "Adds a grip at each row's start to drag it up or down, or move it with Alt+Up and Alt+Down. Off while a sort is active, since the sort owns the order.",
            "defaultValue": "false"
          },
          {
            "name": "stickyHeader",
            "type": "boolean",
            "required": false,
            "description": "Keeps the header in view while the body scrolls. Takes effect with `maxHeight`, inside the table's own scroll frame.",
            "defaultValue": "false"
          },
          {
            "name": "maxHeight",
            "type": "string | number",
            "required": false,
            "description": "The table's tallest height before its body scrolls inside its frame (any CSS length, or pixels)."
          },
          {
            "name": "navigation",
            "type": "\"table\" | \"grid\"",
            "required": false,
            "description": "How the keyboard moves through the table. `table` keeps every control in\nthe Tab order, as a reading table does; `grid` makes the table one Tab\nstop with arrow-key focus across its cells. Defaults to `grid` when any\ncolumn or row control is on, else `table`.",
            "values": [
              "grid",
              "table"
            ]
          },
          {
            "name": "columnWidths",
            "type": "Record<string, number>",
            "required": false,
            "description": "Column widths in pixels, by key, for controlled use. Fires `onColumnWidthsChange` once per resize, on release."
          },
          {
            "name": "defaultColumnWidths",
            "type": "Record<string, number>",
            "required": false,
            "description": "Starting column widths in pixels, by key, for uncontrolled use. Columns not listed take their natural width."
          },
          {
            "name": "onColumnWidthsChange",
            "type": "((widths: Record<string, number>) => void)",
            "required": false,
            "description": "Fires with every column's width after a resize, a fit or a reset."
          },
          {
            "name": "columnOrder",
            "type": "string[]",
            "required": false,
            "description": "Column keys in display order, for controlled use. Keys left out keep their declared order after the listed ones."
          },
          {
            "name": "defaultColumnOrder",
            "type": "string[]",
            "required": false,
            "description": "Starting column order, for uncontrolled use."
          },
          {
            "name": "onColumnOrderChange",
            "type": "((order: string[]) => void)",
            "required": false,
            "description": "Fires with the full column order after a move."
          },
          {
            "name": "columnPinning",
            "type": "DataTableColumnPinning",
            "required": false,
            "description": "Columns pinned to each edge, for controlled use.",
            "typeRefs": [
              "DataTableColumnPinning"
            ]
          },
          {
            "name": "defaultColumnPinning",
            "type": "DataTableColumnPinning",
            "required": false,
            "description": "Starting pins, for uncontrolled use; merged with each column's own `pin`.",
            "typeRefs": [
              "DataTableColumnPinning"
            ]
          },
          {
            "name": "onColumnPinningChange",
            "type": "((pinning: DataTableColumnPinning) => void)",
            "required": false,
            "description": "Fires with the pins after a column is pinned or unpinned.",
            "typeRefs": [
              "DataTableColumnPinning"
            ]
          },
          {
            "name": "hiddenColumns",
            "type": "string[]",
            "required": false,
            "description": "Hidden column keys, for controlled use."
          },
          {
            "name": "defaultHiddenColumns",
            "type": "string[]",
            "required": false,
            "description": "Starting hidden keys, for uncontrolled use; merged with each column's `defaultHidden`."
          },
          {
            "name": "onHiddenColumnsChange",
            "type": "((hidden: string[]) => void)",
            "required": false,
            "description": "Fires with every hidden key after a column is hidden or shown."
          },
          {
            "name": "rowOrder",
            "type": "string[]",
            "required": false,
            "description": "Row ids in display order, for controlled use, applied while no sort is active. Rows left out keep their given order after the listed ones."
          },
          {
            "name": "defaultRowOrder",
            "type": "string[]",
            "required": false,
            "description": "Starting row order, for uncontrolled use."
          },
          {
            "name": "onRowOrderChange",
            "type": "((order: string[]) => void)",
            "required": false,
            "description": "Fires with the full row order after a row moves."
          },
          {
            "name": "columnLabels",
            "type": "Partial<DataTableColumnLabels>",
            "required": false,
            "description": "The column and row controls' words, merged over their English defaults.",
            "typeRefs": [
              "DataTableColumnLabels"
            ]
          },
          {
            "name": "columnDividers",
            "type": "boolean",
            "required": false,
            "description": "Draws a vertical line between columns, as well as the lines between rows. A frameless table draws none.",
            "defaultValue": "false"
          },
          {
            "name": "frameless",
            "type": "boolean",
            "required": false,
            "description": "Draws the table with no frame, as Table's `frameless` does: no outline,\nno header band and no column dividers, the first and last columns'\ncontent flush with the page, and a hovered row lifted into a raised\ntile that reaches past the columns. The page needs room for that reach\non both sides (`--padding-400`). Narrower than a phone (the table's own\nwidth, under `BREAKPOINT_PHONE_PX`) it keeps its usual look.",
            "defaultValue": "false"
          },
          {
            "name": "roundMarks",
            "type": "boolean",
            "required": false,
            "description": "Draws every mark in the table (an Avatar, an AvatarGroup, an Icon tile,\na PixelAvatar tile, a logo) as a true circle whatever the theme's radius,\nthrough the shared mark hook, `--ds-mark-radius`, as Table's `roundMarks`\ndoes. A wide picture is not a mark and keeps its corners.",
            "defaultValue": "false"
          },
          {
            "name": "outerControl",
            "type": "boolean",
            "required": false,
            "description": "With `frameless`, hangs the first utility column (the row grip of\n`reorderableRows`, else the checkbox of `selectable`) as the row's outer\ncontrol: inside the tile's start, showing on hover, on keyboard focus,\nwhen checked, or while any row is selected. The page needs 40px of room\non the table's start side for it.",
            "defaultValue": "false"
          },
          {
            "name": "cellText",
            "type": "DataTableCellText",
            "required": false,
            "description": "How every cell's text fits unless its column says otherwise: `wrap` (the default), `nowrap`, `truncate` or `lines-2`.",
            "values": [
              "lines-2",
              "nowrap",
              "truncate",
              "wrap"
            ],
            "defaultValue": "'wrap'",
            "typeRefs": [
              "DataTableCellText"
            ]
          },
          {
            "name": "rowActions",
            "type": "((row: R) => DataTableRowAction[])",
            "required": false,
            "description": "The actions a row offers, in an actions column that sticks to the end edge: inline ones as icon buttons, the rest in a More menu.",
            "typeRefs": [
              "DataTableRowAction"
            ]
          },
          {
            "name": "editMode",
            "type": "\"cell\" | \"row\"",
            "required": false,
            "description": "How editable cells edit: `cell` (the default) edits one cell at a time,\nstarted with Enter, F2, a typed character or a double click; `row` adds an\nEdit button to each row that opens every editable cell of the row at\nonce, with Save and Cancel.",
            "values": [
              "cell",
              "row"
            ],
            "defaultValue": "'cell'"
          },
          {
            "name": "onCellEdit",
            "type": "((edit: DataTableCellEdit<R>) => void | Promise<unknown>)",
            "required": false,
            "description": "Saves one edited cell. Rows stay the record: update them from here. Return\na promise to have the cell show the new value as pending until it\nsettles; a rejection rolls the cell back and announces the failure.",
            "typeRefs": [
              "DataTableCellEdit"
            ]
          },
          {
            "name": "onRowEdit",
            "type": "((edit: DataTableRowEdit<R>) => void | Promise<unknown>)",
            "required": false,
            "description": "Saves one edited row with `editMode=\"row\"`, its changed values together. Without it, each changed cell goes to `onCellEdit`.",
            "typeRefs": [
              "DataTableRowEdit"
            ]
          },
          {
            "name": "filters",
            "type": "Filter[]",
            "required": false,
            "description": "The filters, for controlled use: conditions on columns, joined with AND. Set from the header menus (with `columnMenu`) or a TableToolbar.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "defaultFilters",
            "type": "Filter[]",
            "required": false,
            "description": "Starting filters, for uncontrolled use.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "onFiltersChange",
            "type": "((filters: Filter[]) => void)",
            "required": false,
            "description": "Fires with every filter after one is added, changed or removed.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "search",
            "type": "string",
            "required": false,
            "description": "The search text, for controlled use; the built-in search field and a TableToolbar's both set it."
          },
          {
            "name": "defaultSearch",
            "type": "string",
            "required": false,
            "description": "Starting search text, for uncontrolled use."
          },
          {
            "name": "onSearchChange",
            "type": "((search: string) => void)",
            "required": false,
            "description": "Fires with the search text as it changes."
          },
          {
            "name": "defaultSize",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Starting density, for uncontrolled use when a TableToolbar's density switch sets it; `size` controls it.",
            "values": [
              "compact",
              "default"
            ]
          },
          {
            "name": "onSizeChange",
            "type": "((size: \"default\" | \"compact\") => void)",
            "required": false,
            "description": "Fires when a TableToolbar's density switch changes the density."
          },
          {
            "name": "filterLabels",
            "type": "Partial<FilterLabels>",
            "required": false,
            "description": "The filters' words, merged over their English defaults.",
            "typeRefs": [
              "DataTableFilterLabels"
            ]
          },
          {
            "name": "rowActionsVisibility",
            "type": "\"hover\" | \"always\"",
            "required": false,
            "description": "When the inline actions show: on row hover and focus (the default, and always on a touch screen), or always. The More button shows at rest either way, and a row with only inline actions shows them at rest, so the column never reads as empty.",
            "values": [
              "always",
              "hover"
            ],
            "defaultValue": "'hover'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the table formats and sorts in, such as `de-DE`: every\ntyped column without a `format.locale` of its own, and the order text\nsorts in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DateInput",
    "label": "Date input",
    "slug": "date-input",
    "category": "forms",
    "description": "Date input with native picker, calendar icon, label, and validation states.",
    "client": true,
    "importPath": "rift-ds/components/DateInput/DateInput",
    "barrel": "main",
    "exports": [
      {
        "component": "DateInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Input label text"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current value (YYYY-MM-DD format)"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring."
          },
          {
            "name": "min",
            "type": "string",
            "required": false,
            "description": "Minimum selectable date (YYYY-MM-DD)"
          },
          {
            "name": "max",
            "type": "string",
            "required": false,
            "description": "Maximum selectable date (YYYY-MM-DD)"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries work unmodified."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DatePicker",
    "label": "Date picker",
    "slug": "date-picker",
    "category": "forms",
    "description": "Inline calendar with month navigation, day selection, and today indicator.",
    "client": true,
    "importPath": "rift-ds/components/DatePicker/DatePicker",
    "barrel": "main",
    "exports": [
      {
        "component": "DatePicker",
        "props": [
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Currently selected date (YYYY-MM-DD)"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled",
            "defaultValue": "false"
          },
          {
            "name": "min",
            "type": "string",
            "required": false,
            "description": "Minimum selectable date (YYYY-MM-DD)"
          },
          {
            "name": "max",
            "type": "string",
            "required": false,
            "description": "Maximum selectable date (YYYY-MM-DD)"
          },
          {
            "name": "onDateSelect",
            "type": "((date: string) => void)",
            "required": false,
            "description": "Callback when a date is selected"
          },
          {
            "name": "isDateDisabled",
            "type": "((date: string) => boolean)",
            "required": false,
            "description": "Mark further days unavailable, beyond `min` and `max`: weekends, holidays, booked days. Given each day as a `YYYY-MM-DD` string; focus skips past none of them, but none can be chosen."
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-month button.",
            "defaultValue": "'Previous month'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-month button.",
            "defaultValue": "'Next month'"
          },
          {
            "name": "monthLabel",
            "type": "((month: Date) => string)",
            "required": false,
            "description": "The month heading, given the first day of the month in view: the visible\ntitle, the name of the day grid, and the text announced on navigation.\nDefaults to the month name and the year in `locale` (\"January 2026\" in\n`en-US`)."
          },
          {
            "name": "dayLabel",
            "type": "((date: Date, selected: boolean) => string)",
            "required": false,
            "description": "Accessible name of a day button, given its date and whether it is selected. Defaults to the full date in `locale`, with \", selected\" appended when selected."
          },
          {
            "name": "weekdayLabels",
            "type": "string[]",
            "required": false,
            "description": "The visible weekday column headers: seven entries, Sunday first, laid\nout from `weekStartsOn`. Defaults to the two-letter abbreviations (\"Su\"\nto \"Sa\") in English and the short weekday names in `locale` otherwise,\nor its narrow names where the short ones are whole words (Arabic); a\nlist of any other length falls back to the default."
          },
          {
            "name": "weekdayNames",
            "type": "string[]",
            "required": false,
            "description": "The weekday column headers' accessible names, read in full where the\nvisible header is abbreviated: seven entries, Sunday first. Defaults to\nthe weekday names in `locale` (\"Sunday\" to \"Saturday\" in `en-US`); a\nlist of any other length falls back to the default."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the calendar is written and laid out in, such as\n`de-DE`: the month heading, the weekday names, the spoken dates and the\nfirst day of the week. Defaults to the nearest LocaleProvider's, else\n`en-US`."
          },
          {
            "name": "weekStartsOn",
            "type": "Weekday",
            "required": false,
            "description": "The first column of the grid, 0 (Sunday) to 6 (Saturday). Defaults to\nthe first day of the week in `locale`: Sunday in `en-US`, Monday in\n`de-DE`.",
            "values": [
              "0",
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "typeRefs": [
              "Weekday"
            ]
          },
          {
            "name": "today",
            "type": "string",
            "required": false,
            "description": "The date the calendar treats as today, as `YYYY-MM-DD`: it carries the today ring and\npicks the month shown first when no `value` is set. Pass it to pin today\nfor a demo, a test, a time zone the device is not in, or a server render.\nUnset, today is the device's date, read in the browser only: a server\nrender reads no clock and draws no today ring, and the browser adds it."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Drops the picker's own frame (border, fill, radius and padding), for a\nsurface that already draws one: a Popover, a Panel, a Dialog.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DateRangePicker",
    "label": "Date range picker",
    "slug": "date-range-picker",
    "category": "forms",
    "description": "An inline calendar for choosing a range of days, one or two months wide, with presets.",
    "client": true,
    "importPath": "rift-ds/components/DateRangePicker/DateRangePicker",
    "barrel": "main",
    "exports": [
      {
        "component": "DateRangePicker",
        "props": [
          {
            "name": "value",
            "type": "DateRange",
            "required": false,
            "description": "The chosen range (controlled). Pair with `onValueChange`.",
            "typeRefs": [
              "DateRange"
            ]
          },
          {
            "name": "defaultValue",
            "type": "DateRange",
            "required": false,
            "description": "The range it starts with (uncontrolled).",
            "defaultValue": "{ start: null, end: null }",
            "typeRefs": [
              "DateRange"
            ]
          },
          {
            "name": "onValueChange",
            "type": "((range: DateRange) => void)",
            "required": false,
            "description": "Called with the range as the reader chooses it: once with only `start` after the first day, then with both.",
            "typeRefs": [
              "DateRange"
            ]
          },
          {
            "name": "months",
            "type": "1 | 2",
            "required": false,
            "description": "How many months show side by side, 1 or 2. Two stack when the picker is narrow. Defaults to 2.",
            "values": [
              "1",
              "2"
            ],
            "defaultValue": "2"
          },
          {
            "name": "min",
            "type": "string",
            "required": false,
            "description": "The first day that can be chosen (YYYY-MM-DD)."
          },
          {
            "name": "max",
            "type": "string",
            "required": false,
            "description": "The last day that can be chosen (YYYY-MM-DD)."
          },
          {
            "name": "isDateDisabled",
            "type": "((date: string) => boolean)",
            "required": false,
            "description": "Mark further days unavailable: weekends, holidays, booked nights. Given each day as a `YYYY-MM-DD` string. A range may not span one."
          },
          {
            "name": "minLength",
            "type": "number",
            "required": false,
            "description": "The fewest days a range may hold, counting both ends."
          },
          {
            "name": "maxLength",
            "type": "number",
            "required": false,
            "description": "The most days a range may hold, counting both ends."
          },
          {
            "name": "presets",
            "type": "DateRangePreset[]",
            "required": false,
            "description": "Ranges the reader can pick in one press, shown above the calendar: \"Last 7 days\", \"This quarter\".",
            "typeRefs": [
              "DateRangePreset"
            ]
          },
          {
            "name": "presetsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the presets. Defaults to \"Presets\".",
            "defaultValue": "'Presets'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled",
            "defaultValue": "false"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "The form field name: the form receives `<name>[start]` and `<name>[end]` as `YYYY-MM-DD` through hidden inputs."
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-month button.",
            "defaultValue": "'Previous month'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-month button.",
            "defaultValue": "'Next month'"
          },
          {
            "name": "monthLabel",
            "type": "((month: Date) => string)",
            "required": false,
            "description": "The month heading, given the first day of a month in view. Defaults to the month name and the year in `locale`."
          },
          {
            "name": "dayLabel",
            "type": "((date: Date, position: DateRangePosition) => string)",
            "required": false,
            "description": "A day button's accessible name, given its date and where it sits in the range. Defaults to the full date in `locale`, followed by the matching position label.",
            "typeRefs": [
              "DateRangePosition"
            ]
          },
          {
            "name": "rangeStartLabel",
            "type": "string",
            "required": false,
            "description": "Said after the first day of the range. Defaults to \"start of range\".",
            "defaultValue": "'start of range'"
          },
          {
            "name": "rangeEndLabel",
            "type": "string",
            "required": false,
            "description": "Said after the last day of the range. Defaults to \"end of range\".",
            "defaultValue": "'end of range'"
          },
          {
            "name": "inRangeLabel",
            "type": "string",
            "required": false,
            "description": "Said after a day inside the range. Defaults to \"in range\".",
            "defaultValue": "'in range'"
          },
          {
            "name": "weekdayLabels",
            "type": "string[]",
            "required": false,
            "description": "The visible weekday headers: seven entries, Sunday first. Defaults as in DatePicker."
          },
          {
            "name": "weekdayNames",
            "type": "string[]",
            "required": false,
            "description": "The weekday headers' spoken names: seven entries, Sunday first. Defaults to the weekday names in `locale`."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the calendar is written and laid out in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "weekStartsOn",
            "type": "Weekday",
            "required": false,
            "description": "The first column of the grid, 0 (Sunday) to 6 (Saturday). Defaults to the first day of the week in `locale`.",
            "values": [
              "0",
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "typeRefs": [
              "Weekday"
            ]
          },
          {
            "name": "today",
            "type": "string",
            "required": false,
            "description": "The date the calendar treats as today, as `YYYY-MM-DD`: it carries the today ring and\npicks the month shown first when no range is set. Pass it to pin today\nfor a demo, a test, a time zone the device is not in, or a server render.\nUnset, today is the device's date, read in the browser only: a server\nrender reads no clock and draws no today ring, and the browser adds it."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Drops the picker's own frame (border, fill, radius and padding), for a\nsurface that already draws one: a Popover, a Panel, a Dialog.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Deadline",
    "label": "Deadline",
    "slug": "deadline",
    "category": "data-display",
    "description": "A due date against now that turns from neutral to warning to error as it nears.",
    "client": true,
    "importPath": "rift-ds/components/Deadline/Deadline",
    "barrel": "main",
    "exports": [
      {
        "component": "Deadline",
        "props": [
          {
            "name": "date",
            "type": "DateInput",
            "required": true,
            "description": "The moment it falls due: a Date, an ISO 8601 string or milliseconds since the epoch.",
            "typeRefs": [
              "DateInput"
            ]
          },
          {
            "name": "timeZone",
            "type": "string",
            "required": false,
            "description": "The IANA zone the time is shown in, named after it (\"4:00 PM PST\"), such as `America/Los_Angeles`. Without it the time shows in the reader's own zone."
          },
          {
            "name": "display",
            "type": "\"both\" | \"relative\" | \"absolute\"",
            "required": false,
            "description": "`relative` writes the distance (\"in 2 days\"), `absolute` the date and time, `both` the two together. Defaults to `relative`.",
            "values": [
              "absolute",
              "both",
              "relative"
            ],
            "defaultValue": "'relative'"
          },
          {
            "name": "thresholds",
            "type": "DeadlineThresholds",
            "required": false,
            "description": "How close the deadline must be before it turns to the warning and then the error role.",
            "typeRefs": [
              "DeadlineThresholds"
            ]
          },
          {
            "name": "prefixLabel",
            "type": "string",
            "required": false,
            "description": "The word before the distance: \"Due\", \"Closes\", \"Expires\". Defaults to \"Due\".",
            "defaultValue": "'Due'"
          },
          {
            "name": "overdueLabel",
            "type": "string",
            "required": false,
            "description": "What a deadline that has passed says in place of the distance. Defaults to \"Overdue\".",
            "defaultValue": "'Overdue'"
          },
          {
            "name": "variant",
            "type": "\"text\" | \"badge\"",
            "required": false,
            "description": "`badge` draws the Badge family's tinted pill; `text` writes it inline in the status text colour, for a sentence or a table cell.",
            "values": [
              "badge",
              "text"
            ],
            "defaultValue": "'badge'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "tick",
            "type": "boolean",
            "required": false,
            "description": "Rewrite the distance as time passes, pausing while the page is hidden. Defaults to true; off when `now` is set.",
            "defaultValue": "true"
          },
          {
            "name": "now",
            "type": "DateInput",
            "required": false,
            "description": "The moment to measure from, in place of the clock: for a server render that must match, a test, or a screenshot.",
            "typeRefs": [
              "DateInput"
            ]
          },
          {
            "name": "onStatusChange",
            "type": "((status: DeadlineStatus) => void)",
            "required": false,
            "description": "Called when the deadline moves to a new status as time passes, so a host can react (sort, notify).",
            "typeRefs": [
              "DeadlineStatus"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the distance and the date are written in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DecisionRow",
    "label": "Decision row",
    "slug": "decision-row",
    "category": "data-display",
    "description": "One item waiting on a yes or a no, as a list row that settles to the decision taken, with Undo while it can be reversed.",
    "client": true,
    "importPath": "rift-ds/components/DecisionRow/DecisionRow",
    "barrel": "main",
    "exports": [
      {
        "component": "DecisionRow",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "What is waiting on a decision: who asked and for what. Collides with the native `title` tooltip attribute on purpose: the row shows it."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "A quiet second line: the dates, the amount, the reason given."
          },
          {
            "name": "leading",
            "type": "ReactNode",
            "required": false,
            "description": "A leading mark: an Avatar, a StatusDot, an icon. Decorative unless the element names itself."
          },
          {
            "name": "meta",
            "type": "ReactNode",
            "required": false,
            "description": "A trailing fact before the decision: when it was asked, how long it has waited."
          },
          {
            "name": "status",
            "type": "DecisionRowStatus",
            "required": false,
            "description": "Where the decision stands, for controlled use. Pair with `onStatusChange`. Unset, the row keeps its own, starting at `defaultStatus`.",
            "values": [
              "accepted",
              "declined",
              "pending"
            ],
            "defaultValue": "\"pending\"",
            "typeRefs": [
              "DecisionRowStatus"
            ]
          },
          {
            "name": "defaultStatus",
            "type": "DecisionRowStatus",
            "required": false,
            "description": "Where it stands to begin with, for uncontrolled use.",
            "values": [
              "accepted",
              "declined",
              "pending"
            ],
            "defaultValue": "'pending'",
            "typeRefs": [
              "DecisionRowStatus"
            ]
          },
          {
            "name": "onStatusChange",
            "type": "((status: DecisionRowStatus) => void)",
            "required": false,
            "description": "Fires with the new status when the reader accepts, declines or undoes.",
            "typeRefs": [
              "DecisionRowStatus"
            ]
          },
          {
            "name": "onAccept",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the reader accepts."
          },
          {
            "name": "onDecline",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the reader declines."
          },
          {
            "name": "onUndo",
            "type": "(() => void)",
            "required": false,
            "description": "Offers Undo on a settled row, which returns it to pending and fires this. Leave it unset where a decision cannot be reversed."
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\"",
            "required": false,
            "description": "The accept button's colour: `destructive` for a decision whose yes takes something away (remove a member, delete a draft), as ActionCard's `tone` does for a change.",
            "values": [
              "default",
              "destructive"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "acceptLabel",
            "type": "string",
            "required": false,
            "description": "The accept button's words.",
            "defaultValue": "'Accept'"
          },
          {
            "name": "declineLabel",
            "type": "string",
            "required": false,
            "description": "The decline button's words.",
            "defaultValue": "'Decline'"
          },
          {
            "name": "acceptedLabel",
            "type": "string",
            "required": false,
            "description": "The settled mark's words once accepted.",
            "defaultValue": "'Accepted'"
          },
          {
            "name": "declinedLabel",
            "type": "string",
            "required": false,
            "description": "The settled mark's words once declined.",
            "defaultValue": "'Declined'"
          },
          {
            "name": "undoLabel",
            "type": "string",
            "required": false,
            "description": "The undo button's words.",
            "defaultValue": "'Undo'"
          },
          {
            "name": "settledAnnouncement",
            "type": "((title: string, outcome: string) => string)",
            "required": false,
            "description": "What is announced when the row settles, given its title and the settled mark's words: \"Accepted: Room booking\".",
            "defaultValue": "(rowTitle, outcome) => `${outcome}: ${rowTitle}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "required": false,
            "description": "A ref onto the row's root `<div>`."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DescriptionList",
    "label": "Description list",
    "slug": "description-list",
    "category": "data-display",
    "description": "Terms and their values for review screens, receipts, and account details, stacked, in two columns, or in a grid.",
    "client": false,
    "importPath": "rift-ds/components/DescriptionList/DescriptionList",
    "barrel": "main",
    "exports": [
      {
        "component": "DescriptionList",
        "props": [
          {
            "name": "items",
            "type": "DescriptionListEntry[]",
            "required": false,
            "description": "The entries, in order. Or compose `DescriptionListItem` children instead.",
            "typeRefs": [
              "DescriptionListEntry"
            ]
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "`DescriptionListItem` children, for a list written out by hand."
          },
          {
            "name": "layout",
            "type": "\"grid\" | \"inline\" | \"stacked\"",
            "required": false,
            "description": "`stacked` puts each term above its value; `inline` sets term and value in two columns and stacks them when the list is narrow; `grid` lays stacked entries out in `columns`.",
            "values": [
              "grid",
              "inline",
              "stacked"
            ],
            "defaultValue": "'stacked'"
          },
          {
            "name": "columns",
            "type": "1 | 2 | 4 | 3",
            "required": false,
            "description": "How many columns the `grid` layout uses at full width, 1 to 4. Fewer show as the list narrows.",
            "values": [
              "1",
              "2",
              "3",
              "4"
            ],
            "defaultValue": "2"
          },
          {
            "name": "dividers",
            "type": "boolean",
            "required": false,
            "description": "Draw a divider between entries.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The type size: `default` the paragraph face, `compact` the small paragraph face for dense panels.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "termWidth",
            "type": "\"default\" | \"narrow\" | \"wide\"",
            "required": false,
            "description": "How much of the row the term column takes in the `inline` layout: a quarter, a third or a half.",
            "values": [
              "default",
              "narrow",
              "wide"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Where values sit: `end` lines amounts up against the far edge.",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "emptyValue",
            "type": "ReactNode",
            "required": false,
            "description": "What an empty value shows. Defaults to \"Not set\".",
            "defaultValue": "'Not set'"
          },
          {
            "name": "copyLabel",
            "type": "((term: string) => string)",
            "required": false,
            "description": "The copy button's accessible name, given the entry's term when it is text and an empty string when it is not. Defaults to \"Copy <term>\", or \"Copy\".",
            "defaultValue": "(term: string) => (term ? `Copy ${term}` : 'Copy')"
          },
          {
            "name": "copiedLabel",
            "type": "string",
            "required": false,
            "description": "The copy button's accessible name for a moment after a copy. Defaults to \"Copied\".",
            "defaultValue": "'Copied'"
          },
          {
            "name": "onValueCopy",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called after a value is put on the clipboard, so a host can confirm it or count it. Only reaches a list rendered from a client component."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds a placeholder line in place of every value while they are being fetched. The terms stay, and copy buttons and actions wait.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "DescriptionListItem",
        "props": [
          {
            "name": "details",
            "type": "ReactNode",
            "required": false,
            "description": "The value. Empty (null, undefined or an empty string) shows the list's `emptyValue`."
          },
          {
            "name": "term",
            "type": "ReactNode",
            "required": true,
            "description": "The term: what the value is (\"Account number\", \"Due date\")."
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "A trailing control for this value: an Edit button, a link."
          },
          {
            "name": "copyable",
            "type": "string | boolean",
            "required": false,
            "description": "Offer a copy button: `true` copies the value when it is text, a string copies that string (the unformatted account number behind a formatted one)."
          },
          {
            "name": "emphasis",
            "type": "boolean",
            "required": false,
            "description": "Sets the entry apart as the one the others add up to (a total, a balance due): its term and value in the emphasis weight and the primary text colour, under a rule."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The value, as children. `details` wins when both are set."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Dialog",
    "label": "Dialog",
    "slug": "dialog",
    "category": "overlays",
    "description": "A general-purpose modal for focused tasks, with sizes, an optional footer, and full focus management.",
    "client": true,
    "importPath": "rift-ds/components/Dialog/Dialog",
    "barrel": "main",
    "exports": [
      {
        "component": "Dialog",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the dialog is open"
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Callback when dialog requests to close"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Dialog title.\nNote: this shadows the native `title` tooltip attribute, which Dialog does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "Optional subtitle under the title"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Dialog body content"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "Optional footer slot — typically a row of Buttons"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Panel width",
            "values": [
              "lg",
              "md",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether ESC, backdrop click, and the close button can dismiss",
            "defaultValue": "true"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the close button.",
            "defaultValue": "'Close dialog'"
          },
          {
            "name": "initialFocus",
            "type": "RefObject<HTMLElement | null>",
            "required": false,
            "description": "The element that takes focus when the panel opens: a ref to a field or\nbutton inside it. Without one, a child that focused itself on mount\n(`autoFocus`, when the dialog is mounted already open) keeps focus, and\notherwise focus lands on the first control, which is the close button.\nThe dialog stays mounted while closed, so `autoFocus` alone cannot move\nfocus on a later open; pass this ref for that."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the portal container, not the panel",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Divider",
    "label": "Divider",
    "slug": "divider",
    "category": "layout",
    "description": "A thin rule separating stacked content, with optional inline label and vertical orientation.",
    "client": false,
    "importPath": "rift-ds/components/Divider/Divider",
    "barrel": "main",
    "exports": [
      {
        "component": "Divider",
        "props": [
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Divider direction",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'horizontal'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Optional label rendered inline in the line (horizontal only)"
          },
          {
            "name": "labelPosition",
            "type": "\"center\" | \"start\"",
            "required": false,
            "description": "Label placement along the line",
            "values": [
              "center",
              "start"
            ],
            "defaultValue": "'center'"
          },
          {
            "name": "spacing",
            "type": "\"none\" | \"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Margin around the divider (block for horizontal, inline for vertical)",
            "values": [
              "lg",
              "md",
              "none",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DocumentChip",
    "label": "Document chip",
    "slug": "document-chip",
    "category": "ai",
    "description": "A legacy one-row file reference, superseded by the attachment tile and kept for existing consumers.",
    "client": false,
    "importPath": "rift-ds/components/DocumentChip/DocumentChip",
    "barrel": "main",
    "deprecated": "Use `AttachmentTile` instead.",
    "exports": [
      {
        "component": "DocumentChip",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "File name, truncated with an ellipsis when it outgrows the tile."
          },
          {
            "name": "fileType",
            "type": "DocumentChipFileType",
            "required": false,
            "description": "Document type — picks the leading Material Symbol.",
            "values": [
              "archive",
              "code",
              "doc",
              "generic",
              "image",
              "pdf",
              "sheet",
              "slide"
            ],
            "defaultValue": "'generic'",
            "typeRefs": [
              "DocumentChipFileType"
            ]
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Override the type icon — a Material Symbol name, or any custom element."
          },
          {
            "name": "meta",
            "type": "string",
            "required": false,
            "description": "Free-text metadata line, e.g. \"1.2 MB\" or \"12 pages\" — callers keep their own formatting."
          },
          {
            "name": "progress",
            "type": "number",
            "required": false,
            "description": "Upload progress, 0–100. While set, replaces the metadata line with a progress bar."
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "Error message — replaces the metadata line and colours the tile with the error pair."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Tile size. Compact drops the metadata line — name only — for dense composer rows.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onClick",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Click handler — presence makes the chip body (icon + text) an interactive button."
          },
          {
            "name": "onRemove",
            "type": "(() => void)",
            "required": false,
            "description": "Remove handler — renders a trailing close button."
          },
          {
            "name": "removeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label for the remove button.",
            "defaultValue": "'Remove file'"
          },
          {
            "name": "progressLabel",
            "type": "((name: string) => string)",
            "required": false,
            "description": "Accessible name of the upload progress bar, given the file name. Defaults to \"Uploading <name>\".",
            "defaultValue": "(fileName: string) => `Uploading ${fileName}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ],
        "deprecated": "Use `AttachmentTile` instead."
      }
    ]
  },
  {
    "kind": "component",
    "name": "DocumentViewer",
    "label": "Document viewer",
    "slug": "document-viewer",
    "category": "data-display",
    "description": "A PDF, an image or a text file shown on the page, with download and a fallback where the browser will not embed it.",
    "client": true,
    "importPath": "rift-ds/components/DocumentViewer/DocumentViewer",
    "barrel": "main",
    "exports": [
      {
        "component": "DocumentViewer",
        "props": [
          {
            "name": "src",
            "type": "string",
            "required": true,
            "description": "The file's address."
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The document's name, shown in the toolbar and naming the frame for a screen reader. Note: this replaces the native `title` tooltip attribute, which DocumentViewer does not expose."
          },
          {
            "name": "kind",
            "type": "\"auto\" | DocumentViewerKind",
            "required": false,
            "description": "How to show it, or `auto` to read it from `fileName`, `src` and `mimeType`. A kind the viewer cannot show renders the fallback. Defaults to `auto`.",
            "values": [
              "auto",
              "image",
              "pdf",
              "text"
            ],
            "defaultValue": "'auto'",
            "typeRefs": [
              "DocumentViewerKind"
            ]
          },
          {
            "name": "fileName",
            "type": "string",
            "required": false,
            "description": "The file's name, extension included, for `auto` and for the downloaded file. Defaults to the last part of `src`."
          },
          {
            "name": "mimeType",
            "type": "string",
            "required": false,
            "description": "The file's mime type, when `auto` cannot tell from the name."
          },
          {
            "name": "height",
            "type": "\"fill\" | \"default\" | \"tall\"",
            "required": false,
            "description": "The viewer's height: `default`, `tall`, or `fill` to take the height of its container.",
            "values": [
              "default",
              "fill",
              "tall"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Drop the frame and the toolbar and fill the host, for a host that brings its own header with the name and the actions, such as AttachmentViewer.",
            "defaultValue": "false"
          },
          {
            "name": "download",
            "type": "string | boolean",
            "required": false,
            "description": "Show the download button. A string names the downloaded file. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "onDownload",
            "type": "(() => void)",
            "required": false,
            "description": "Called when the download button is pressed, in place of the browser's own download: for a file the host must fetch with credentials."
          },
          {
            "name": "openInNewTab",
            "type": "boolean",
            "required": false,
            "description": "Show the button that opens the file in a new tab. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "toolbar",
            "type": "ReactNode",
            "required": false,
            "description": "More controls for the toolbar, before the built-in ones: a share button, a page count."
          },
          {
            "name": "fallback",
            "type": "ReactNode",
            "required": false,
            "description": "What shows when the file cannot be shown here: an unknown kind, a text file that would not load, or a browser that will not embed a PDF. Defaults to a line saying so and a download button."
          },
          {
            "name": "downloadLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name and text of the download button. Defaults to \"Download\".",
            "defaultValue": "'Download'"
          },
          {
            "name": "openLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the open button. Defaults to \"Open in new tab\".",
            "defaultValue": "'Open in new tab'"
          },
          {
            "name": "zoomInLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the zoom-in button. Defaults to \"Zoom in\".",
            "defaultValue": "'Zoom in'"
          },
          {
            "name": "zoomOutLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the zoom-out button. Defaults to \"Zoom out\".",
            "defaultValue": "'Zoom out'"
          },
          {
            "name": "resetZoomLabel",
            "type": "((percent: string) => string)",
            "required": false,
            "description": "Accessible name of the button that fits an image to the width again, given the zoom in percent. Defaults to \"Fit to width, now <zoom>%\"."
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Announced while a text file loads. Defaults to \"Loading document\".",
            "defaultValue": "'Loading document'"
          },
          {
            "name": "fallbackLabel",
            "type": "string",
            "required": false,
            "description": "The default fallback's line. Defaults to \"This file can’t be shown here.\"",
            "defaultValue": "'This file can’t be shown here.'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the zoom is written in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Drawer",
    "label": "Drawer",
    "slug": "drawer",
    "category": "overlays",
    "description": "An edge-anchored panel that slides in from any side, modal by default or resting beside a live page, for filter panels, detail views, and mobile navigation.",
    "client": true,
    "importPath": "rift-ds/components/Drawer/Drawer",
    "barrel": "main",
    "exports": [
      {
        "component": "Drawer",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the drawer is open"
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Callback when the drawer requests to close"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Drawer title.\nNote: this shadows the native `title` tooltip attribute, which Drawer does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "Optional subtitle under the title"
          },
          {
            "name": "heading",
            "type": "ReactNode",
            "required": false,
            "description": "Content shown in place of the title text, such as a site's logo. The\n`title` still names the dialog, read by assistive tech from a visually\nhidden heading."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Drawer body content"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "Optional footer slot — typically a row of Buttons"
          },
          {
            "name": "side",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Edge the panel slides in from. `left` and `right` are the screen's\nedges in any reading direction; `start` and `end` follow it, so a\n`start` drawer opens on the left in English and on the right in Arabic.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'right'"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Panel size along the axis it slides on",
            "values": [
              "lg",
              "md",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether ESC, scrim click, and the close button can dismiss",
            "defaultValue": "true"
          },
          {
            "name": "modal",
            "type": "boolean",
            "required": false,
            "description": "Whether the drawer takes over the page. `true` (the default) draws the\nscrim, traps focus, locks scroll and makes the page behind inert. `false`\nleaves the page live beside the panel, for a detail view that follows a\nlist: no scrim, no trap, and a press outside never closes it. Focus still\nmoves into the panel on open; on close it returns to the opener only if\nit is still inside the panel.",
            "defaultValue": "true"
          },
          {
            "name": "layout",
            "type": "\"floating\" | \"flush\"",
            "required": false,
            "description": "How the panel meets the edge. `flush` (the default) runs to the edge with\na hairline on the side facing the page; `floating` holds the panel off\nevery edge as a raised, rounded card.",
            "values": [
              "floating",
              "flush"
            ],
            "defaultValue": "'flush'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the close button.",
            "defaultValue": "'Close drawer'"
          },
          {
            "name": "initialFocus",
            "type": "RefObject<HTMLElement | null>",
            "required": false,
            "description": "The element that takes focus when the panel opens: a ref to a field or\nbutton inside it. Without one, a child that focused itself on mount\n(`autoFocus`, when the drawer is mounted already open) keeps focus, and\notherwise focus lands on the first control, which is the close button.\nThe drawer stays mounted while closed, so `autoFocus` alone cannot move\nfocus on a later open; pass this ref for that."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the portal container, not the panel",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DrillMenu",
    "label": "Drill menu",
    "slug": "drill-menu",
    "category": "navigation",
    "description": "A drill-in menu for a phone: one level at a time, thumb-tall rows with a second line, a current value or a chosen mark, and a back row naming its way out.",
    "client": true,
    "importPath": "rift-ds/components/DrillMenu/DrillMenu",
    "barrel": "main",
    "exports": [
      {
        "component": "DrillMenu",
        "props": [
          {
            "name": "items",
            "type": "DrillMenuEntry[]",
            "required": true,
            "description": "The first level's rows and sections. A row with `items` drills into the next level.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "currentHref",
            "type": "string",
            "required": false,
            "description": "href of the current page: the exactly matching row gets `aria-current=\"page\"` and the current treatment, and every row on the way to it the current treatment."
          },
          {
            "name": "path",
            "type": "string[]",
            "required": false,
            "description": "The ids of the rows drilled into, first level first: `[]` is the first level. Pair with `onPathChange`."
          },
          {
            "name": "defaultPath",
            "type": "string[]",
            "required": false,
            "description": "The path the menu opens on, when it owns its state. Left out, it opens\non the deepest level that holds the current page (`currentHref`, or a\nrow marked `current`), so a reader deep in a section reopens the menu\nwhere they are; `[]` opens on the first level always."
          },
          {
            "name": "onPathChange",
            "type": "((path: string[]) => void)",
            "required": false,
            "description": "Fires with the new path whenever a row drills in or the back row steps out, in both controlled and uncontrolled modes."
          },
          {
            "name": "onNavigate",
            "type": "((item: DrillMenuItem, event: MouseEvent<HTMLElement, MouseEvent>) => void)",
            "required": false,
            "description": "Fires when a link row is followed, alongside native navigation, such as to close the drawer the menu sits in.",
            "typeRefs": [
              "DrillMenuItem"
            ]
          },
          {
            "name": "header",
            "type": "ReactNode",
            "required": false,
            "description": "Content above the first level's rows, such as a search field."
          },
          {
            "name": "rootLabel",
            "type": "string",
            "required": false,
            "description": "The back row's text on the second level, naming the first.",
            "defaultValue": "'Menu'"
          },
          {
            "name": "backLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "The back row's accessible name, given the title of the level it returns to. Defaults to \"Back to <title>\".",
            "defaultValue": "(title) => `Back to ${title}`"
          },
          {
            "name": "overviewLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "The overview row's text on a level whose row has an `href`, given that row's label. Defaults to \"<label> overview\".",
            "defaultValue": "(label) => `${label} overview`"
          },
          {
            "name": "navLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the `<nav>` landmark.",
            "defaultValue": "'Menu'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Dropdown",
    "label": "Dropdown",
    "slug": "dropdown",
    "category": "forms",
    "description": "Custom select dropdown with keyboard navigation, disabled options, and error states.",
    "client": true,
    "importPath": "rift-ds/components/Dropdown/Dropdown",
    "barrel": "main",
    "exports": [
      {
        "component": "Dropdown",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Dropdown label text"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Placeholder when no value selected",
            "defaultValue": "'Select an option'"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Currently selected value, controlled. Leave undefined to let the\ndropdown keep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Selected value on first render when uncontrolled (`value` undefined)."
          },
          {
            "name": "options",
            "type": "DropdownOption[]",
            "required": true,
            "description": "Available options (flat list)",
            "typeRefs": [
              "DropdownOption"
            ]
          },
          {
            "name": "groups",
            "type": "DropdownOptionGroup[]",
            "required": false,
            "description": "Optional grouped options — when provided, renders groups with labels and separators",
            "typeRefs": [
              "DropdownOptionGroup"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the dropdown is disabled",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Whether the dropdown is required",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the newly selected value"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the list is open, controlled. Leave undefined to let the dropdown open and close itself."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the list starts open when uncontrolled (`open` undefined).",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires when the list opens or closes, with the new state."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the selected option's `value` submits with an\nenclosing form through a hidden input (nothing while no value is set,\nnothing while disabled), as Combobox does. Also the fallback for the\nelement id (`id || name || label`)."
          }
        ]
      },
      {
        "component": "ChosenMark",
        "props": [
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "DropdownMenu",
    "label": "Dropdown menu",
    "slug": "dropdown-menu",
    "category": "overlays",
    "description": "Action menu opened from a trigger, with groups, sub-menus, shortcuts, radio and checkbox items, placed to stay on screen.",
    "client": true,
    "importPath": "rift-ds/components/DropdownMenu/DropdownMenu",
    "barrel": "main",
    "exports": [
      {
        "component": "DropdownMenu",
        "props": [
          {
            "name": "trigger",
            "type": "ReactNode",
            "required": true,
            "description": "Trigger element that opens the menu"
          },
          {
            "name": "items",
            "type": "DropdownMenuEntry[]",
            "required": true,
            "description": "Menu entries (items, groups, separators)",
            "typeRefs": [
              "DropdownMenuEntry"
            ]
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Horizontal alignment of the panel",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the menu is open (controlled mode)"
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the menu starts open when uncontrolled",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Callback when the menu opens or closes"
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend an item's `keys` is written with, such as `{ ctrl: 'Strg' }` for a German keyboard.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the root wrapper, which holds the trigger and the panel",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "EmptyState",
    "label": "Empty state",
    "slug": "empty-state",
    "category": "feedback",
    "description": "The placeholder for a list, table, or search with nothing to show, or the result at the end of a flow: icon, headline, guidance, and a next action.",
    "client": false,
    "importPath": "rift-ds/components/EmptyState/EmptyState",
    "barrel": "main",
    "exports": [
      {
        "component": "EmptyState",
        "props": [
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Material Symbol icon name, or a custom element (e.g. an illustration)"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Short headline describing the empty condition.\nNote: this shadows the native `title` tooltip attribute, which EmptyState does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "Supporting copy — say what to do next, not just what is missing"
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "Action slot — typically one primary Button, optionally a secondary"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "variant",
            "type": "\"plain\" | \"bordered\"",
            "required": false,
            "description": "Visual treatment. `plain` sits directly on the page; `bordered` draws a\ndashed container, which reads better inside a card, table, or panel.",
            "values": [
              "bordered",
              "plain"
            ],
            "defaultValue": "'plain'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"error\" | \"positive\"",
            "required": false,
            "description": "The icon tile's status colour. `default` is the quiet tile for nothing\nto show; `positive` is a result that worked (the end of a flow, with\nwhat happens next in the description and the action); `error` is a\nload or a step that failed.",
            "values": [
              "default",
              "error",
              "positive"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "EntityCard",
    "label": "Entity card",
    "slug": "entity-card",
    "category": "data-display",
    "description": "Compact display-only card with a centred icon or image and a label, used in the Icons and Logos galleries.",
    "client": false,
    "importPath": "rift-ds/components/EntityCard/EntityCard",
    "barrel": "main",
    "exports": [
      {
        "component": "EntityCard",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "Display label beneath the icon / image"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon — Material Symbol name (string, e.g. \"home\") rendered via the rounded font, or custom element (ReactNode)"
          },
          {
            "name": "imageSrc",
            "type": "string",
            "required": false,
            "description": "Path to an image asset — used instead of icon when provided"
          },
          {
            "name": "imageAlt",
            "type": "string",
            "required": false,
            "description": "Alt text for the image"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "EntitySwitcher",
    "label": "Entity switcher",
    "slug": "entity-switcher",
    "category": "navigation",
    "description": "Switcher for the company, team, or account a screen is scoped to, with a logo, icon, or initials mark and levels that drill in.",
    "client": true,
    "importPath": "rift-ds/components/EntitySwitcher/EntitySwitcher",
    "barrel": "main",
    "exports": [
      {
        "component": "EntitySwitcher",
        "props": [
          {
            "name": "items",
            "type": "EntitySwitcherItem[]",
            "required": true,
            "description": "The top level of the tree. Its shape decides the list: all leaves is one flat list, any children make it drill in.",
            "typeRefs": [
              "EntitySwitcherItem"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The selected entity's id (controlled)."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The entity selected at first (uncontrolled). The first entity when omitted."
          },
          {
            "name": "onValueChange",
            "type": "((id: string, item: EntitySwitcherItem) => void)",
            "required": false,
            "description": "Called with the id and the entity when one is picked.",
            "typeRefs": [
              "EntitySwitcherItem"
            ]
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the panel is open (controlled)."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the panel starts open (uncontrolled).",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called when the panel opens or closes."
          },
          {
            "name": "collapsed",
            "type": "boolean",
            "required": false,
            "description": "The mark alone, the rest of the trigger faded out, and the panel opening\nbeside it rather than below: the form for a collapsed rail. The mark\nnever moves between the two forms. Left unset, it follows a host rail\nthat marks itself `data-expanded=\"false\"` (AppSidebar's\n`persistentTopSlot`)."
          },
          {
            "name": "size",
            "type": "AppShellSize",
            "required": false,
            "description": "The trigger's density, the app shell's: `compact` draws the mark at\n24px, the compact rail's avatar, where `default` draws it at 32px. In\nan AppSidebar's top slot or inside an AppLayout it takes their size when\nit is given none.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'",
            "typeRefs": [
              "AppShellSize"
            ]
          },
          {
            "name": "searchThreshold",
            "type": "number",
            "required": false,
            "description": "How many entities, across every level, before the search field appears.",
            "defaultValue": "8"
          },
          {
            "name": "switcherLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the trigger and the panel; the selected entity's name follows it on the trigger.",
            "defaultValue": "'Switch entity'"
          },
          {
            "name": "searchLabel",
            "type": "string",
            "required": false,
            "description": "Placeholder and accessible name of the search field.",
            "defaultValue": "'Search'"
          },
          {
            "name": "backLabel",
            "type": "string",
            "required": false,
            "description": "The row that climbs out of a level. `{name}` is the level above.",
            "defaultValue": "'Back to {name}'"
          },
          {
            "name": "topLevelLabel",
            "type": "string",
            "required": false,
            "description": "Stands in for `{name}` in `backLabel` when the level above is the top.",
            "defaultValue": "'all'"
          },
          {
            "name": "wholeBranchLabel",
            "type": "string",
            "required": false,
            "description": "The description of the row that picks a whole branch, leading its level. `{name}` is the branch.",
            "defaultValue": "'All of {name}'"
          },
          {
            "name": "emptyLabel",
            "type": "string",
            "required": false,
            "description": "Shown when a search finds nothing.",
            "defaultValue": "'Nothing matches'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the root.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ErrorSummary",
    "label": "Error summary",
    "slug": "error-summary",
    "category": "feedback",
    "description": "Every error on a form at the top of it, each a link that moves focus to its field.",
    "client": true,
    "importPath": "rift-ds/components/ErrorSummary/ErrorSummary",
    "barrel": "main",
    "exports": [
      {
        "component": "ErrorSummary",
        "props": [
          {
            "name": "errors",
            "type": "ErrorSummaryError<ReactNode>[]",
            "required": true,
            "description": "The errors, in the form's order: each the id of the control it belongs to and what is wrong. The summary renders nothing while the list is empty.",
            "typeRefs": [
              "ErrorSummaryError"
            ]
          },
          {
            "name": "title",
            "type": "ReactNode",
            "required": false,
            "description": "The heading, in place of the one `titleLabel` writes. Note: this replaces the native `title` attribute, which ErrorSummary does not expose."
          },
          {
            "name": "titleLabel",
            "type": "((count: number, formatted: string) => string)",
            "required": false,
            "description": "The heading for a given number of errors: the count as a number (for a plural rule) and as written in the locale (for display). Defaults to \"There is a problem\" for one and \"There are <count> problems\" for more.",
            "defaultValue": "(count: number, formatted: string) =>\n  count === 1 ? 'There is a problem' : `There are ${formatted} problems`"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A line under the heading, before the list."
          },
          {
            "name": "focusOnMount",
            "type": "boolean",
            "required": false,
            "description": "Move focus to the summary when the list goes from empty to holding errors (on a submit), so a screen reader reads it and a keyboard user starts from it. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "headingLevel",
            "type": "2 | 4 | 3",
            "required": false,
            "description": "The heading's level, so the summary takes its place in the page's outline. Defaults to 2.",
            "values": [
              "2",
              "3",
              "4"
            ],
            "defaultValue": "2"
          },
          {
            "name": "onErrorClick",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Called with a control's id after its link moves focus to it."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the count is written in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "EventCalendar",
    "label": "Event calendar",
    "slug": "event-calendar",
    "category": "data-display",
    "description": "A month, a week or a day of events: pills on their days, overflow counts in the month, a legend that can filter, and a panel for the chosen day.",
    "client": true,
    "importPath": "rift-ds/components/EventCalendar/EventCalendar",
    "barrel": "main",
    "exports": [
      {
        "component": "EventCalendar",
        "props": [
          {
            "name": "events",
            "type": "EventCalendarEvent[]",
            "required": false,
            "description": "The events to place on the grid, including any that fall on the visible leading and trailing days of the neighbouring months.",
            "defaultValue": "[]",
            "typeRefs": [
              "EventCalendarEvent"
            ]
          },
          {
            "name": "month",
            "type": "string",
            "required": false,
            "description": "Shown month (YYYY-MM) for controlled use. Pair with `onMonthChange`."
          },
          {
            "name": "defaultMonth",
            "type": "string",
            "required": false,
            "description": "Initially shown month (YYYY-MM) for uncontrolled use. Defaults to the current month."
          },
          {
            "name": "onMonthChange",
            "type": "((month: string) => void)",
            "required": false,
            "description": "Fires with the newly shown month (YYYY-MM) after prev/next navigation."
          },
          {
            "name": "maxEventsPerDay",
            "type": "number",
            "required": false,
            "description": "Event pills shown per day before the rest collapse into \"+N more\".",
            "defaultValue": "3"
          },
          {
            "name": "onEventClick",
            "type": "((event: EventCalendarEvent) => void)",
            "required": false,
            "description": "Fires with the clicked event. Pills only render as buttons when this is set.",
            "typeRefs": [
              "EventCalendarEvent"
            ]
          },
          {
            "name": "onDateClick",
            "type": "((date: string) => void)",
            "required": false,
            "description": "Fires with the clicked day (YYYY-MM-DD) — from anywhere on the cell, the\nday number, and the \"+N more\" overflow row. The number and overflow row\nonly become buttons when this is set, and cells only take their pointer\ncursor and hover feedback with it."
          },
          {
            "name": "selectedDate",
            "type": "string",
            "required": false,
            "description": "Marks this day (YYYY-MM-DD) as the selected one — the action-colour chip\non its number, taking precedence over the today chip. Controlled by the\nconsumer; pair with `onDateClick` to move it."
          },
          {
            "name": "today",
            "type": "string",
            "required": false,
            "description": "The date the calendar treats as today (`YYYY-MM-DD`): it carries the\ntoday chip and picks the month shown first. Defaults to the device's\ndate, read in the browser only: a server render draws no today chip and\nthe browser adds it once it hydrates, so a server in another time zone\ncan never put it on the wrong day, and it moves on at midnight. With no\n`today`, month or selected day, a server render shows no month: the\nheading is written empty and the grid hidden until the browser knows the\ndate, so a host passes `today` (or `defaultMonth`) where the first paint\nmust be complete.\nPin it for a demo, a test or a time zone the device is not in."
          },
          {
            "name": "now",
            "type": "string",
            "required": false,
            "description": "The time (24-hour `HH:mm`) the day view's now marker sits at, when the\nday shown is `today`. Defaults to the device's clock, read in the browser\nonly and moved on every minute, so a server render draws no marker; pin\nit for a demo, a test or a screenshot."
          },
          {
            "name": "nowLabel",
            "type": "string",
            "required": false,
            "description": "The text of the day view's now marker.",
            "defaultValue": "'Now'"
          },
          {
            "name": "allDayLabel",
            "type": "string",
            "required": false,
            "description": "What the day view's schedule shows in place of a time for an event with none.",
            "defaultValue": "'All day'"
          },
          {
            "name": "emptyDayLabel",
            "type": "string",
            "required": false,
            "description": "What the day view's schedule says on a day with no events.",
            "defaultValue": "'No events'"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strips the calendar's own fill, border, radius and padding, for a Panel or Widget that already draws the surface.",
            "defaultValue": "false"
          },
          {
            "name": "legend",
            "type": "EventCalendarLegendItem[]",
            "required": false,
            "description": "What each event colour means, shown as a row of dots and labels under the grid. With `legendToggles`, each entry also shows and hides its colour's events.",
            "typeRefs": [
              "EventCalendarLegendItem"
            ]
          },
          {
            "name": "legendToggles",
            "type": "boolean",
            "required": false,
            "description": "Makes each legend entry a selectable Chip that shows or hides the events of its colour, so a reader can narrow a busy calendar by kind.",
            "defaultValue": "false"
          },
          {
            "name": "hiddenColors",
            "type": "EventCalendarColor[]",
            "required": false,
            "description": "The colours whose events are hidden, for controlled use. Pair with `onHiddenColorsChange`.",
            "typeRefs": [
              "EventCalendarColor"
            ]
          },
          {
            "name": "defaultHiddenColors",
            "type": "EventCalendarColor[]",
            "required": false,
            "description": "The colours hidden to begin with, for uncontrolled use.",
            "defaultValue": "[]",
            "typeRefs": [
              "EventCalendarColor"
            ]
          },
          {
            "name": "onHiddenColorsChange",
            "type": "((colors: EventCalendarColor[]) => void)",
            "required": false,
            "description": "Fires with the hidden colours after a legend entry is switched.",
            "typeRefs": [
              "EventCalendarColor"
            ]
          },
          {
            "name": "legendLabel",
            "type": "string",
            "required": false,
            "description": "The name of the legend's set of toggles, when `legendToggles` is on.",
            "defaultValue": "'Show events by kind'"
          },
          {
            "name": "renderSelectedDay",
            "type": "((date: string, events: EventCalendarEvent[]) => ReactNode)",
            "required": false,
            "description": "Draws a panel for the selected day under the grid, in every view: handed\nthe day (YYYY-MM-DD) and its events as shown, it returns what the panel\nholds (a list of the day's events, a form to add one). Shown only while\n`selectedDate` is set.",
            "typeRefs": [
              "EventCalendarEvent"
            ]
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Trailing header slot, e.g. a \"New event\" Button."
          },
          {
            "name": "view",
            "type": "\"day\" | \"week\" | \"month\"",
            "required": false,
            "description": "`month` shows the whole month, a day's overflow folded behind \"+N more\"; `week` shows one week in tall cells with every event, stepping a week at a time from the selected day's week (else today's), which it keeps as its own state after mount; `day` shows that one day as a schedule, each event's start and end time first, with a now marker on today, stepping a day at a time.",
            "values": [
              "day",
              "month",
              "week"
            ],
            "defaultValue": "'month'"
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-month button.",
            "defaultValue": "'Previous month'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-month button.",
            "defaultValue": "'Next month'"
          },
          {
            "name": "previousWeekLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-week button, in the week view.",
            "defaultValue": "'Previous week'"
          },
          {
            "name": "nextWeekLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-week button, in the week view.",
            "defaultValue": "'Next week'"
          },
          {
            "name": "previousDayLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-day button, in the day view.",
            "defaultValue": "'Previous day'"
          },
          {
            "name": "nextDayLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-day button, in the day view.",
            "defaultValue": "'Next day'"
          },
          {
            "name": "showLessLabel",
            "type": "string",
            "required": false,
            "description": "The visible text of the control that folds an expanded day back, when a day's \"+N more\" opens it in place (with no `onDateClick`).",
            "defaultValue": "'Show less'"
          },
          {
            "name": "monthLabel",
            "type": "((month: Date) => string)",
            "required": false,
            "description": "The month heading, given the first day of the month in view: the visible\ntitle and the name of the day grid. Defaults to the month name and the\nyear in `locale` (\"January 2026\" in `en-US`). Month view only; the week\nview's heading is `weekLabel`, the day view's `dayLabel`."
          },
          {
            "name": "weekLabel",
            "type": "((start: Date, end: Date) => string)",
            "required": false,
            "description": "The week view's heading, given the first and last day of the week in\nview: the visible title and the name of the week's cells. Defaults to\nthe range in `locale` (\"August 16 – 22, 2026\" in `en-US`)."
          },
          {
            "name": "dayLabel",
            "type": "((date: Date) => string)",
            "required": false,
            "description": "The full name of a day, given the day: the day view's heading and every\nday's spoken name. Defaults to the weekday and the date in `locale`\n(\"Thursday, August 20, 2026\" in `en-US`)."
          },
          {
            "name": "overflowLabel",
            "type": "((count: number, date: Date) => string)",
            "required": false,
            "description": "Accessible name of a day's \"+N more\" overflow button, given the number of\nhidden events and the day. Defaults to \"N more events\" followed by the\nfull date in `locale`."
          },
          {
            "name": "moreLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The visible text of a day's overflow row, given the number of hidden\nevents. Defaults to \"+N more\". The row's accessible name is\n`overflowLabel` when it is a button.",
            "defaultValue": "(count: number): string => `+${count} more`"
          },
          {
            "name": "weekdayLabels",
            "type": "string[]",
            "required": false,
            "description": "The weekday headers above the grid: seven entries, Sunday first, laid\nout from `weekStartsOn`. Defaults to the short weekday names in `locale`\n(\"Sun\" to \"Sat\" in `en-US`), or its narrow names where the short ones\nare whole words (Arabic); a list of any other length falls back to the\ndefault."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the calendar is written and laid out in, such as\n`de-DE`: the month heading, the weekday names, the spoken dates and the\nfirst day of the week. Defaults to the nearest LocaleProvider's, else\n`en-US`."
          },
          {
            "name": "weekStartsOn",
            "type": "Weekday",
            "required": false,
            "description": "The first column of the grid, 0 (Sunday) to 6 (Saturday). Defaults to\nthe first day of the week in `locale`: Sunday in `en-US`, Monday in\n`de-DE`.",
            "values": [
              "0",
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "typeRefs": [
              "Weekday"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Field",
    "label": "Field",
    "slug": "field",
    "category": "forms",
    "description": "The shared scaffolding for labelled form controls: label, required marker, helper and error text, and the ARIA wiring that ties them together.",
    "client": true,
    "importPath": "rift-ds/components/Field/Field",
    "barrel": "main",
    "exports": [
      {
        "component": "Field",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text rendered above the control"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The form control this field labels"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text rendered below the control. With `errorText` it stays as it is while an error shows; with the older `error` flag it is recoloured as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control in the error colour while the\nhelper text keeps its place, and announced politely when it changes.\nSetting it marks the field invalid, so `error` is not needed alongside\nit. The older form, `error` with the message in `helperText`, still\nworks."
          },
          {
            "name": "aside",
            "type": "ReactNode",
            "required": false,
            "description": "Optional content rendered opposite the helper text — a character counter,\na unit, a \"0/280\". Present only when supplied; without it the helper sits\ndirectly in the field's column and no extra wrapper is introduced."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Marks the field required and renders the required marker",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the control is disabled — dims the label",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "group",
            "type": "boolean",
            "required": false,
            "description": "Group mode: renders the label as a `<span id>` instead of a\n`<label htmlFor>`, for scaffolding a set of controls (a checkbox or\nradio group) where no single labelable element exists — the group node\npoints `aria-labelledby` at the span via `labelId`.",
            "defaultValue": "false"
          },
          {
            "name": "id",
            "type": "string",
            "required": false,
            "description": "id for the control. Generated when omitted, so the label/control/helper\nassociation works with no configuration."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Figure",
    "label": "Figure",
    "slug": "figure",
    "category": "data-display",
    "description": "Images with captions, in the case-study frame, with a Do or Don't verdict for guidelines; with a press handler, the tile of a gallery that opens a Lightbox.",
    "client": false,
    "importPath": "rift-ds/components/Figure/Figure",
    "barrel": "main",
    "exports": [
      {
        "component": "Figure",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The image element — a plain <img> or a framework image component"
          },
          {
            "name": "caption",
            "type": "ReactNode",
            "required": false,
            "description": "Caption rendered below the image"
          },
          {
            "name": "onClick",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Click handler (e.g. open a lightbox) — adds zoom affordance + keyboard support.\nIt is attached to the zoom button wrapping the image, not to the\n`<figure>`, so it replaces the native `onClick` on the root."
          },
          {
            "name": "variant",
            "type": "\"default\" | \"error\" | \"positive\"",
            "required": false,
            "description": "A verdict on what the figure shows, for a guideline's Do and Don't pair:\n`positive` leads the caption with a positive \"Do\" badge, `error` with an\nerror \"Don't\" badge, on the crisp container fill. `default` is a plain\nfigure. Set two side by side in a Grid.",
            "values": [
              "default",
              "error",
              "positive"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "verdictLabel",
            "type": "string",
            "required": false,
            "description": "The verdict mark's text. Defaults to \"Do\" for `positive` and \"Don't\" for `error`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "FileInput",
    "label": "File input",
    "slug": "file-input",
    "category": "forms",
    "description": "A click-or-drop upload zone paired with a file list showing size, progress, and per-file errors.",
    "client": true,
    "importPath": "rift-ds/components/FileInput/FileInput",
    "barrel": "main",
    "exports": [
      {
        "component": "FileInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Field label above the dropzone"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Instructional copy inside the dropzone",
            "defaultValue": "'Drag and drop, or click to browse'"
          },
          {
            "name": "files",
            "type": "FileInputFile[]",
            "required": false,
            "description": "Files to list under the dropzone (controlled). Leave it out and FileInput keeps its own list, starting from `defaultFiles`.",
            "typeRefs": [
              "FileInputFile"
            ]
          },
          {
            "name": "defaultFiles",
            "type": "FileInputFile[]",
            "required": false,
            "description": "The list FileInput starts with when `files` is left out (uncontrolled). A selection adds to it, or replaces it unless `multiple` is set, and a remove button takes an entry out.",
            "typeRefs": [
              "FileInputFile"
            ]
          },
          {
            "name": "onFilesChange",
            "type": "((files: FileInputFile[]) => void)",
            "required": false,
            "description": "Called with the whole list after a selection or a removal, in both modes. A controlled host can set `files` to it.",
            "typeRefs": [
              "FileInputFile"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — shows error styling and message",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message displayed below the field"
          },
          {
            "name": "acceptHint",
            "type": "((accept: string) => string)",
            "required": false,
            "description": "Hint shown under the placeholder when `accept` is set, given the `accept` value. Defaults to \"Accepts\" followed by the value.",
            "defaultValue": "(acceptValue: string) => `Accepts ${acceptValue}`"
          },
          {
            "name": "onFilesSelected",
            "type": "((files: File[]) => void)",
            "required": false,
            "description": "Called with the newly selected files"
          },
          {
            "name": "onFileRemove",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Called with the id of a file whose remove button was pressed"
          },
          {
            "name": "progressLabel",
            "type": "((name: string) => string)",
            "required": false,
            "description": "Accessible name of a listed file's progress bar, given the file name. Defaults to \"Uploading\" followed by the name.",
            "defaultValue": "(fileName: string) => `Uploading ${fileName}`"
          },
          {
            "name": "removeLabel",
            "type": "((name: string) => string)",
            "required": false,
            "description": "Accessible name of a listed file's remove button, given the file name. Defaults to \"Remove\" followed by the name.",
            "defaultValue": "(fileName: string) => `Remove ${fileName}`"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale file sizes are written in, such as `de-DE` (`1,5 MB`). Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "FileRow",
    "label": "File row",
    "slug": "file-row",
    "category": "data-display",
    "description": "One file in a list: its type mark, its name as a link or a button, a line of detail and controls at the end.",
    "client": false,
    "importPath": "rift-ds/components/Attachment/FileRow",
    "barrel": "main",
    "exports": [
      {
        "component": "FileRow",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "The file's name with its extension (`Q3 report.pdf`), which also picks its type mark."
          },
          {
            "name": "mimeType",
            "type": "string",
            "required": false,
            "description": "The file's MIME type, when its name has no telling extension."
          },
          {
            "name": "kind",
            "type": "FileKind",
            "required": false,
            "description": "The file's kind, when neither its name nor its MIME type says it.",
            "values": [
              "archive",
              "audio",
              "code",
              "document",
              "generic",
              "image",
              "pasted",
              "pdf",
              "presentation",
              "spreadsheet",
              "text",
              "video"
            ],
            "defaultValue": "picked from the name and the MIME type",
            "typeRefs": [
              "FileKind"
            ]
          },
          {
            "name": "typeLabel",
            "type": "string",
            "required": false,
            "description": "The type mark's lettering, in place of the one derived from the name."
          },
          {
            "name": "meta",
            "type": "ReactNode",
            "required": false,
            "description": "A quiet second line: the size, who added it, when."
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Makes the name a link to the file or its preview page."
          },
          {
            "name": "onOpen",
            "type": "(() => void)",
            "required": false,
            "description": "Makes the name a button that opens the file in place, such as in a DocumentViewer dialog. `href` wins when both are set."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Controls at the row's end: a download, a share, a menu."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Row density: `compact` for a list in a side panel.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the name's link renders with, such as Next.js's `Link`, so\nit navigates through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "FilterBar",
    "label": "Filter bar",
    "slug": "filter-bar",
    "category": "forms",
    "description": "A row of filter chips for narrowing a collection, each opening a popover of options, with per-filter and clear-all resets.",
    "client": true,
    "importPath": "rift-ds/components/FilterBar/FilterBar",
    "barrel": "main",
    "exports": [
      {
        "component": "FilterBar",
        "props": [
          {
            "name": "filters",
            "type": "FilterBarFilter[]",
            "required": true,
            "description": "The filters on the bar, in display order.",
            "typeRefs": [
              "FilterBarFilter"
            ]
          },
          {
            "name": "values",
            "type": "Record<string, string[]>",
            "required": false,
            "description": "Active options per filter id (controlled). Pair with `onValuesChange`."
          },
          {
            "name": "defaultValues",
            "type": "Record<string, string[]>",
            "required": false,
            "description": "Active options per filter id (uncontrolled initial state)."
          },
          {
            "name": "onValuesChange",
            "type": "((values: Record<string, string[]>) => void)",
            "required": false,
            "description": "Fires with the full active-filter map on every change. Filters with\nnothing active are absent from the map, so an empty object means\nunfiltered."
          },
          {
            "name": "clearLabel",
            "type": "string",
            "required": false,
            "description": "Label for the button that clears every filter at once.",
            "defaultValue": "'Clear all'"
          },
          {
            "name": "clearFilterLabel",
            "type": "((filterLabel: string) => string)",
            "required": false,
            "description": "Accessible name of an active filter's own clear button, given the filter's label. Defaults to \"Clear\" followed by the label.",
            "defaultValue": "(filterLabel: string) => `Clear ${filterLabel}`"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "FormSection",
    "label": "Form section",
    "slug": "form-section",
    "category": "forms",
    "description": "A part of a form or a settings page: a heading and its sentence, the fields in a grid, and the section’s own actions.",
    "client": false,
    "importPath": "rift-ds/components/FormSection/FormSection",
    "barrel": "main",
    "exports": [
      {
        "component": "FormSection",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The section's heading.\nNote: this shadows the native `title` tooltip attribute, which FormSection does not expose."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A sentence on what the fields are for or what changing them does."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The fields, laid out in `columns`."
          },
          {
            "name": "columns",
            "type": "1 | 2 | 3",
            "required": false,
            "description": "How many columns the fields run to; they fold to one as the section narrows.",
            "values": [
              "1",
              "2",
              "3"
            ],
            "defaultValue": "1"
          },
          {
            "name": "layout",
            "type": "\"aside\" | \"stacked\"",
            "required": false,
            "description": "`stacked` puts the heading above the fields; `aside` sets it in a column beside them, the settings page's layout, stacking when the section is narrow.",
            "values": [
              "aside",
              "stacked"
            ],
            "defaultValue": "'stacked'"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "The section's own controls, at the foot of the fields: a Save, a Cancel."
          },
          {
            "name": "headingLevel",
            "type": "2 | 4 | 3",
            "required": false,
            "description": "The heading's place in the outline. Defaults to 2, a section of a page.",
            "values": [
              "2",
              "3",
              "4"
            ],
            "defaultValue": "2"
          },
          {
            "name": "divider",
            "type": "boolean",
            "required": false,
            "description": "Draws a rule above the section, for a column of sections.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "FunnelChart",
    "label": "Funnel chart",
    "slug": "funnel-chart",
    "category": "charts",
    "description": "Ordered funnel stages as centred trapezoid bands, each sized by its share of the first stage.",
    "client": true,
    "importPath": "rift-ds/components/FunnelChart/FunnelChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "FunnelChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "FunnelStage[]",
            "required": true,
            "description": "Ordered stages, first stage widest. Each later stage's width is its share of the first.",
            "typeRefs": [
              "FunnelStage"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header.\nNote: this shadows the native `title` tooltip attribute, which FunnelChart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels.",
            "defaultValue": "190"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Shows each stage's name beside its band. Turn off when a legend under the chart already carries the names.",
            "defaultValue": "true"
          },
          {
            "name": "summaryLabel",
            "type": "((data: FunnelStage[]) => string)",
            "required": false,
            "description": "The chart's accessible name, summarising every stage, given `data` when it\nholds at least one stage. Defaults to \"Funnel: \" then each stage's label and\nreading (its `displayValue`, else the value in the reader's locale),\ncomma-separated, e.g. \"Funnel: Visits 12,400, Sign-ups 3,100\".",
            "typeRefs": [
              "FunnelStage"
            ]
          },
          {
            "name": "emptyLabel",
            "type": "string",
            "required": false,
            "description": "The chart's accessible name when `data` is empty. Defaults to \"Funnel, no data\".",
            "defaultValue": "'Funnel, no data'"
          },
          {
            "name": "minStageShare",
            "type": "number",
            "required": false,
            "description": "Floor percentage from the stepped-bar rendering this chart used to have.",
            "deprecated": "The funnel now draws true trapezoids sized by value, so a\nheight floor no longer applies; the prop is ignored."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "GanttChart",
    "label": "Gantt chart",
    "slug": "gantt-chart",
    "category": "charts",
    "description": "Phases and tasks as bars on a shared timeline, with milestones, progress, and a today rule.",
    "client": false,
    "importPath": "rift-ds/components/GanttChart/GanttChart",
    "barrel": "main",
    "exports": [
      {
        "component": "GanttChart",
        "props": [
          {
            "name": "items",
            "type": "GanttChartItem[]",
            "required": true,
            "description": "Task bars, in display order.",
            "typeRefs": [
              "GanttChartItem"
            ]
          },
          {
            "name": "milestones",
            "type": "GanttChartMilestone[]",
            "required": false,
            "description": "Point-in-time markers, each rendered as its own diamond row at the end of its group.",
            "defaultValue": "[]",
            "typeRefs": [
              "GanttChartMilestone"
            ]
          },
          {
            "name": "range",
            "type": "{ start: string; end: string; }",
            "required": false,
            "description": "Explicit timeline window (YYYY-MM-DD both ends). Without it the range fits the data. Either way the window snaps outward to whole months, so an explicit range starts on the first of its start month and runs to the end of its end month."
          },
          {
            "name": "showToday",
            "type": "boolean",
            "required": false,
            "description": "Draws the vertical today rule when today falls inside the range.",
            "defaultValue": "true"
          },
          {
            "name": "today",
            "type": "string",
            "required": false,
            "description": "Pins the today rule to a given day (YYYY-MM-DD), drawn with the rest of the chart on the server. Without it the rule shows the device's date, read in the browser once the page is interactive, so a prerendered page never reads the clock and the rule appears after hydration."
          },
          {
            "name": "showGrid",
            "type": "boolean",
            "required": false,
            "description": "Draws the faint vertical gridline at each month boundary behind the bars.",
            "defaultValue": "true"
          },
          {
            "name": "selectedId",
            "type": "string",
            "required": false,
            "description": "Id of the highlighted item. Selection is controlled; pair it with `onItemClick`."
          },
          {
            "name": "onItemClick",
            "type": "((item: GanttChartItem) => void)",
            "required": false,
            "description": "Called with the item when a bar is clicked. Bars render as buttons only when this is set; without it the chart is inert and renders from a Server Component.",
            "typeRefs": [
              "GanttChartItem"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header.\nNote: this shadows the native `title` tooltip attribute, which GanttChart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "todayLabel",
            "type": "string",
            "required": false,
            "description": "The visible label on the today rule. Defaults to \"Today\".",
            "defaultValue": "'Today'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the dates are written in: the month names on the axis\n(\"Jan 2026\", then \"Feb\"), and the days in each bar's and milestone's\ntooltip and accessible text (\"Mar 9, 2026\"). Defaults to `en-US`.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "rangeLabel",
            "type": "((start: string, end: string) => string)",
            "required": false,
            "description": "The span in a bar's tooltip and accessible text, given its first and last day already formatted in `locale`. Defaults to \"<start> to <end>\".",
            "defaultValue": "(start: string, end: string) => `${start} to ${end}`"
          },
          {
            "name": "progressLabel",
            "type": "((percent: number) => string)",
            "required": false,
            "description": "The completion in a bar's tooltip and accessible text, given the rounded percentage. Defaults to \"<percent>% complete\".",
            "defaultValue": "(percent: number) => `${percent}% complete`"
          },
          {
            "name": "projectedLabel",
            "type": "string",
            "required": false,
            "description": "The word a `projected` bar's tooltip and accessible text carries. Defaults to \"projected\".",
            "defaultValue": "'projected'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder rows, a label line beside a placeholder bar, in place of the timeline while the plan is being fetched: as many as `items` holds, or four when it is empty.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Gauge",
    "label": "Gauge",
    "slug": "gauge",
    "category": "charts",
    "description": "A radial dial for a single bounded reading, recoloured through the status roles as it crosses thresholds.",
    "client": false,
    "importPath": "rift-ds/components/Gauge/Gauge",
    "barrel": "main",
    "exports": [
      {
        "component": "Gauge",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": true,
            "description": "Current reading. Clamped into the `min`–`max` range for drawing."
          },
          {
            "name": "min",
            "type": "number",
            "required": false,
            "description": "Lower bound of the dial.",
            "defaultValue": "0"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Upper bound of the dial.",
            "defaultValue": "100"
          },
          {
            "name": "tone",
            "type": "\"error\" | \"positive\" | \"warning\" | \"neutral\" | \"accent\"",
            "required": false,
            "description": "Colour role for the value arc. `accent` (the default) follows the chart\npalette's lead colour. Ignored while a threshold matches — thresholds\nexist so the dial recolours itself as the reading crosses them.",
            "values": [
              "accent",
              "error",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'accent'"
          },
          {
            "name": "thresholds",
            "type": "GaugeThreshold[]",
            "required": false,
            "description": "Colour switch points, e.g. warning at 70 and error at 90. The highest\nthreshold at or below the current reading wins; below them all, the\n`tone` prop applies.",
            "typeRefs": [
              "GaugeThreshold"
            ]
          },
          {
            "name": "showValue",
            "type": "boolean",
            "required": false,
            "description": "Shows the reading in the centre of the dial.",
            "defaultValue": "true"
          },
          {
            "name": "formatValue",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Formats the centre reading — for units, precision, or locale."
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "What the reading measures, shown as a caption under it and used as the\naccessible name, e.g. \"CPU usage\"."
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header.\nNote: this shadows the native `title` tooltip attribute, which Gauge does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "number",
            "required": false,
            "description": "Rendered dial diameter in pixels. The arc geometry scales with it.",
            "defaultValue": "120"
          },
          {
            "name": "strokeWidth",
            "type": "number",
            "required": false,
            "description": "Arc thickness in pixels.",
            "defaultValue": "12"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the value is written in when no `formatValue` is given, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Draws the empty dial, pulsing, with a placeholder where the reading goes, while the value is being fetched. The label stays.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Globe",
    "label": "Globe",
    "slug": "globe",
    "category": "maps",
    "description": "An orthographic globe with markers and great-circle arcs, rotated by drag, keys, or a slow spin.",
    "client": true,
    "importPath": "rift-ds/components/Globe/Globe",
    "barrel": "main",
    "exports": [
      {
        "component": "Globe",
        "props": [
          {
            "name": "points",
            "type": "GlobePoint[]",
            "required": false,
            "description": "The places to mark.",
            "defaultValue": "[]",
            "typeRefs": [
              "GlobePoint"
            ]
          },
          {
            "name": "arcs",
            "type": "GlobeArc[]",
            "required": false,
            "description": "The arcs to draw between them. An arc whose endpoint is not in `points` is skipped.",
            "defaultValue": "[]",
            "typeRefs": [
              "GlobeArc"
            ]
          },
          {
            "name": "rotation",
            "type": "GlobeRotation",
            "required": false,
            "description": "Controlled view: `[longitude, latitude]` of the centre, in degrees.\nPair with `onRotationChange`. Omit to let the globe own its rotation.",
            "typeRefs": [
              "GlobeRotation"
            ]
          },
          {
            "name": "defaultRotation",
            "type": "GlobeRotation",
            "required": false,
            "description": "Initial view when uncontrolled.",
            "defaultValue": "[-20, 20]",
            "typeRefs": [
              "GlobeRotation"
            ]
          },
          {
            "name": "onRotationChange",
            "type": "((rotation: GlobeRotation) => void)",
            "required": false,
            "description": "Fires whenever the view changes — drag, keys, or the auto-rotation.",
            "typeRefs": [
              "GlobeRotation"
            ]
          },
          {
            "name": "autoRotate",
            "type": "number",
            "required": false,
            "description": "Spin slowly on its own, in degrees per second at the shipped motion\ntempo. The speed follows `--motion-duration-orbit`, so a theme that\nstretches or shortens its durations slows or quickens the spin with\nthem. Pauses while the pointer is over the globe or it has focus, and\nnever runs under `prefers-reduced-motion`. `0` switches it off.",
            "defaultValue": "3"
          },
          {
            "name": "interactive",
            "type": "boolean",
            "required": false,
            "description": "Drag to rotate, and rotate with the arrow keys (or W, A, S, D) when focused.",
            "defaultValue": "true"
          },
          {
            "name": "graticuleStep",
            "type": "number",
            "required": false,
            "description": "Degrees between graticule lines. `0` removes the graticule.",
            "defaultValue": "30"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Draw each point's `label` beside its marker.",
            "defaultValue": "true"
          },
          {
            "name": "activePointId",
            "type": "string",
            "required": false,
            "description": "The point to single out: its marker enlarges and its callout renders."
          },
          {
            "name": "onPointHover",
            "type": "((point: GlobePoint | null) => void)",
            "required": false,
            "description": "Fires as the pointer enters a marker (or it takes focus), and with `null` as it leaves.",
            "typeRefs": [
              "GlobePoint"
            ]
          },
          {
            "name": "onPointClick",
            "type": "((point: GlobePoint) => void)",
            "required": false,
            "description": "Fires when a marker is clicked, or activated with Enter or Space while\nfocused. Setting it makes the markers real buttons on a non-interactive\nglobe too.",
            "typeRefs": [
              "GlobePoint"
            ]
          },
          {
            "name": "renderCallout",
            "type": "((point: GlobePoint) => ReactNode)",
            "required": false,
            "description": "Renders the annotation for the active (or hovered) point. It is placed\nbeside the marker in an HTML overlay, so any markup works; MapCallout is\nthe intended filling. The overlay carries `data-side=\"left\"|\"right\"` for\nwhich side of the marker it sits on.",
            "typeRefs": [
              "GlobePoint"
            ]
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the globe, e.g. \"Listening points across the\nnetwork\". The point and arc counts are appended for screen readers.",
            "defaultValue": "'Globe'"
          },
          {
            "name": "pointsLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The point count appended to the globe's accessible name, given the count. Defaults to \"<count> point\" or \"<count> points\".",
            "defaultValue": "(count: number) => `${count} ${count === 1 ? 'point' : 'points'}`"
          },
          {
            "name": "arcsLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The arc count appended to the globe's accessible name, given the count. Defaults to \"<count> arc\" or \"<count> arcs\".",
            "defaultValue": "(count: number) => `${count} ${count === 1 ? 'arc' : 'arcs'}`"
          },
          {
            "name": "rotateHintLabel",
            "type": "string",
            "required": false,
            "description": "The pointer and keyboard instructions appended to the accessible name while `interactive`.",
            "defaultValue": "'Drag to rotate, or use the arrow keys when focused.'"
          },
          {
            "name": "roleDescription",
            "type": "string",
            "required": false,
            "description": "What assistive technology calls the globe in place of its role, applied\nwhichever role it takes: `application` while `interactive`, `group` when\nonly `onPointClick` makes the markers buttons, and `img` otherwise.\nDefaults to \"globe\".",
            "defaultValue": "'globe'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Grid",
    "label": "Grid",
    "slug": "grid",
    "category": "layout",
    "description": "Equal columns that fold by their own width, with a gap from the scale and cells that share a row’s height.",
    "client": false,
    "importPath": "rift-ds/components/Grid/Grid",
    "barrel": "main",
    "exports": [
      {
        "component": "Grid",
        "props": [
          {
            "name": "columns",
            "type": "1 | 2 | 4 | 3 | 5 | 6",
            "required": false,
            "description": "How many equal columns the grid runs to at full width. It folds to fewer as its own width narrows, never below `minColumnWidth`.",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "defaultValue": "3"
          },
          {
            "name": "minColumnWidth",
            "type": "string",
            "required": false,
            "description": "The narrowest a column may get before the grid drops one, as a CSS length (`16rem`). Defaults to `12rem`.",
            "defaultValue": "'12rem'"
          },
          {
            "name": "gap",
            "type": "StackGap",
            "required": false,
            "description": "The space between cells, both ways, as a step on the gap scale (`--gap-500` by default).",
            "values": [
              "050",
              "100",
              "200",
              "300",
              "400",
              "500",
              "1000",
              "1500",
              "2000",
              "3000"
            ],
            "defaultValue": "'500'",
            "typeRefs": [
              "StackGap"
            ]
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\" | \"end\" | \"stretch\"",
            "required": false,
            "description": "How cells sit in their row: `stretch`, the default, makes every card in a row the same height.",
            "values": [
              "center",
              "end",
              "start",
              "stretch"
            ],
            "defaultValue": "'stretch'"
          },
          {
            "name": "as",
            "type": "\"div\" | \"ol\" | \"section\" | \"ul\"",
            "required": false,
            "description": "The element the grid renders as, so a grid of cards can be a list.",
            "values": [
              "div",
              "ol",
              "section",
              "ul"
            ],
            "defaultValue": "'div'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The cells, in reading order."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Heading",
    "label": "Heading",
    "slug": "heading",
    "category": "typography",
    "description": "A heading whose outline level and type tier are chosen apart, with an optional link to itself.",
    "client": false,
    "importPath": "rift-ds/components/Heading/Heading",
    "barrel": "main",
    "exports": [
      {
        "component": "Heading",
        "props": [
          {
            "name": "level",
            "type": "1 | 2 | 4 | 3 | 5 | 6",
            "required": false,
            "description": "The heading's place in the document outline, which sets the element (`h1` to `h6`). Choose it for the outline, never for the size.",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "defaultValue": "2"
          },
          {
            "name": "tier",
            "type": "HeadingTier",
            "required": false,
            "description": "The type style it wears, apart from `level`, so a card's `h3` can look like a small title and a page's `h1` like a display line. Defaults to the level's own: heading-1 to heading-3 for levels 1 to 3, title-body below.",
            "values": [
              "display-1",
              "display-2",
              "heading-1",
              "heading-2",
              "heading-3",
              "mega-1",
              "mega-2",
              "sub-display",
              "title-body"
            ],
            "typeRefs": [
              "HeadingTier"
            ]
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "The colour role: `default` takes the tier's own (the display or heading text colour a theme can tone), `neutral` the secondary text colour for a quieter title.",
            "values": [
              "default",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "truncate",
            "type": "boolean",
            "required": false,
            "description": "Keep the heading on one line, ending in an ellipsis where it runs out of room. The full text stays in the accessible name.",
            "defaultValue": "false"
          },
          {
            "name": "balance",
            "type": "boolean",
            "required": false,
            "description": "Balance the lines of a heading that wraps, so the last line is never a lone word.",
            "defaultValue": "false"
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\" | \"end\"",
            "required": false,
            "description": "Where the text sits on the line, along the reading direction.",
            "values": [
              "center",
              "end",
              "start"
            ]
          },
          {
            "name": "anchor",
            "type": "string | boolean",
            "required": false,
            "description": "Give the heading an id and a \"#\" link to itself, shown on hover and\nfocus, so a reader can link straight to the section. `true` makes the\nid from the heading's text (\"Getting started\" becomes\n`getting-started`); a string sets it. An `id` passed directly wins."
          },
          {
            "name": "anchorLabel",
            "type": "((text: string) => string)",
            "required": false,
            "description": "Accessible name of the anchor link, given the heading's text. Defaults to \"Link to <text>\".",
            "defaultValue": "(text) => `Link to ${text}`"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The heading's text."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "HoverCard",
    "label": "Hover card",
    "slug": "hover-card",
    "category": "overlays",
    "description": "Rich preview panel that opens from hover or focus, with interactive content and position options.",
    "client": true,
    "importPath": "rift-ds/components/HoverCard/HoverCard",
    "barrel": "main",
    "exports": [
      {
        "component": "HoverCard",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Trigger element"
          },
          {
            "name": "content",
            "type": "ReactNode",
            "required": true,
            "description": "Panel content — arbitrary elements, unlike Tooltip's plain text. In running text inside a `<p>`, keep it phrasing-level (spans): a block element would end the paragraph mid-parse.\nNote: this shadows the native `content` attribute, which HoverCard does not expose."
          },
          {
            "name": "position",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Preferred position. `left` and `right` are screen sides; `start` and `end` follow the reading direction, so `end` opens to the right in English and to the left in Arabic.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'bottom'"
          },
          {
            "name": "showDelay",
            "type": "number",
            "required": false,
            "description": "Delay before showing (in ms)",
            "defaultValue": "300"
          },
          {
            "name": "hideDelay",
            "type": "number",
            "required": false,
            "description": "Delay before hiding (in ms)",
            "defaultValue": "150"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Icon",
    "label": "Icon",
    "slug": "icon",
    "category": "typography",
    "description": "One Material Symbol on the icon scale, decorative or named, plain or on a round tile.",
    "client": false,
    "importPath": "rift-ds/components/Icon/Icon",
    "barrel": "main",
    "exports": [
      {
        "component": "Icon",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "The Material Symbol's name (`settings`, `arrow_forward`). A glyph that points along the reading direction mirrors in a right-to-left context."
          },
          {
            "name": "size",
            "type": "\"500\" | \"600\" | \"800\" | \"1200\"",
            "required": false,
            "description": "The size, as a step on the icon scale (`--icon-size-600`, the size beside body text, by default).",
            "values": [
              "500",
              "600",
              "800",
              "1200"
            ],
            "defaultValue": "'600'"
          },
          {
            "name": "tone",
            "type": "\"inherit\" | \"default\" | \"neutral\"",
            "required": false,
            "description": "The glyph's colour role. `inherit` takes the colour of the text around it.",
            "values": [
              "default",
              "inherit",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "filled",
            "type": "boolean",
            "required": false,
            "description": "Draws the filled form of the glyph, as a selected nav item does.",
            "defaultValue": "false"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "What the icon means, when it carries meaning no text beside it says. With a label the icon is an image with that name; without one it is decorative and hidden from assistive tech."
          },
          {
            "name": "tile",
            "type": "boolean",
            "required": false,
            "description": "Sets the glyph on a round tile of the icon fill, the mark at the head of a stat card or a list row.",
            "defaultValue": "false"
          },
          {
            "name": "round",
            "type": "boolean",
            "required": false,
            "description": "With `tile`, draws the tile as a true circle whatever the theme's radius. A container's `roundMarks` (Table, DataTable) does the same for every tile inside it.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "IconButton",
    "label": "Icon button",
    "slug": "icon-button",
    "category": "actions",
    "description": "Icon-only button in primary, secondary and tertiary emphasis and a default, neutral or destructive tone, in default and compact sizes.",
    "client": false,
    "importPath": "rift-ds/components/IconButton/IconButton",
    "barrel": "main",
    "exports": [
      {
        "component": "IconButton",
        "props": [
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": true,
            "description": "The icon — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "variant",
            "type": "\"neutral\" | \"primary\" | \"secondary\" | \"tertiary\"",
            "required": false,
            "description": "Emphasis: `primary` (filled), `secondary` (outlined) or `tertiary`\n(ghost). The colour is `tone`'s job. `neutral` is the legacy value from\nbefore the split and renders as `variant=\"primary\" tone=\"neutral\"`.",
            "values": [
              "neutral",
              "primary",
              "secondary",
              "tertiary"
            ]
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\" | \"neutral\"",
            "required": false,
            "description": "Colour, independent of emphasis: `default` carries the action colour,\n`neutral` the greys, `destructive` the danger colour. Tertiary is\nalready grey, so `neutral` leaves it unchanged; a tertiary\n`destructive` takes the outlined look, since a danger action needs a\nvisible edge.",
            "values": [
              "default",
              "destructive",
              "neutral"
            ]
          },
          {
            "name": "priority",
            "type": "\"primary\" | \"secondary\" | \"tertiary\"",
            "required": false,
            "description": "Legacy alias for `variant`.",
            "values": [
              "primary",
              "secondary",
              "tertiary"
            ],
            "deprecated": "Use `variant` instead."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the button is disabled"
          },
          {
            "name": "state",
            "type": "\"default\" | \"active\" | \"disabled\" | \"hover\"",
            "required": false,
            "description": "Documentation-only interaction state.",
            "values": [
              "active",
              "default",
              "disabled",
              "hover"
            ],
            "deprecated": "Use `disabled` for the disabled state.\n\nDocumentation-only affordance for rendering a *static* interaction state in\nStorybook and the showcase site. Real hover/active styling comes from CSS\npseudo-classes and needs no prop — for docs, prefer\n`className=\"ds-icon-button--hover\"`."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Button size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Shows a spinner in place of the icon and blocks interaction while an\nasync action runs. Keeps the variant's full-colour appearance (unlike\nthe disabled state) and sets `aria-busy` on the rendered element."
          },
          {
            "name": "glass",
            "type": "boolean",
            "required": false,
            "description": "Frosts the button for a busy ground (a shader, a photo, a map), as\nButton's `glass` does: the page behind it is blurred, an outlined or\nghost button takes the glass fill at rest and a filled one lets a\nlittle of the ground through its colour. Hover and press are the\nvariant's own. Works on every `variant` and `tone`."
          },
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The button's name: what a screen reader announces and, by default, what\nthe tooltip shows. Required, because the button has no visible text.\nNamed as Button's and AiButton's text is, so the family spells it one way."
          },
          {
            "name": "tooltip",
            "type": "string | false",
            "required": false,
            "description": "The hover/focus tooltip. An icon-only control names itself: by default\nthe button wears a Tooltip carrying `label`. Pass a string to show\ndifferent wording, or `false` to opt out — for a host that labels the\ncontrol another way, or one that owns the button's box directly\n(SplitButton's trigger stretches to its sibling segment, which the\ntooltip wrapper would block)."
          },
          {
            "name": "tooltipPosition",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Which side the tooltip opens on. `start` and `end` follow the reading direction.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "type",
            "type": "\"button\" | \"submit\" | \"reset\"",
            "required": false,
            "description": "The button's native type. Defaults to `button`, so a button inside a form\nnever submits it by accident; set `submit` on the form's submit button, or\n`reset`. Ignored when `href` renders a link.",
            "values": [
              "button",
              "reset",
              "submit"
            ],
            "defaultValue": "'button'"
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Optional href — renders as <a> instead of <button>"
          },
          {
            "name": "target",
            "type": "string",
            "required": false,
            "description": "Optional target attribute for links"
          },
          {
            "name": "rel",
            "type": "string",
            "required": false,
            "description": "Optional rel attribute for links"
          },
          {
            "name": "badge",
            "type": "string | number | true",
            "required": false,
            "description": "A mark on the button's top-end corner, as BottomNav draws one: a count (a notification bell's unread), or `true` for a dot with no number."
          },
          {
            "name": "badgeMax",
            "type": "number",
            "required": false,
            "description": "The highest count the badge spells out; a larger one reads \"99+\". Defaults to 99.",
            "defaultValue": "99"
          },
          {
            "name": "badgeLabel",
            "type": "((badge: string | number | true) => string)",
            "required": false,
            "description": "Text read after `label` while the button carries a badge, given the\nbadge. Defaults to \", new\" for a dot and \", 3 new\" for a count; the\nleading comma and space are part of the text. The tooltip keeps\n`label` alone.",
            "defaultValue": "(badge: number | string | true) => (badge === true ? ', new' : `, ${badge} new`)"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale a numeric badge is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ImageCompare",
    "label": "Image compare",
    "slug": "image-compare",
    "category": "data-display",
    "description": "Before-and-after image comparison with a draggable divider, keyboard control, and corner labels.",
    "client": true,
    "importPath": "rift-ds/components/ImageCompare/ImageCompare",
    "barrel": "main",
    "exports": [
      {
        "component": "ImageCompare",
        "props": [
          {
            "name": "beforeSrc",
            "type": "string",
            "required": true,
            "description": "Source of the image revealed on the left of the divider"
          },
          {
            "name": "afterSrc",
            "type": "string",
            "required": true,
            "description": "Source of the image revealed on the right of the divider"
          },
          {
            "name": "beforeAlt",
            "type": "string",
            "required": true,
            "description": "Alt text for the before image"
          },
          {
            "name": "afterAlt",
            "type": "string",
            "required": true,
            "description": "Alt text for the after image"
          },
          {
            "name": "beforeLabel",
            "type": "string",
            "required": false,
            "description": "Corner label over the before side",
            "defaultValue": "'Before'"
          },
          {
            "name": "afterLabel",
            "type": "string",
            "required": false,
            "description": "Corner label over the after side",
            "defaultValue": "'After'"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Whether the corner labels render",
            "defaultValue": "true"
          },
          {
            "name": "handleLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the divider handle. Defaults to the two corner labels joined as \"Before and After comparison\"."
          },
          {
            "name": "handleValueText",
            "type": "((position: number) => string)",
            "required": false,
            "description": "Spoken value of the divider handle, given its whole-percent position. Defaults to the percentage followed by the before label in lower case."
          },
          {
            "name": "position",
            "type": "number",
            "required": false,
            "description": "Divider position as a percentage from the left (controlled)"
          },
          {
            "name": "defaultPosition",
            "type": "number",
            "required": false,
            "description": "Initial divider position for uncontrolled use",
            "defaultValue": "50"
          },
          {
            "name": "onPositionChange",
            "type": "((position: number) => void)",
            "required": false,
            "description": "Convenience callback receiving the divider position on every change"
          },
          {
            "name": "aspectRatio",
            "type": "string",
            "required": false,
            "description": "CSS aspect-ratio of the frame (both images are sized to cover it)",
            "defaultValue": "'16 / 10'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Input",
    "label": "Input",
    "slug": "input",
    "category": "forms",
    "description": "Text input with label, placeholder, icons, a prefix or suffix, a clear button, helper text, and error states.",
    "client": true,
    "importPath": "rift-ds/components/Input/Input",
    "barrel": "main",
    "exports": [
      {
        "component": "Input",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Input label text"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current value"
          },
          {
            "name": "type",
            "type": "\"number\" | \"search\" | \"text\" | \"tel\" | \"url\" | \"email\" | \"password\"",
            "required": false,
            "description": "Input type — curated subset; use a dedicated component for checkbox/radio/file",
            "values": [
              "email",
              "number",
              "password",
              "search",
              "tel",
              "text",
              "url"
            ],
            "defaultValue": "'text'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "variant",
            "type": "\"default\" | \"quiet\"",
            "required": false,
            "description": "The field's form. `quiet` draws no border or fill at rest, only the\nleading icon and the placeholder, and reveals the full field while it is\nhovered, focused or holds a value, or while the nearest ancestor marked\n`data-quiet-host` (a list row) is hovered. For a list where every row can\ntake an optional entry. An error always shows the full field.",
            "values": [
              "default",
              "quiet"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — shows error styling and message",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the input. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the input while the helper text keeps its place. Setting it marks the input invalid; Field's spec owns the wiring."
          },
          {
            "name": "prefix",
            "type": "ReactNode",
            "required": false,
            "description": "Text or a node inside the field before the value, read by a screen reader\nas part of the field (a currency symbol, `https://`, a country code). Not\nthe decorative `iconLeft`. Note: this shadows the native `prefix`\nattribute (an RDFa vocabulary), which Input does not expose."
          },
          {
            "name": "suffix",
            "type": "ReactNode",
            "required": false,
            "description": "Text or a node inside the field after the value, read by a screen reader as part of the field (a unit, `.com`, `%`). Not the decorative `iconRight`."
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "A control inside the field at its end, after the suffix: a show/hide button, a copy button. Unlike `suffix` it is not read as part of the field; it is a control of its own."
          },
          {
            "name": "clearable",
            "type": "boolean",
            "required": false,
            "description": "Show a clear button while the field holds a value. It empties the field, fires `onChange` and `onValueChange` with an empty value, then `onClear`, and returns focus to the field.",
            "defaultValue": "false"
          },
          {
            "name": "clearLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the clear button. Defaults to \"Clear\".",
            "defaultValue": "'Clear'"
          },
          {
            "name": "onClear",
            "type": "(() => void)",
            "required": false,
            "description": "Called after the clear button empties the field."
          },
          {
            "name": "iconLeft",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading icon — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "iconRight",
            "type": "string | ReactNode",
            "required": false,
            "description": "Trailing icon — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries (react-hook-form, Formik, TanStack Form) work unmodified."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorColorPicker",
    "label": "Inspector colour picker",
    "slug": "inspector-color-picker",
    "category": "inspector",
    "description": "One-row colour setting for inspector panels, with the hex and a round swatch at the bar's end and ColorPicker's own panel.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorColorPicker",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorColorPicker",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left. Also the start of the trigger's accessible name."
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current colour as a hex string — 3, 6 or 8 digit, with or without `#`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initial colour for uncontrolled use."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the colour as an uppercase hex string (`#RRGGBB`, or\n`#RRGGBBAA` when `showAlpha` and alpha is below 100%). Fires live while\ndragging, as in ColorPicker."
          },
          {
            "name": "showAlpha",
            "type": "boolean",
            "required": false,
            "description": "Add an alpha (opacity) slider to the panel and emit 8-digit hex when alpha is below 100%.",
            "defaultValue": "false"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "When set, a hidden input carries the current hex under this name, so the picker joins native form submission."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the wrapper.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorDropdown",
    "label": "Inspector dropdown",
    "slug": "inspector-dropdown",
    "category": "inspector",
    "description": "One-row select for inspector panels, with the name inside the bar and the library Dropdown's menu and font previews.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorDropdown",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorDropdown",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left. Also the dropdown's accessible name."
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Currently selected value, controlled. Leave undefined to let the\ndropdown keep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Selected value on first render when uncontrolled (`value` undefined)."
          },
          {
            "name": "options",
            "type": "DropdownOption[]",
            "required": true,
            "description": "Available options (flat list). Each option's `font` previews the face, as in Dropdown.",
            "typeRefs": [
              "DropdownOption"
            ]
          },
          {
            "name": "groups",
            "type": "DropdownOptionGroup[]",
            "required": false,
            "description": "Optional grouped options. When provided, renders groups with labels and separators.",
            "typeRefs": [
              "DropdownOptionGroup"
            ]
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Shown on the right when nothing is selected."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the dropdown is disabled.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the newly selected value."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the wrapper.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorInput",
    "label": "Inspector input",
    "slug": "inspector-input",
    "category": "inspector",
    "description": "One-row text field for inspector panels, with the name on the left and the value right-aligned in the bar.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorInput",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left, as the field's real <label>."
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current value."
          },
          {
            "name": "type",
            "type": "\"search\" | \"text\" | \"tel\" | \"url\" | \"email\"",
            "required": false,
            "description": "Input type: a curated subset of the single-line text types.",
            "values": [
              "email",
              "search",
              "tel",
              "text",
              "url"
            ],
            "defaultValue": "'text'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px (not the native character-width `size` attribute).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries work unmodified."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the bar rather than the <input>.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorSection",
    "label": "Inspector section",
    "slug": "inspector-section",
    "category": "inspector",
    "description": "Collapsible, titled run of inspector controls whose open body lets a dropdown menu open past its edge.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorSection",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorSection",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The section's heading, shown on its header row. Not the native tooltip `title` attribute."
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the section is expanded (controlled). Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether an uncontrolled section starts expanded.",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called with the next expanded state when the header is pressed."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The section's controls, stacked one rhythm apart."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the <section>.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorSegmentedControl",
    "label": "Inspector segments",
    "slug": "inspector-segmented-control",
    "category": "inspector",
    "description": "One-row choice for inspector panels, as native radios under a sliding pill. It fills its row: the label at one end, the choices at the other.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorSegmentedControl",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorSegmentedControl",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left. Names the radiogroup."
          },
          {
            "name": "options",
            "type": "InspectorSegment[]",
            "required": true,
            "description": "The choices, drawn left to right in the bar's end.",
            "typeRefs": [
              "InspectorSegment"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The selected value (controlled). Leave unset and use `defaultValue` for an uncontrolled set."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The starting selection for an uncontrolled set."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "The radios' shared `name`, for native form submission. Generated when unset."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Takes the whole set out of use.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the newly chosen value."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the bar.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorSlider",
    "label": "Inspector slider",
    "slug": "inspector-slider",
    "category": "inspector",
    "description": "One-row slider for inspector panels, where the whole bar is the control and its fill is the value.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorSlider",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorSlider",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left. Also the range's accessible name."
          },
          {
            "name": "value",
            "type": "number",
            "required": false,
            "description": "Current value (controlled). Leave unset and use `defaultValue` for an uncontrolled slider."
          },
          {
            "name": "defaultValue",
            "type": "number",
            "required": false,
            "description": "Starting value for an uncontrolled slider. Defaults to `min`."
          },
          {
            "name": "min",
            "type": "number",
            "required": false,
            "description": "Minimum value.",
            "defaultValue": "0"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Maximum value.",
            "defaultValue": "100"
          },
          {
            "name": "step",
            "type": "number",
            "required": false,
            "description": "Step increment. Also sets how many decimals the reading shows (0.02 reads \"0.50\").",
            "defaultValue": "1"
          },
          {
            "name": "format",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Formats the reading on the right, and the value a screen reader announces. Defaults to the step's precision."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px (not the native character-width `size` attribute).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValueChange",
            "type": "((value: number) => void)",
            "required": false,
            "description": "Convenience callback receiving the numeric value directly.\nFires alongside `onChange`, which keeps the standard React event signature."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the reading is written in when no `format` is given, such as `de-DE` (`0,5`). Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the bar rather than the <input>.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InspectorToggleSwitch",
    "label": "Inspector toggle switch",
    "slug": "inspector-toggle-switch",
    "category": "inspector",
    "description": "One-row switch for inspector panels, where the whole bar toggles and the track sits at its end.",
    "client": true,
    "importPath": "rift-ds/components/Inspector/InspectorToggleSwitch",
    "barrel": "main",
    "exports": [
      {
        "component": "InspectorToggleSwitch",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The setting's name, drawn inside the bar on the left. Also the switch's accessible name."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size, matching Button: `default` is 40px tall, `compact` 32px (not the native character-width `size` attribute).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onCheckedChange",
            "type": "((checked: boolean) => void)",
            "required": false,
            "description": "Convenience callback receiving the checked state directly.\nFires alongside `onChange`, which keeps the standard React event signature."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the bar rather than the <input>.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Instructions",
    "label": "Instructions",
    "slug": "instructions",
    "category": "data-display",
    "description": "Step-by-step guidance with numbered badges, connecting lines, and horizontal layout.",
    "client": false,
    "importPath": "rift-ds/components/Instructions/Instructions",
    "barrel": "main",
    "exports": [
      {
        "component": "Instructions",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Instructions title, rendered as a heading above the steps.\nNote: this shadows the native `title` tooltip attribute, which Instructions does not expose."
          },
          {
            "name": "steps",
            "type": "InstructionStep[]",
            "required": true,
            "description": "Array of instruction steps",
            "typeRefs": [
              "InstructionStep"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "direction",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Layout direction",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'vertical'"
          },
          {
            "name": "numbered",
            "type": "boolean",
            "required": false,
            "description": "What a step without an `icon` shows in its badge: its number when true\n(the default), a small dot when false. A step's own `icon` always wins.",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "InterruptCard",
    "label": "Interrupt card",
    "slug": "interrupt-card",
    "category": "ai",
    "description": "A human-in-the-loop checkpoint with a question from the agent and option buttons to decide.",
    "client": false,
    "importPath": "rift-ds/components/InterruptCard/InterruptCard",
    "barrel": "main",
    "exports": [
      {
        "component": "InterruptCard",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The question, e.g. \"Allow file edit?\".\nNote: this shadows the native `title` tooltip attribute, which InterruptCard does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "One line of context under the title."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "A Material Symbol name trailing the title, or any custom element. No icon by default."
          },
          {
            "name": "options",
            "type": "InterruptCardOption[]",
            "required": false,
            "description": "The choices, rendered as buttons left to right.",
            "typeRefs": [
              "InterruptCardOption"
            ]
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the chosen option's value."
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The already-chosen value. When set, the card renders its answered state:\nthe options give way to the chosen one's read-out, worded as the\ndecision made, in the status that choice records."
          },
          {
            "name": "answeredLabel",
            "type": "string",
            "required": false,
            "description": "Override the answered read-out's text (default: the chosen option's `answeredLabel`, then its label)."
          },
          {
            "name": "waitingLabel",
            "type": "string",
            "required": false,
            "description": "Visually hidden status announced while the card waits for a decision. Defaults to \"Waiting for your decision\".",
            "defaultValue": "'Waiting for your decision'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Detail slot between the description and the options — typically a\n`<ToolCall status=\"pending\">` showing what wants to run."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (fill, border, radius) when the card sits inside another panel that supplies the surface, such as AiButton's request panel.",
            "defaultValue": "false"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Kbd",
    "label": "Kbd",
    "slug": "kbd",
    "category": "data-display",
    "description": "A keyboard key rendered as a keycap, for shortcut hints in menus and prose.",
    "client": true,
    "importPath": "rift-ds/components/Kbd/Kbd",
    "barrel": "main",
    "exports": [
      {
        "component": "Kbd",
        "props": [
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Key size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The key legend — e.g. ⌘, K, Esc, Shift. Ignored when `keys` is set."
          },
          {
            "name": "keys",
            "type": "string",
            "required": false,
            "description": "A whole shortcut in the shortcut grammar (`mod+k`, `shift+?`, `g i`),\ndrawn as one keycap per key in the platform's legends: ⌘ K on a Mac,\nCtrl K elsewhere. The server draws the non-Apple legends and the browser\nsettles on its own after hydration.",
            "typeRefs": [
              "Shortcut"
            ]
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend `keys` is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard. Merged over the platform's defaults.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "LegendTile",
    "label": "Legend tile",
    "slug": "legend-tile",
    "category": "charts",
    "description": "The labelled value tile under a chart: a series dot, the series name, and its reading, on a soft neutral fill.",
    "client": false,
    "importPath": "rift-ds/components/LegendTile/LegendTile",
    "barrel": "main",
    "exports": [
      {
        "component": "LegendTile",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The series name shown above the value. Truncates with an ellipsis rather than wrapping."
          },
          {
            "name": "value",
            "type": "string | number",
            "required": true,
            "description": "The reading for this series. A number is written in `locale`;\npass a string when the value carries its own formatting or a unit."
          },
          {
            "name": "swatch",
            "type": "string",
            "required": false,
            "description": "Any CSS colour for the series dot — consumers typically pass a chart\npalette token, e.g. `var(--color-chart-series-1)`. When omitted, no dot\nrenders."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale a number `value` is written in, such as `de-DE`. Defaults to `en-US`.\nLegendTile can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Lightbox",
    "label": "Lightbox",
    "slug": "lightbox",
    "category": "overlays",
    "description": "Fullscreen media viewer on the shared overlay stack: deep scrim, caption chip, gallery stepping, trapped and restored focus.",
    "client": true,
    "importPath": "rift-ds/components/Lightbox/Lightbox",
    "barrel": "main",
    "exports": [
      {
        "component": "Lightbox",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the lightbox is open"
          },
          {
            "name": "onOpenChange",
            "type": "(open: boolean) => void",
            "required": true,
            "description": "Callback when the lightbox requests to close"
          },
          {
            "name": "src",
            "type": "string",
            "required": false,
            "description": "The image to show. Omit it when `children` supplies the media."
          },
          {
            "name": "alt",
            "type": "string",
            "required": false,
            "description": "Image alt text — also the panel's accessible name. Required whenever `src` is set."
          },
          {
            "name": "caption",
            "type": "string",
            "required": false,
            "description": "Optional caption shown in a chip under the media"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Custom media instead of `src` — a framework image component, a video, a\nlive embed. Sized by the same viewport bounds the plain image gets."
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether ESC, backdrop click, and the close button can dismiss",
            "defaultValue": "true"
          },
          {
            "name": "onPrev",
            "type": "(() => void)",
            "required": false,
            "description": "Steps to the previous item. Providing it renders the previous chevron and\narms the Left arrow key — the consumer owns the collection and the index."
          },
          {
            "name": "onNext",
            "type": "(() => void)",
            "required": false,
            "description": "Steps to the next item — the next chevron and the Right arrow key."
          },
          {
            "name": "viewerLabel",
            "type": "string",
            "required": false,
            "description": "The panel's accessible name when neither `alt` nor `caption` is set.",
            "defaultValue": "'Media viewer'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the close button.",
            "defaultValue": "'Close viewer'"
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous button, shown with `onPrev`.",
            "defaultValue": "'Previous'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next button, shown with `onNext`.",
            "defaultValue": "'Next'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the portal container, not the panel",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "LineChart",
    "label": "Line chart",
    "slug": "line-chart",
    "category": "charts",
    "description": "Multi-series line chart for trends over time, with per-series colours and a summary row.",
    "client": true,
    "importPath": "rift-ds/components/Chart/LineChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "LineChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects"
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'label'"
          },
          {
            "name": "series",
            "type": "LineSeriesConfig[]",
            "required": true,
            "description": "One or more line series to render",
            "typeRefs": [
              "LineSeriesConfig"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "LineChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header. An item that names a series through `seriesKey` carries that line's colour as a swatch.",
            "typeRefs": [
              "LineChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale."
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show the legend under a multi-series chart. On by default; a chart with one line never draws it.",
            "defaultValue": "true"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "onActiveChange",
            "type": "ChartActiveHandler",
            "required": false,
            "description": "Called when the active point changes: with the row of `data` under the\npointer or the keyboard cursor and its index, and with `null, null` once\nneither is on the plot. For a headline figure that follows the cursor.",
            "typeRefs": [
              "ChartActiveHandler"
            ]
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Link",
    "label": "Link",
    "slug": "link",
    "category": "typography",
    "description": "A text link inside a sentence, on its own, or skipping to the content, routed through the app's link component.",
    "client": false,
    "importPath": "rift-ds/components/Link/Link",
    "barrel": "main",
    "exports": [
      {
        "component": "Link",
        "props": [
          {
            "name": "href",
            "type": "string",
            "required": true,
            "description": "Where the link goes."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The link text."
          },
          {
            "name": "variant",
            "type": "\"inline\" | \"standalone\" | \"skip\"",
            "required": false,
            "description": "`inline` sits inside a sentence, underlined and in the sentence's colour; `standalone` stands on its own line or beside a control, in the tertiary action text colour and its own type face. Both are underlined. `skip` is a page's first link, \"Skip to content\": hidden until it takes focus from the keyboard, then shown pinned to the top of the page above everything, so a keyboard reader can pass the header and the navigation in one press. Point it at the main region's id.",
            "values": [
              "inline",
              "skip",
              "standalone"
            ],
            "defaultValue": "'inline'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The type size of a standalone or skip link: `default` the paragraph face, `compact` the small paragraph face. An inline link always takes the size of the text around it. Distinct from no native attribute of an anchor.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "external",
            "type": "boolean",
            "required": false,
            "description": "The link leaves the app: it opens in a new tab with `rel=\"noopener noreferrer\"`, carries an outward mark, and tells a screen reader it opens a new tab.",
            "defaultValue": "false"
          },
          {
            "name": "externalLabel",
            "type": "string",
            "required": false,
            "description": "Read after an external link's text, hidden from the eye. Defaults to \"(opens in a new tab)\".",
            "defaultValue": "'(opens in a new tab)'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Hold the link inert: it renders as text with `aria-disabled`, at the library's disabled treatment, and goes nowhere.",
            "defaultValue": "false"
          },
          {
            "name": "iconLeft",
            "type": "string | ReactNode",
            "required": false,
            "description": "A Material Symbol name or a node before the text. A directional glyph mirrors in a right-to-left context."
          },
          {
            "name": "iconRight",
            "type": "string | ReactNode",
            "required": false,
            "description": "A Material Symbol name or a node after the text. A directional glyph mirrors in a right-to-left context."
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one. An external link always renders a plain\n`<a>`.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "LinkList",
    "label": "Link list",
    "slug": "link-list",
    "category": "data-display",
    "description": "Linked items with logo, label, and subtitle.",
    "client": false,
    "importPath": "rift-ds/components/LinkList/LinkList",
    "barrel": "main",
    "exports": [
      {
        "component": "LinkList",
        "props": [
          {
            "name": "items",
            "type": "LinkListItem[]",
            "required": true,
            "description": "Links to render, in display order",
            "typeRefs": [
              "LinkListItem"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "List",
    "label": "List",
    "slug": "list",
    "category": "typography",
    "description": "Ordered and unordered lists marked with a disc, a number, a check, or an icon.",
    "client": false,
    "importPath": "rift-ds/components/List/List",
    "barrel": "main",
    "exports": [
      {
        "component": "List",
        "props": [
          {
            "name": "variant",
            "type": "\"plain\" | \"unordered\" | \"ordered\"",
            "required": false,
            "description": "`unordered` is a `ul`, `ordered` an `ol` whose order means something (steps), `plain` a `ul` with no markers and no indent.",
            "values": [
              "ordered",
              "plain",
              "unordered"
            ],
            "defaultValue": "'unordered'"
          },
          {
            "name": "marker",
            "type": "\"number\" | \"none\" | (string & {}) | \"disc\" | \"check\"",
            "required": false,
            "description": "The mark before each item: a disc, the item's number, the form controls' check, nothing, or a Material Symbol name (`star`, `bolt`). Defaults to the variant's own: disc, number, none."
          },
          {
            "name": "spacing",
            "type": "\"default\" | \"compact\" | \"relaxed\"",
            "required": false,
            "description": "The room between items: `compact` for dense lists, `relaxed` for items with descriptions.",
            "values": [
              "compact",
              "default",
              "relaxed"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The items' type size: `default` the paragraph face, `compact` the small paragraph face.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "start",
            "type": "number",
            "required": false,
            "description": "The number an ordered list counts from."
          },
          {
            "name": "reversed",
            "type": "boolean",
            "required": false,
            "description": "Count an ordered list down instead of up."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The items, each a `ListItem`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "ListItem",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The item's text."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A line of quieter text under the item."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "A Material Symbol name or a node that replaces this item's marker. A directional glyph mirrors in a right-to-left context."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MapCallout",
    "label": "Map callout",
    "slug": "map-callout",
    "category": "maps",
    "description": "The annotation beside a map point: a name in capitals over monospace readout lines.",
    "client": false,
    "importPath": "rift-ds/components/MapCallout/MapCallout",
    "barrel": "main",
    "exports": [
      {
        "component": "MapCallout",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The place's name, set in capitals: \"Santiago, CL\". Intentionally shadows\nthe native `title` tooltip attribute, which MapCallout does not expose."
          },
          {
            "name": "lines",
            "type": "ReactNode[]",
            "required": false,
            "description": "Readout lines under the title, in order: a status, a reading, a route.",
            "defaultValue": "[]"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Which way the text ranges. A callout sitting left of its marker ranges\nright so it hangs off the point; `start` is the ordinary reading order.",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MapLegend",
    "label": "Map legend",
    "slug": "map-legend",
    "category": "maps",
    "description": "The corner block of a map: its name, what it shows, and the key to its markers.",
    "client": false,
    "importPath": "rift-ds/components/MapLegend/MapLegend",
    "barrel": "main",
    "exports": [
      {
        "component": "MapLegend",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "The map's name, set above the key. Intentionally shadows the native\n`title` tooltip attribute, which MapLegend does not expose."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "One or two lines saying what the map shows."
          },
          {
            "name": "items",
            "type": "MapLegendItem[]",
            "required": false,
            "description": "The key itself: one row per marker kind.",
            "defaultValue": "[]",
            "typeRefs": [
              "MapLegendItem"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MaskedInput",
    "label": "Masked input",
    "slug": "masked-input",
    "category": "forms",
    "description": "A field that writes its value into a shape as it is typed, with a sensitive mode that hides it.",
    "client": true,
    "importPath": "rift-ds/components/MaskedInput/MaskedInput",
    "barrel": "main",
    "exports": [
      {
        "component": "MaskedInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text above the field."
          },
          {
            "name": "mask",
            "type": "Mask",
            "required": true,
            "description": "The shape of the value: a pattern where `#` takes a digit, `A` a letter and `*` either (`'(###) ###-####'`), or a function from the raw characters to the shown text. `MASK_PRESETS` holds common patterns.",
            "typeRefs": [
              "Mask"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The raw value, the characters without the mask's separators (`\"5550100199\"`) (controlled). Pair with `onValueChange`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The raw value the field starts with (uncontrolled).",
            "defaultValue": "''"
          },
          {
            "name": "onValueChange",
            "type": "((value: string, formatted: string) => void)",
            "required": false,
            "description": "Called with the raw value and the shown text as the reader types. Fires alongside the native `onChange`."
          },
          {
            "name": "sensitive",
            "type": "boolean",
            "required": false,
            "description": "Hide the value as dots until it is revealed: a tax ID, a card number. Defaults `autoComplete` to `off`.",
            "defaultValue": "false"
          },
          {
            "name": "revealable",
            "type": "boolean",
            "required": false,
            "description": "Add a show and hide button to a sensitive field.",
            "defaultValue": "false"
          },
          {
            "name": "revealed",
            "type": "boolean",
            "required": false,
            "description": "Whether a sensitive value is shown (controlled). Pair with `onRevealedChange`."
          },
          {
            "name": "defaultRevealed",
            "type": "boolean",
            "required": false,
            "description": "Whether a sensitive value starts shown (uncontrolled). Defaults to false.",
            "defaultValue": "false"
          },
          {
            "name": "onRevealedChange",
            "type": "((revealed: boolean) => void)",
            "required": false,
            "description": "Called with the new state when the reader shows or hides the value, or it hides itself."
          },
          {
            "name": "visibleTail",
            "type": "number",
            "required": false,
            "description": "How many of the last characters of a hidden value stay readable while the field is not focused, so a reader can tell which card it is. Defaults to 0.",
            "defaultValue": "0"
          },
          {
            "name": "autoHideAfter",
            "type": "number | boolean",
            "required": false,
            "description": "Hide a revealed value again after this many milliseconds, or after the library's reveal timeout with `true`. Off by default.",
            "defaultValue": "false"
          },
          {
            "name": "showLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the reveal button while the value is hidden. Defaults to \"Show\".",
            "defaultValue": "'Show'"
          },
          {
            "name": "hideLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the reveal button while the value is shown. Defaults to \"Hide\".",
            "defaultValue": "'Hide'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text below the field."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message under the field; setting it marks the field invalid."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state without a message of its own."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "The form field name. The form receives the raw value through a hidden input, never the shown text."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the wrapper.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MegaMenu",
    "label": "Mega menu",
    "slug": "mega-menu",
    "category": "navigation",
    "description": "A wide navigation panel of icon rows with descriptions, beside an optional featured card.",
    "client": false,
    "importPath": "rift-ds/components/MegaMenu/MegaMenu",
    "barrel": "main",
    "exports": [
      {
        "component": "MegaMenu",
        "props": [
          {
            "name": "open",
            "type": "boolean",
            "required": true,
            "description": "Whether the panel shows. Controlled by design: the host owns the\ntriggers that open it, so it owns this state too. A closed panel fades\nout and is `inert`, so its links leave the tab order."
          },
          {
            "name": "items",
            "type": "MegaMenuItem[]",
            "required": true,
            "description": "The link rows, in columns of at least four. A column grows taller before\nthe grid adds one, up to three columns beside a showcase and four without.",
            "typeRefs": [
              "MegaMenuItem"
            ]
          },
          {
            "name": "showcase",
            "type": "MegaMenuShowcase",
            "required": false,
            "description": "A featured card in its own column beside the link grid.",
            "typeRefs": [
              "MegaMenuShowcase"
            ]
          },
          {
            "name": "currentHref",
            "type": "string",
            "required": false,
            "description": "The path of the page being viewed. A row whose `href` is this path, or a\nparent of it, is marked as the current page."
          },
          {
            "name": "onNavigate",
            "type": "(() => void)",
            "required": false,
            "description": "Called when any link in the panel is followed, so a host can close it."
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component every link renders through, so a router's link (Next.js\n`Link`) navigates without a reload. The panel is server-renderable, so it\ncannot read a `LinkProvider`; a client host resolves one and passes it\nhere. Defaults to `<a>`.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the panel.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Mention",
    "label": "Mention",
    "slug": "mention",
    "category": "ai",
    "description": "An inline reference to an entity or a skill, with the menu that @ or / opens while typing and the tag it leaves in the message.",
    "client": true,
    "importPath": "rift-ds/components/Mention/Mention",
    "barrel": "main",
    "exports": [
      {
        "component": "Mention",
        "props": [
          {
            "name": "trigger",
            "type": "string",
            "required": false,
            "description": "The character that opened the mention, drawn a step quieter than the name.",
            "defaultValue": "'@'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The name: a person, a file, a skill."
          }
        ]
      },
      {
        "component": "MentionMenu",
        "props": [
          {
            "name": "items",
            "type": "MentionItem[]",
            "required": true,
            "description": "The items to list, already filtered and ordered.",
            "typeRefs": [
              "MentionItem"
            ]
          },
          {
            "name": "activeId",
            "type": "string",
            "required": false,
            "description": "The `id` of the highlighted item: the one Enter would choose."
          },
          {
            "name": "onActiveChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with an item's `id` when the pointer moves onto it."
          },
          {
            "name": "onSelect",
            "type": "((item: MentionItem) => void)",
            "required": false,
            "description": "Fires with the item a person chose.\nNote: this replaces the native `onSelect` text-selection event, which MentionMenu does not expose.",
            "typeRefs": [
              "MentionItem"
            ]
          },
          {
            "name": "query",
            "type": "string",
            "required": false,
            "description": "The text typed so far. The part of each label that matches it is drawn stronger.",
            "defaultValue": "''"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the list.",
            "defaultValue": "'Suggestions'"
          },
          {
            "name": "emptyText",
            "type": "ReactNode",
            "required": false,
            "description": "Shown in place of the list when `items` is empty. Without it an empty menu renders nothing."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "MentionText",
        "props": [
          {
            "name": "text",
            "type": "string",
            "required": true,
            "description": "The plain text, exactly as it was typed or sent."
          },
          {
            "name": "sources",
            "type": "MentionSource[]",
            "required": true,
            "description": "The sources whose items count as mentions in this text.",
            "typeRefs": [
              "MentionSource"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Menubar",
    "label": "Menu bar",
    "slug": "menubar",
    "category": "navigation",
    "description": "A persistent row of menus, like an app's File, Edit and View, with arrow keys along the bar.",
    "client": true,
    "importPath": "rift-ds/components/Menubar/Menubar",
    "barrel": "main",
    "exports": [
      {
        "component": "Menubar",
        "props": [
          {
            "name": "menus",
            "type": "MenubarMenu[]",
            "required": true,
            "description": "The menus, in order along the bar.",
            "typeRefs": [
              "MenubarMenu"
            ]
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the bar.",
            "defaultValue": "'Menu bar'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Trigger and menu size.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Key names for the shortcut hints in every menu, for a keyboard other than English (passed to each DropdownMenu).",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MessageActions",
    "label": "Message actions",
    "slug": "message-actions",
    "category": "ai",
    "description": "An icon-button row for message-level actions like copy, retry, and feedback.",
    "client": false,
    "importPath": "rift-ds/components/MessageActions/MessageActions",
    "barrel": "main",
    "exports": [
      {
        "component": "MessageActions",
        "props": [
          {
            "name": "items",
            "type": "MessageAction[]",
            "required": true,
            "description": "The actions, rendered left to right.",
            "typeRefs": [
              "MessageAction"
            ]
          },
          {
            "name": "onActionClick",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the pressed action's id."
          },
          {
            "name": "showTooltips",
            "type": "boolean",
            "required": false,
            "description": "Wrap each button in a Tooltip showing its label. The label stays as `aria-label` either way.",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "MessageCard",
    "label": "Message card",
    "slug": "message-card",
    "category": "ai",
    "description": "A structured rich-content card embedded in a chat message, with media, title, body, and actions.",
    "client": false,
    "importPath": "rift-ds/components/MessageCard/MessageCard",
    "barrel": "main",
    "exports": [
      {
        "component": "MessageCard",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Card heading.\nNote: this shadows the native `title` tooltip attribute, which MessageCard does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "One or two lines under the title."
          },
          {
            "name": "media",
            "type": "ReactNode",
            "required": false,
            "description": "Top media slot — an image or chart, inset from the card edges with its own rounded corners."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Small icon trailing the title at the row's end — a Material Symbol name, or any custom element."
          },
          {
            "name": "meta",
            "type": "string",
            "required": false,
            "description": "Free-text metadata line, e.g. a domain or date, so callers keep their own formatting."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Action row rendered in a footer outside the body — small secondary or\ntertiary Buttons, mirroring ToolCall's actions footer."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Body content between the description and the footer — rich content, a Prose block, an AttachmentGroup."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Meter",
    "label": "Meter",
    "slug": "meter",
    "category": "feedback",
    "description": "Level indicator for a known quantity, with a status-coloured fill and an optional value readout.",
    "client": false,
    "importPath": "rift-ds/components/Meter/Meter",
    "barrel": "main",
    "exports": [
      {
        "component": "Meter",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": false,
            "description": "Current level",
            "defaultValue": "0"
          },
          {
            "name": "min",
            "type": "number",
            "required": false,
            "description": "Lower bound of the range",
            "defaultValue": "0"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Upper bound of the range",
            "defaultValue": "100"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Visible label naming what is measured, doubling as the meter's accessible\nname. A native `aria-label` takes precedence, and with neither the meter\nis announced as \"Level\"."
          },
          {
            "name": "showValue",
            "type": "boolean",
            "required": false,
            "description": "Shows the value readout on the trailing edge of the label row",
            "defaultValue": "false"
          },
          {
            "name": "valueText",
            "type": "string",
            "required": false,
            "description": "Readout override — replaces the default percentage, spoken via aria-valuetext"
          },
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Status role colouring the fill",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'info'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (bar height)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the default percentage readout is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ModelPicker",
    "label": "Model picker",
    "slug": "model-picker",
    "category": "ai",
    "description": "A model selector for chat surfaces, with per-model descriptions and an optional effort row.",
    "client": true,
    "importPath": "rift-ds/components/ModelPicker/ModelPicker",
    "barrel": "main",
    "exports": [
      {
        "component": "ModelPicker",
        "props": [
          {
            "name": "models",
            "type": "ModelPickerModel[]",
            "required": true,
            "description": "The models on offer, in display order.",
            "typeRefs": [
              "ModelPickerModel"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Selected model value for controlled use. Pair with `onValueChange`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initially selected model value for uncontrolled use. Defaults to the first model."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the newly selected model's value."
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Text the trigger shows when no model is selected, and the trigger's\naccessible name when no `aria-label` is passed. Defaults to \"Choose a model\".",
            "defaultValue": "'Choose a model'"
          },
          {
            "name": "effort",
            "type": "string",
            "required": false,
            "description": "Selected effort level for controlled use. Setting this (or `defaultEffort`)\nis what makes the effort row appear at all."
          },
          {
            "name": "defaultEffort",
            "type": "string",
            "required": false,
            "description": "Initially selected effort level for uncontrolled use."
          },
          {
            "name": "onEffortChange",
            "type": "((effort: string) => void)",
            "required": false,
            "description": "Fires with the newly selected effort value."
          },
          {
            "name": "effortOptions",
            "type": "ModelPickerEffortOption[]",
            "required": false,
            "description": "The effort levels on offer. Defaults to low, medium and high.",
            "defaultValue": "[\n  { label: 'Low', value: 'low' },\n  { label: 'Medium', value: 'medium' },\n  { label: 'High', value: 'high' },\n]",
            "typeRefs": [
              "ModelPickerEffortOption"
            ]
          },
          {
            "name": "listLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the model list in the open panel.",
            "defaultValue": "'Model'"
          },
          {
            "name": "effortLabel",
            "type": "string",
            "required": false,
            "description": "Heading of the effort row, which is also the accessible name of its radio group.",
            "defaultValue": "'Effort'"
          },
          {
            "name": "placement",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "Which side of the trigger the panel opens on. In a composer pinned to the bottom of the screen, use `top`.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'bottom'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Trigger size, on the row-control scale: `default` is 40px, `compact` 32px, so it lines up with the fields and buttons beside it.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the whole control is disabled.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "NotificationCenter",
    "label": "Notification centre",
    "slug": "notification-center",
    "category": "feedback",
    "description": "A persistent notification inbox with unread count, filter tabs, and per-item actions.",
    "client": true,
    "importPath": "rift-ds/components/NotificationCenter/NotificationCenter",
    "barrel": "main",
    "exports": [
      {
        "component": "NotificationCenter",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Heading shown in the header.\nNote: this shadows the native `title` tooltip attribute, which NotificationCenter does not expose.",
            "defaultValue": "'Notifications'"
          },
          {
            "name": "unreadCount",
            "type": "number",
            "required": false,
            "description": "How many notifications are unread, shown as a badge beside the title (only announced when filter tabs carry the count). Omit to hide it."
          },
          {
            "name": "unreadCountLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The unread count's text, given the count. Defaults to \"<count> unread\".",
            "defaultValue": "(count) => `${count} unread`"
          },
          {
            "name": "tabsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the filter tablist. Defaults to \"<title> filters\"."
          },
          {
            "name": "onMarkAllRead",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when Mark all as read is chosen from the header's options menu.\nThe item is disabled while `unreadCount` is zero."
          },
          {
            "name": "markAllLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's mark-all-read item. Default \"Mark all as read\".",
            "defaultValue": "'Mark all as read'"
          },
          {
            "name": "onMarkAllUnread",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when Mark all as unread is chosen from the header's options menu,\nthe item after Mark all as read. Disabled while the list is empty."
          },
          {
            "name": "markAllUnreadLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's mark-all-unread item. Default \"Mark all as unread\".",
            "defaultValue": "'Mark all as unread'"
          },
          {
            "name": "onClearAll",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when Clear all is chosen from the header's options menu, a destructive item that empties the inbox."
          },
          {
            "name": "clearAllLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's clear-all item. Default \"Clear all\".",
            "defaultValue": "'Clear all'"
          },
          {
            "name": "menuItems",
            "type": "DropdownMenuEntry[]",
            "required": false,
            "description": "More items for the header's options menu, after Mark all as read and\nbefore Clear all, such as notification settings or a link to the full\npage.",
            "defaultValue": "[]",
            "typeRefs": [
              "DropdownMenuEntry"
            ]
          },
          {
            "name": "optionsLabel",
            "type": "string",
            "required": false,
            "description": "The options button's accessible name and tooltip. Default \"Notification options\".",
            "defaultValue": "'Notification options'"
          },
          {
            "name": "tabs",
            "type": "NotificationCenterTab[]",
            "required": false,
            "description": "Filter tabs under the header, each with an optional count.",
            "typeRefs": [
              "NotificationCenterTab"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Value of the active filter tab, for controlled use. Leave it undefined to\nlet the component keep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Value of the tab active on first render when the tabs are uncontrolled.\nFalls back to the first tab."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the newly selected tab's value."
          },
          {
            "name": "activeTab",
            "type": "string",
            "required": false,
            "description": "Legacy name for `value`; `value` wins when both are set.",
            "deprecated": "Use `value` instead."
          },
          {
            "name": "defaultTab",
            "type": "string",
            "required": false,
            "description": "Legacy name for `defaultValue`; `defaultValue` wins when both are set.",
            "deprecated": "Use `defaultValue` instead."
          },
          {
            "name": "onTabChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change callback; fires alongside `onValueChange`.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "onSeeAll",
            "type": "(() => void)",
            "required": false,
            "description": "Opens the full list of notifications. When given (or `seeAllHref`), a\nfooter under the list carries a See all button."
          },
          {
            "name": "seeAllHref",
            "type": "string",
            "required": false,
            "description": "Opens the full list at this address instead: the See all button becomes a link."
          },
          {
            "name": "seeAllLabel",
            "type": "string",
            "required": false,
            "description": "The See all button's label. Default \"See all\".",
            "defaultValue": "'See all'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the See all link renders with, such as Next.js's `Link`.\nWins over a LinkProvider's; a plain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there are no children — defaults to a built-in empty state."
          },
          {
            "name": "emptyStateLabels",
            "type": "Partial<Pick<EmptyStateProps, \"title\" | \"description\">>",
            "required": false,
            "description": "The built-in empty state's copy, merged over the English defaults: title\n\"Nothing new\", description \"Notifications will collect here as they\narrive.\" Ignored when `emptyState` is set.",
            "typeRefs": [
              "EmptyStateProps"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the tab counts are written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "maxVisibleItems",
            "type": "number",
            "required": false,
            "description": "How many rows the list shows at full height before it scrolls: up to\nsix by default, whatever their heights, with no scrollbar; from the\nseventh on, the list stays as tall as its first six and the rest are a\nscroll away behind a thin scrollbar. Pass `Infinity` to show every row\nand let the host bound the panel.",
            "defaultValue": "6"
          },
          {
            "name": "roundMarks",
            "type": "boolean",
            "required": false,
            "description": "Draws every mark in the rows (an Avatar, an icon tile, a logo) as a true\ncircle whatever the theme's radius, through the shared mark hook,\n`--ds-mark-radius`, as Table's `roundMarks` does. On by default; pass\n`false` to give the marks the theme's own radius.",
            "defaultValue": "true"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds three placeholder rows, a mark beside two lines, in the list while the notifications are being fetched. The header, tabs and footer stay.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The notifications, newest first — typically NotificationItems."
          }
        ]
      },
      {
        "component": "NotificationItem",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "One-line headline, e.g. who did what. A title longer than the row is\ncut with an ellipsis and keeps its full text as the hover tooltip; put\nthe detail in the copy, which wraps in full.\nNote: this shadows the native `title` tooltip attribute, which NotificationItem does not expose."
          },
          {
            "name": "time",
            "type": "string",
            "required": false,
            "description": "When it happened, as already-formatted text like \"2m\" or \"Mon\"."
          },
          {
            "name": "unread",
            "type": "boolean",
            "required": false,
            "description": "Marks the notification as not yet read: a dot beside the time, an emphasised title, and the title and copy in the primary text colour.",
            "defaultValue": "false"
          },
          {
            "name": "unreadLabel",
            "type": "string",
            "required": false,
            "description": "Visually hidden text announcing the unread dot. Defaults to \"Unread\".",
            "defaultValue": "'Unread'"
          },
          {
            "name": "media",
            "type": "string | ReactNode",
            "required": false,
            "description": "Leading visual: a Material Symbol name (string), drawn on an icon tile,\nor a custom element with a ground of its own, such as an Avatar or a\nlogo tile. A mark never stands bare in a row."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Action row under the body: compact Buttons, each with a leading icon, in one of three forms, the\nprimary, the neutral primary (`variant=\"primary\" tone=\"neutral\"`) or\nthe neutral secondary (`variant=\"secondary\" tone=\"neutral\"`)."
          },
          {
            "name": "onSelect",
            "type": "(() => void)",
            "required": false,
            "description": "Opens the notification. The title becomes a button whose hit area\ncovers the whole row, so the row hovers and clicks as one; the action\nrow stays clickable on its own. Replaces the native `onSelect`\nattribute, which fires on text selection inside an input."
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Opens the notification at this address instead: the title becomes a link covering the row."
          },
          {
            "name": "onDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Clears this one notification, as the last item of the row's options\nmenu. The row fades and folds shut first, and this fires once it has\ngone, so the rows under it slide up instead of jumping. With any of `onDismiss`, `onMarkRead`, `onMarkUnread` or\n`menuItems`, a compact options button takes the place of the time and\nthe unread dot at the row's end while the row is hovered or holds focus,\nabove the row's own click; on a touch screen it always shows, beside\nthem."
          },
          {
            "name": "dismissItemLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's dismiss item. Default \"Dismiss\".",
            "defaultValue": "'Dismiss'"
          },
          {
            "name": "dismissLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "No longer drawn: the dismiss is an item of the row's options menu,\nlabelled by `dismissItemLabel`.",
            "deprecated": "Use `dismissItemLabel` and `optionsLabel` instead."
          },
          {
            "name": "onMarkRead",
            "type": "(() => void)",
            "required": false,
            "description": "Marks this one notification as read: the first item of the row's options menu while the item is `unread`."
          },
          {
            "name": "markReadLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's mark-as-read item. Default \"Mark as read\".",
            "defaultValue": "'Mark as read'"
          },
          {
            "name": "onMarkUnread",
            "type": "(() => void)",
            "required": false,
            "description": "Marks this one notification as unread again: the first item of the row's options menu once the item is read."
          },
          {
            "name": "markUnreadLabel",
            "type": "string",
            "required": false,
            "description": "The options menu's mark-as-unread item. Default \"Mark as unread\".",
            "defaultValue": "'Mark as unread'"
          },
          {
            "name": "menuItems",
            "type": "DropdownMenuEntry[]",
            "required": false,
            "description": "More items for the row's options menu, after the read item and before\nDismiss: repeat the row's `actions` here, so every action is in the\nmenu as well as on the row.",
            "defaultValue": "[]",
            "typeRefs": [
              "DropdownMenuEntry"
            ]
          },
          {
            "name": "optionsLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "The options button's accessible name and tooltip, from the title. Default \"Options for <title>\".",
            "defaultValue": "(itemTitle: string) => `Options for ${itemTitle}`"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the row's link renders with, such as Next.js's `Link`, so\nit navigates through the app's router. Wins over a LinkProvider's; a\nplain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Supporting copy under the title."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "NumberInput",
    "label": "Number input",
    "slug": "number-input",
    "category": "forms",
    "description": "Numeric field with increment and decrement steppers and min/max clamping.",
    "client": true,
    "importPath": "rift-ds/components/NumberInput/NumberInput",
    "barrel": "main",
    "exports": [
      {
        "component": "NumberInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Input label text"
          },
          {
            "name": "value",
            "type": "number | \"\"",
            "required": false,
            "description": "Current value (controlled). Pass an empty string for an empty field"
          },
          {
            "name": "defaultValue",
            "type": "number",
            "required": false,
            "description": "Initial value (uncontrolled)"
          },
          {
            "name": "min",
            "type": "number",
            "required": false,
            "description": "Minimum allowed value — steppers stop here, and typed values clamp to it on blur"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Maximum allowed value — steppers stop here, and typed values clamp to it on blur"
          },
          {
            "name": "step",
            "type": "number",
            "required": false,
            "description": "Amount each stepper click (or arrow key) changes the value by",
            "defaultValue": "1"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring."
          },
          {
            "name": "onValueChange",
            "type": "((value: number | null) => void)",
            "required": false,
            "description": "Convenience callback receiving the numeric value directly — `null` when\nthe field is empty or unparseable. Fires on typing alongside `onChange`\n(which keeps the standard React event signature so form libraries work\nunmodified) and also on stepper clicks, where no native change event exists."
          },
          {
            "name": "decreaseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the decrement stepper button. Defaults to \"Decrease value\".",
            "defaultValue": "'Decrease value'"
          },
          {
            "name": "increaseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the increment stepper button. Defaults to \"Increase value\".",
            "defaultValue": "'Increase value'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "OrgChart",
    "label": "Org chart",
    "slug": "org-chart",
    "category": "data-display",
    "description": "Who reports to whom: each person a card with their avatar, name and role, their reports in a row beneath.",
    "client": false,
    "importPath": "rift-ds/components/OrgChart/OrgChart",
    "barrel": "main",
    "exports": [
      {
        "component": "OrgChart",
        "props": [
          {
            "name": "root",
            "type": "OrgChartNode",
            "required": true,
            "description": "The person at the top, with everyone under them.",
            "typeRefs": [
              "OrgChartNode"
            ]
          },
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The chart's name, read before the people in it (\"Design team\")."
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the people's links render with, such as Next.js's `Link`,\nso they navigate through the app's router; a plain `<a>` when unset.\nThis component can render on the server, so it never reads a\nLinkProvider: pass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PageHeader",
    "label": "Page header",
    "slug": "page-header",
    "category": "layout",
    "description": "The top of a page: its breadcrumb, title, description and actions, folding the actions under the text when narrow.",
    "client": false,
    "importPath": "rift-ds/components/PageHeader/PageHeader",
    "barrel": "main",
    "exports": [
      {
        "component": "PageHeader",
        "props": [
          {
            "name": "title",
            "type": "ReactNode",
            "required": true,
            "description": "The page's title, its heading.\nNote: this shadows the native `title` tooltip attribute, which PageHeader does not expose."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A sentence under the title on what the page is for or what it holds."
          },
          {
            "name": "breadcrumb",
            "type": "BreadcrumbItem[]",
            "required": false,
            "description": "The trail above the title, from the top of the app to this page; the last item is this page and takes no `href`.",
            "typeRefs": [
              "BreadcrumbItem"
            ]
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "The page's own actions at the end of the title row: one primary Button, a secondary or two. On a narrow page they take the row under the text."
          },
          {
            "name": "headingLevel",
            "type": "1 | 2",
            "required": false,
            "description": "The heading's place in the outline. The page's title is its `h1`; a header inside a tab or a pane can be an `h2`.",
            "values": [
              "1",
              "2"
            ],
            "defaultValue": "1"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the breadcrumb's links render with, such as Next.js's\n`Link`, so they navigate through the app's router; a plain `<a>` when\nunset. This component can render on the server, so it never reads a\nLinkProvider: pass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Pagination",
    "label": "Pagination",
    "slug": "pagination",
    "category": "navigation",
    "description": "Numbered page navigation with ellipses and a compact readout, or links to the previous and next page of a sequence.",
    "client": true,
    "importPath": "rift-ds/components/Pagination/Pagination",
    "barrel": "main",
    "exports": [
      {
        "component": "Pagination",
        "props": [
          {
            "name": "variant",
            "type": "\"numbered\" | \"adjacent\"",
            "required": false,
            "description": "The pager's form. `numbered` (the default) steps through numbered pages\nof one list. `adjacent` links to the page before and after this one in\na sequence (a guide's chapters, a set of articles) as two cards naming\nthem, and takes `previous` and `next` instead of page numbers.",
            "values": [
              "adjacent",
              "numbered"
            ],
            "defaultValue": "'numbered'"
          },
          {
            "name": "previous",
            "type": "PaginationLink",
            "required": false,
            "description": "The page before this one, for the `adjacent` form. Leave it out on the first page.",
            "typeRefs": [
              "PaginationLink"
            ]
          },
          {
            "name": "next",
            "type": "PaginationLink",
            "required": false,
            "description": "The page after this one, for the `adjacent` form. Leave it out on the last page.",
            "typeRefs": [
              "PaginationLink"
            ]
          },
          {
            "name": "previousText",
            "type": "string",
            "required": false,
            "description": "The eyebrow over the previous page's title in the `adjacent` form.",
            "defaultValue": "'Previous'"
          },
          {
            "name": "nextText",
            "type": "string",
            "required": false,
            "description": "The eyebrow over the next page's title in the `adjacent` form.",
            "defaultValue": "'Next'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component that renders the `adjacent` form's links, such as Next.js's `Link`. Defaults to the nearest LinkProvider's, else a plain `<a>`.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "page",
            "type": "number",
            "required": false,
            "description": "Current page (1-based), for a controlled pager. Leave it undefined to let\nthe component keep its own page, seeded from `defaultPage`."
          },
          {
            "name": "defaultPage",
            "type": "number",
            "required": false,
            "description": "Page shown on first render when the pager is uncontrolled (1-based)",
            "defaultValue": "1"
          },
          {
            "name": "pageCount",
            "type": "number",
            "required": false,
            "description": "Total number of pages. Required for the `numbered` form; the `adjacent` form ignores it."
          },
          {
            "name": "onPageChange",
            "type": "((page: number) => void)",
            "required": false,
            "description": "Called with the page the user requests"
          },
          {
            "name": "siblingCount",
            "type": "number",
            "required": false,
            "description": "Pages shown on each side of the current page",
            "defaultValue": "1"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size — compact swaps the numbers for a \"Page X of Y\" readout",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the nav landmark.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "previousLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the previous-page arrow",
            "defaultValue": "'Previous page'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the next-page arrow",
            "defaultValue": "'Next page'"
          },
          {
            "name": "pageLabel",
            "type": "((page: number) => string)",
            "required": false,
            "description": "Accessible name of a numbered page button, given its page number",
            "defaultValue": "(page: number) => `Page ${page}`"
          },
          {
            "name": "readoutLabel",
            "type": "((page: number, pageCount: number) => string)",
            "required": false,
            "description": "Text of the compact size's readout, given the current page and the page count",
            "defaultValue": "(page: number, pageCount: number) => `Page ${page} of ${pageCount}`"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the page numbers is written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Panel",
    "label": "Panel",
    "slug": "panel",
    "category": "layout",
    "description": "The plain dashboard surface: a rounded container with padding and a gap, borderless unless it needs an edge.",
    "client": false,
    "importPath": "rift-ds/components/Panel/Panel",
    "barrel": "main",
    "exports": [
      {
        "component": "Panel",
        "props": [
          {
            "name": "padding",
            "type": "\"none\" | \"default\" | \"compact\"",
            "required": false,
            "description": "Interior padding: 'default' uses --padding-500, 'compact' uses --padding-400, 'none' removes it",
            "values": [
              "compact",
              "default",
              "none"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "bordered",
            "type": "boolean",
            "required": false,
            "description": "Draws the container border the Widget tile wears. Pass it whenever the panel sits on a surface of its own fill, such as an app's content surface or a theme whose page matches the panel, so a KPI tile or a chart card keeps a visible edge.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Panel content"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PaymentCard",
    "label": "Payment card",
    "slug": "payment-card",
    "category": "data-display",
    "description": "The face of a payment card at a card’s aspect ratio, with the brand, last four digits, holder, expiry and a frozen state.",
    "client": false,
    "importPath": "rift-ds/components/PaymentCard/PaymentCard",
    "barrel": "main",
    "exports": [
      {
        "component": "PaymentCard",
        "props": [
          {
            "name": "brand",
            "type": "ReactNode",
            "required": true,
            "description": "The issuer's wordmark or logo, at the top start of the face. Text, or a\nnode such as an `<img>` with its own alt text. When it is text it also\nopens the card's accessible name."
          },
          {
            "name": "holderName",
            "type": "string",
            "required": true,
            "description": "The name printed on the card, at the bottom start."
          },
          {
            "name": "last4",
            "type": "string",
            "required": true,
            "description": "The last four digits of the card number, drawn as `•• 5555`."
          },
          {
            "name": "expiry",
            "type": "PaymentCardExpiry",
            "required": false,
            "description": "When the card expires, written in `locale` as a two-digit month and year.",
            "typeRefs": [
              "PaymentCardExpiry"
            ]
          },
          {
            "name": "network",
            "type": "ReactNode",
            "required": false,
            "description": "The card network's mark at the bottom end, such as a logo `<img>` with its alt text."
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "A tier or kind printed at the top end, such as \"Plus\" or \"Virtual\"."
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "The face's colour: `default` is the solid inverse face a card reads as\nin a wallet, `neutral` a quieter face on the container ramp.",
            "values": [
              "default",
              "neutral"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "frozen",
            "type": "boolean",
            "required": false,
            "description": "Draws the card frozen: the face dimmed under a lock and the frozen label.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The face's width step; the height follows from the card's aspect ratio.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the expiry is written in, such as `ar-EG`. Defaults to\n`en-US`. This component can render from a Server Component, so it takes\nthe prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "endingInLabel",
            "type": "string",
            "required": false,
            "description": "Read before the last four digits, out of sight. Default \"ending in\".",
            "defaultValue": "'ending in'"
          },
          {
            "name": "expiresLabel",
            "type": "string",
            "required": false,
            "description": "Read before the expiry, out of sight. Default \"Expires\".",
            "defaultValue": "'Expires'"
          },
          {
            "name": "frozenLabel",
            "type": "string",
            "required": false,
            "description": "Shown over a frozen face. Default \"Frozen\".",
            "defaultValue": "'Frozen'"
          },
          {
            "name": "cardLabel",
            "type": "((parts: PaymentCardLabelParts) => string)",
            "required": false,
            "description": "The card's accessible name, written from its parts. Default: the brand\nwhen it is text, then \"card ending in 5555, Jordan Reyes\".",
            "defaultValue": "({ brand, holderName, last4 }: PaymentCardLabelParts) =>\n  `${brand ? `${brand} card` : 'Card'} ending in ${last4}, ${holderName}`",
            "typeRefs": [
              "PaymentCardLabelParts"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the face",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PieChart",
    "label": "Pie chart",
    "slug": "pie-chart",
    "category": "charts",
    "description": "Proportional share of a whole as a pie or donut, with per-slice colours.",
    "client": true,
    "importPath": "rift-ds/components/Chart/PieChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "PieChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "PieSlice[]",
            "required": true,
            "description": "Array of slices",
            "typeRefs": [
              "PieSlice"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "innerRadius",
            "type": "string | number",
            "required": false,
            "description": "Inner radius for a donut (0 for a solid pie): pixels, or a percentage of the room the plot has, such as `'60%'`, so the hole scales with the chart.",
            "defaultValue": "0"
          },
          {
            "name": "outerRadius",
            "type": "string | number",
            "required": false,
            "description": "Outer radius: pixels, or a percentage of the room the plot has once the header and legend take theirs. Defaults to `'90%'`, so the pie fits any `height` without running into its legend.",
            "defaultValue": "'90%'"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show legend",
            "defaultValue": "true"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PinInput",
    "label": "Pin input",
    "slug": "pin-input",
    "category": "forms",
    "description": "Segmented one-time-code input with auto-advance, paste support, and completion callback.",
    "client": true,
    "importPath": "rift-ds/components/PinInput/PinInput",
    "barrel": "main",
    "exports": [
      {
        "component": "PinInput",
        "props": [
          {
            "name": "length",
            "type": "number",
            "required": false,
            "description": "Number of cells, one character each",
            "defaultValue": "6"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current code (controlled) — character at index n renders in cell n"
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initial code (uncontrolled)"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the joined code whenever any cell changes.\nThere is no single native `onChange` here: the control is a group of\none-character inputs, so the value callback is the primary API."
          },
          {
            "name": "onComplete",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires once when every cell is filled, with the complete code"
          },
          {
            "name": "mask",
            "type": "boolean",
            "required": false,
            "description": "Render cells as password fields, hiding the entered characters",
            "defaultValue": "false"
          },
          {
            "name": "format",
            "type": "\"numeric\" | \"alphanumeric\"",
            "required": false,
            "description": "Accepted characters — `numeric` rejects non-digits and sets a numeric keyboard",
            "values": [
              "alphanumeric",
              "numeric"
            ],
            "defaultValue": "'numeric'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text rendered above the cells; also names the group for screen readers"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message displayed below the cells"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — recolours cell borders and the helper text",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the whole control is disabled",
            "defaultValue": "false"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the joined code submits with an enclosing form\nthrough a hidden input, nothing while disabled. The cells themselves\ncarry no name."
          },
          {
            "name": "cellLabel",
            "type": "((position: number, count: number) => string)",
            "required": false,
            "description": "Accessible name of each cell, given its 1-based position and the cell count.\nDefaults to \"Digit <position> of <count>\" for the numeric format and\n\"Character <position> of <count>\" for alphanumeric."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the cells",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PixelAvatar",
    "label": "Pixel avatar",
    "slug": "pixel-avatar",
    "category": "data-display",
    "description": "A generated character mark drawn from a name: the same name is always the same pixel creature in the same ink.",
    "client": false,
    "importPath": "rift-ds/components/PixelAvatar/PixelAvatar",
    "barrel": "main",
    "exports": [
      {
        "component": "PixelAvatar",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "The seed. The same name always draws the same character in the same\nink, so a project, workspace or thread has its mark the moment it has a\nname, with nothing designed or stored for it."
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\" | \"xl\"",
            "required": false,
            "description": "Rendered size, on the icon scale (`--icon-size-500/600/800/1200` — 20, 24, 32 and 48px), so the character seats wherever an icon does.",
            "values": [
              "lg",
              "md",
              "sm",
              "xl"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "ink",
            "type": "PixelInk",
            "required": false,
            "description": "Overrides the ink the name picks (1 to 6, the `--color-pixel-ink-*`\ntokens). A name's own ink is one of six, so two neighbours can land on\nthe same one; a host drawing a list passes each row's entry from\n`distinctPixelInks` here to keep them apart. The character's shape still\ncomes from the name.",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "typeRefs": [
              "PixelInk"
            ]
          },
          {
            "name": "variant",
            "type": "\"plain\" | \"tile\"",
            "required": false,
            "description": "`plain` draws the character alone; `tile` seats it on a rounded wash of its own ink, for a larger standalone mark.",
            "values": [
              "plain",
              "tile"
            ],
            "defaultValue": "'plain'"
          },
          {
            "name": "round",
            "type": "boolean",
            "required": false,
            "description": "With `variant=\"tile\"`, draws the tile as a true circle whatever the theme's radius. A container's `roundMarks` (Table, DataTable) does the same for every tile inside it.",
            "defaultValue": "false"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name. Omit it when the mark sits beside the name it was\ndrawn from, which is the usual case: the character is then decorative\nand hidden from assistive technology. Given, the root becomes an image\nwith this label."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Popover",
    "label": "Popover",
    "slug": "popover",
    "category": "overlays",
    "description": "Contextual overlay panel with click and hover triggers, positioned relative to its anchor.",
    "client": true,
    "importPath": "rift-ds/components/Popover/Popover",
    "barrel": "main",
    "exports": [
      {
        "component": "Popover",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "Trigger element"
          },
          {
            "name": "content",
            "type": "ReactNode",
            "required": true,
            "description": "Popover content. Replaces the native `content` attribute, which only\nmeans something on a `<meta>` element."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "surface",
            "type": "\"menu\" | \"panel\"",
            "required": false,
            "description": "The panel's surface. `panel` (the default) is the content panel: a\n16px inset and the container border. `menu` is DropdownMenu's own\nsurface (its 4px inset, input border and corner), for a popover that\nsits among menus and should read as one of them, such as a table\ntoolbar's sort or column panel.",
            "values": [
              "menu",
              "panel"
            ],
            "defaultValue": "'panel'"
          },
          {
            "name": "position",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Preferred position. `left` and `right` are screen sides; `start` and `end` follow the reading direction, so `end` opens to the right in English and to the left in Arabic.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'bottom'"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Which edge of the trigger the panel lines up with, on the top and bottom sides. `start` and `end` follow the reading direction. Defaults to `start`.",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "trigger",
            "type": "\"hover\" | \"click\"",
            "required": false,
            "description": "Trigger mode",
            "values": [
              "click",
              "hover"
            ],
            "defaultValue": "'click'"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the popover is open (controlled mode)"
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the popover starts open when uncontrolled",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Callback when open state changes"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the trigger and the panel. A native `aria-label` wins when both are passed, and names those two rather than the wrapper; a trigger whose own label, `aria-label` or text is not part of it keeps its own name, and the label names the panel alone. With neither, the panel is named \"Popover\".",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes for the popover's root wrapper, which holds the trigger and the panel",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ProgressBar",
    "label": "Progress bar",
    "slug": "progress-bar",
    "category": "feedback",
    "description": "Horizontal bar indicating completion progress, with an optional percentage label.",
    "client": false,
    "importPath": "rift-ds/components/ProgressBar/ProgressBar",
    "barrel": "main",
    "exports": [
      {
        "component": "ProgressBar",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": false,
            "description": "Current progress value (0–100)",
            "defaultValue": "0"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Size of the bar",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "showLabel",
            "type": "boolean",
            "required": false,
            "description": "Show percentage label",
            "defaultValue": "false"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the bar, saying what is loading. A native `aria-label` wins when both are passed; with neither, the bar is named \"Progress\".",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the percentage label is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ProgressiveBlur",
    "label": "Progressive blur",
    "slug": "progressive-blur",
    "category": "effects",
    "description": "A backdrop blur that dissolves along one edge, with an optional page tint that fades in.",
    "client": false,
    "importPath": "rift-ds/components/ProgressiveBlur/ProgressiveBlur",
    "barrel": "main",
    "exports": [
      {
        "component": "ProgressiveBlur",
        "props": [
          {
            "name": "side",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "The side the blur is anchored to, as Drawer names its edge: fully\nfrosted there, dissolving to clear toward the opposite side. `top` sits\nbehind a header, `bottom` behind a toolbar or a footer bar.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "tinted",
            "type": "boolean",
            "required": false,
            "description": "Whether the page-surface tint shows over the blur. It fades on change,\nso a header can bring it in once the page has scrolled; the blur\nitself never fades.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the root.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "PromptSuggestions",
    "label": "Prompt suggestions",
    "slug": "prompt-suggestions",
    "category": "ai",
    "description": "Tappable prompt suggestions to start or steer a conversation, as a scrolling or wrapping row, a stack, tiles, cards or a numbered list.",
    "client": true,
    "importPath": "rift-ds/components/PromptSuggestions/PromptSuggestions",
    "barrel": "main",
    "exports": [
      {
        "component": "PromptSuggestions",
        "props": [
          {
            "name": "suggestions",
            "type": "PromptSuggestion[]",
            "required": true,
            "description": "The suggestions to render, in order.",
            "typeRefs": [
              "PromptSuggestion"
            ]
          },
          {
            "name": "onValueChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the tapped suggestion's `id`, one acknowledgment beat after the tap — the chosen chip pulses and its siblings dim first, so the choice is seen even when selection unmounts the row."
          },
          {
            "name": "layout",
            "type": "\"list\" | \"wrap\" | \"scroll\" | \"stack\" | \"tiles\" | \"cards\"",
            "required": false,
            "description": "How the suggestions are arranged. `scroll` is one line that scrolls\nsideways behind edge fades. `wrap` runs them across as many lines as\nthey need, for empty-state hero placements. `stack` gives each one its\nown line, for narrow columns where a wrapped row breaks unevenly and\nthe ragged right edge reads as an accident. `tiles` and `cards` leave\nthe chip behind for an empty-state home screen: `tiles` is an even row\nof quiet blocks, each an icon over a label and its `description`;\n`cards` gives each suggestion a tinted cover holding its icon, with the\nlabel and description beneath. Both fold to fewer columns as their own\nwidth narrows. `list` gathers them into one panel of full-width rows,\neach a coloured dot (or its icon), the label and its description on one\nline, for a short set of examples under a composer.",
            "values": [
              "cards",
              "list",
              "scroll",
              "stack",
              "tiles",
              "wrap"
            ]
          },
          {
            "name": "numbered",
            "type": "boolean",
            "required": false,
            "description": "Number the `list` rows 1 to 9, each with its digit as a keycap at the\nrow's end, and let that digit pick the row from anywhere on the page\noutside a text field. Other layouts ignore it, and rows past the ninth\ncarry no number. Two numbered lists on one page share the digits, and\nthe one mounted last answers them.",
            "defaultValue": "false"
          },
          {
            "name": "listRows",
            "type": "\"inline\" | \"stacked\"",
            "required": false,
            "description": "How a `list` row lays out its words. `inline` (the default) sets the\ndescription beside the label on one line, dropping it under the label\nonly where the row runs out of room; `stacked` always sets the label\nover its description, for longer descriptions or a calmer list. Other\nlayouts ignore it.",
            "values": [
              "inline",
              "stacked"
            ],
            "defaultValue": "'inline'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "A short line over the suggestions, such as \"Start from an example\". It\nnames the list for assistive technology in place of `aria-label`. Set,\nthe title and the list are wrapped in a group, which becomes the root:\nthe ref, `className` and every other prop land on the group, so spacing\nand placement apply to the whole set. Shadows the native `title`\nattribute, which this element does not use as a tooltip."
          },
          {
            "name": "shortcutLabel",
            "type": "string",
            "required": false,
            "description": "The digits' description in a keyboard-shortcuts help list, for a numbered list. Defaults to \"Pick a suggestion\".",
            "defaultValue": "'Pick a suggestion'"
          },
          {
            "name": "wrap",
            "type": "boolean",
            "required": false,
            "description": "Legacy alias for `layout=\"wrap\"`; ignored when `layout` is set.",
            "defaultValue": "false",
            "deprecated": "Use `layout` instead, which also covers `stack`."
          },
          {
            "name": "pending",
            "type": "boolean",
            "required": false,
            "description": "The suggestions are still being generated: shimmer placeholder pills\nhold their place, matching the current size's chip geometry so nothing\nshifts when the real chips land. While pending the given `suggestions`\nare not rendered, the placeholders are hidden from assistive technology,\nand the row reports `aria-busy` instead.",
            "defaultValue": "false"
          },
          {
            "name": "pendingCount",
            "type": "number",
            "required": false,
            "description": "How many placeholder pills the pending state holds space with.",
            "defaultValue": "3"
          },
          {
            "name": "entrance",
            "type": "boolean",
            "required": false,
            "description": "Play the staggered pop-in when the items mount. On by default; a host\nre-showing a set that has already landed (reopening a panel over the\nsame suggestions) turns it off, so the chips stand where they were\ninstead of arriving twice.",
            "defaultValue": "true"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Row scale. `default` sits at the body-paragraph scale, so a suggestion\nreads at the same weight as the messages it will become; `compact` is\nthe quieter row for placements alongside a live conversation.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The `id` of the suggestion already taken. Set, the row becomes the\nrecord of that choice: the taken suggestion outlined solid in the\nstrongest ink, the rest faded behind a dashed line, and none of them\ntappable any more. The same treatment QuestionCard gives a pick. For a row that stays\non screen after use, such as the follow-ups under an earlier answer."
          },
          {
            "name": "chosenLabel",
            "type": "string",
            "required": false,
            "description": "Visually hidden text read after the taken suggestion once `value` is set. Defaults to \"(chosen)\".",
            "defaultValue": "'(chosen)'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the list. Defaults to \"Suggested prompts\"; a native `aria-label` wins when both are passed.",
            "defaultValue": "'Suggested prompts'",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Prose",
    "label": "Prose",
    "slug": "prose",
    "category": "ai",
    "description": "Token-styled typography for rendered markdown and rich agent output.",
    "client": false,
    "importPath": "rift-ds/components/Prose/Prose",
    "barrel": "main",
    "exports": [
      {
        "component": "Prose",
        "props": [
          {
            "name": "size",
            "type": "\"default\" | \"sm\"",
            "required": false,
            "description": "Body scale. `sm` maps paragraphs, lists and code to the small paragraph tokens for dense chat contexts.",
            "values": [
              "default",
              "sm"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "tableSize",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Density of the tables inside: `compact` tightens the cell padding to the library Table's compact step, for long or dense tables.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The rendered markup to style — the output of whatever markdown renderer the consumer uses."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "QuestionCard",
    "label": "Question card",
    "slug": "question-card",
    "category": "ai",
    "description": "An agent's question with answers to pick: one or several, a set asked a step at a time, kept as a record once answered.",
    "client": true,
    "importPath": "rift-ds/components/QuestionCard/QuestionCard",
    "barrel": "main",
    "exports": [
      {
        "component": "QuestionCard",
        "props": [
          {
            "name": "questions",
            "type": "QuestionCardQuestion[]",
            "required": true,
            "description": "The questions, asked one at a time when there is more than one.",
            "typeRefs": [
              "QuestionCardQuestion"
            ]
          },
          {
            "name": "values",
            "type": "QuestionCardAnswer[]",
            "required": false,
            "description": "The answers already given. When set, the card renders its answered\nstate and stops taking input: the options stay where they were, the\npicked ones marked and the rest dimmed, so the record of the choice\nstays in place. An empty array records a skip.",
            "typeRefs": [
              "QuestionCardAnswer"
            ]
          },
          {
            "name": "onValuesChange",
            "type": "((answers: QuestionCardAnswer[]) => void)",
            "required": false,
            "description": "Fires with every question's answer once the last one is given.",
            "typeRefs": [
              "QuestionCardAnswer"
            ]
          },
          {
            "name": "onSkip",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the person declines to answer. Its presence is what shows the Skip button."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "The moment to answer has passed: the options stay on screen, dimmed and inert, under a line saying so.",
            "defaultValue": "false"
          },
          {
            "name": "labels",
            "type": "Partial<QuestionCardLabels>",
            "required": false,
            "description": "Replacement copy for the words the card draws itself.",
            "typeRefs": [
              "QuestionCardLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "QuestionSummary",
        "props": [
          {
            "name": "items",
            "type": "QuestionSummaryItem[]",
            "required": true,
            "description": "The questions and their answers, in the order they were asked.",
            "typeRefs": [
              "QuestionSummaryItem"
            ]
          },
          {
            "name": "missingLabel",
            "type": "string",
            "required": false,
            "description": "What stands in the answer's place for a question left without one.",
            "defaultValue": "'No answer'"
          },
          {
            "name": "variant",
            "type": "\"plain\" | \"card\"",
            "required": false,
            "description": "`card` draws the summary in its own hairline frame, as a set's record\nunder the reply that asked it. `plain` drops the frame, for a surface\nthat brings its own, such as the message bubble that sent the answers.",
            "values": [
              "card",
              "plain"
            ],
            "defaultValue": "'card'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Quote",
    "label": "Quote",
    "slug": "quote",
    "category": "data-display",
    "description": "Blockquotes and pull-quotes with attribution.",
    "client": false,
    "importPath": "rift-ds/components/Quote/Quote",
    "barrel": "main",
    "exports": [
      {
        "component": "Quote",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The quote text"
          },
          {
            "name": "attribution",
            "type": "string",
            "required": false,
            "description": "Who said it, e.g. \"Jordan Reyes\""
          },
          {
            "name": "detail",
            "type": "string",
            "required": false,
            "description": "Context under the attribution, e.g. \"Design Lead, Northlight\""
          },
          {
            "name": "variant",
            "type": "\"default\" | \"pull\"",
            "required": false,
            "description": "`default` is an inline blockquote; `pull` is a large display pull-quote",
            "values": [
              "default",
              "pull"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "RadarChart",
    "label": "Radar chart",
    "slug": "radar-chart",
    "category": "charts",
    "description": "Multi-axis comparison of series across categories on a radial grid.",
    "client": true,
    "importPath": "rift-ds/components/Chart/RadarChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "RadarChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects — each should have a category key and one or more value keys"
          },
          {
            "name": "categoryKey",
            "type": "string",
            "required": false,
            "description": "Key in data for the category labels on each axis",
            "defaultValue": "'subject'"
          },
          {
            "name": "series",
            "type": "RadarSeriesConfig[]",
            "required": true,
            "description": "One or more radar series to render",
            "typeRefs": [
              "RadarSeriesConfig"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "RadialChart",
    "label": "Radial chart",
    "slug": "radial-chart",
    "category": "charts",
    "description": "Concentric progress rings for completion and KPI readouts.",
    "client": true,
    "importPath": "rift-ds/components/Chart/RadialChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "RadialChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "RadialDataItem[]",
            "required": true,
            "description": "Array of data items — each renders as a concentric ring",
            "typeRefs": [
              "RadialDataItem"
            ]
          },
          {
            "name": "maxValue",
            "type": "number",
            "required": false,
            "description": "Maximum value for the radial scale (100 = percentage)",
            "defaultValue": "100"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "innerRadius",
            "type": "number",
            "required": false,
            "description": "Inner radius of the innermost ring",
            "defaultValue": "40"
          },
          {
            "name": "outerRadius",
            "type": "number",
            "required": false,
            "description": "Outer radius of the outermost ring",
            "defaultValue": "140"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show legend",
            "defaultValue": "true"
          },
          {
            "name": "centerLabel",
            "type": "string",
            "required": false,
            "description": "Headline printed in the donut hole, e.g. \"46%\"; pairs best with showLegend false, since the legend shifts the rings above centre"
          },
          {
            "name": "centerSublabel",
            "type": "string",
            "required": false,
            "description": "Small caption under the centre headline"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "RadioButton",
    "label": "Radio button",
    "slug": "radio-button",
    "category": "forms",
    "description": "Radio button and radio group with vertical and horizontal layouts, animated dot indicator.",
    "client": true,
    "importPath": "rift-ds/components/RadioButton/RadioButton",
    "barrel": "main",
    "exports": [
      {
        "component": "RadioButton",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message rendered under the label text"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — recolours the helper text. Deliberately no `aria-invalid`:\nARIA does not allow it on `role=\"radio\"`; group-level errors carry it on\nthe radiogroup via RadioGroup's `error`.",
            "defaultValue": "false"
          },
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether this radio is selected",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the radio is disabled",
            "defaultValue": "false"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Value for this radio option, passed to the callbacks and submitted under `name`. A form reads \"on\", the native radio's, when it is omitted."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with this radio's value when selected"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the radio submits its `value` with an\nenclosing form through a hidden input while checked, nothing otherwise\nor while disabled, as a native radio does. Grouping stays React state\n(`RadioGroup` passes its own `name` to every option, so exactly one\nentry submits)."
          }
        ]
      },
      {
        "component": "RadioGroup",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Group label"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text rendered below the group. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the group invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the group while the helper text keeps its place. Setting it marks the group invalid; Field's spec owns the wiring."
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Marks the group required and renders the required marker on its label",
            "defaultValue": "false"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Currently selected value, controlled. Leave undefined to let the group\nkeep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Selected value on first render when uncontrolled (`value` undefined)."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the checked option's `value` submits with an\nenclosing form through one hidden input, as a native radio set does; a\ndisabled option submits nothing.\nGrouping itself stays React state (`value`/`onValueChange`)."
          },
          {
            "name": "options",
            "type": "{ label: string; value: string; disabled?: boolean | undefined; description?: string | undefined; }[]",
            "required": true,
            "description": "Radio options. A `description` is a line under the option's label, drawn as its helper text."
          },
          {
            "name": "direction",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Layout direction",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'vertical'"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the newly selected value"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          }
        ]
      },
      {
        "component": "RadioIndicator",
        "props": [
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether the circle shows its dot.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Rating",
    "label": "Rating",
    "slug": "rating",
    "category": "forms",
    "description": "Star-scale rating or a thumbs up and down verdict, with keyboard selection and a read-only mode.",
    "client": true,
    "importPath": "rift-ds/components/Rating/Rating",
    "barrel": "main",
    "exports": [
      {
        "component": "Rating",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": false,
            "description": "Current rating (controlled). 0 means no rating."
          },
          {
            "name": "defaultValue",
            "type": "number",
            "required": false,
            "description": "Initial rating for uncontrolled use. 0 means no rating.",
            "defaultValue": "0"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Number of steps on the scale",
            "defaultValue": "5"
          },
          {
            "name": "onValueChange",
            "type": "((value: number) => void)",
            "required": false,
            "description": "Convenience callback receiving the new rating directly.\nFires on every selection, including a clear back to 0 via `allowClear`."
          },
          {
            "name": "readOnly",
            "type": "boolean",
            "required": false,
            "description": "Display-only mode — renders the current rating with no interaction",
            "defaultValue": "false"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the control is disabled",
            "defaultValue": "false"
          },
          {
            "name": "allowClear",
            "type": "boolean",
            "required": false,
            "description": "Selecting the already-selected step clears the rating back to 0",
            "defaultValue": "false"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Glyph drawn for each step — Material Symbol name (string) or custom element (ReactNode). A string glyph solidifies on filled steps via the font's fill axis; a custom element should draw with `currentColor` so the filled colour still reads.",
            "defaultValue": "'star'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the group, and the base of each step's label (in the `thumbs` form the group's name only; each thumb is named by `upLabel` or `downLabel`)",
            "defaultValue": "'Rating'"
          },
          {
            "name": "valueLabel",
            "type": "((value: number, max: number) => string)",
            "required": false,
            "description": "The spoken value, given a step (or, in `readOnly` mode, the current\nrating) and `max`. Defaults to \"3 out of 5\". It follows `label` and a\ncolon, as in \"Rating: 3 out of 5\".",
            "defaultValue": "(value: number, max: number) => `${value} out of ${max}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "variant",
            "type": "\"stars\" | \"thumbs\"",
            "required": false,
            "description": "The scale's form. `stars` (the default) is a row of `max` steps that\nfill up to the value. `thumbs` is a two-way verdict, a thumb up and a\nthumb down, for a quick \"Was this helpful?\": value 1 is up, 2 is down,\n0 is no answer yet, and `max`, `icon` and `valueLabel` are ignored.",
            "values": [
              "stars",
              "thumbs"
            ],
            "defaultValue": "'stars'"
          },
          {
            "name": "upLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the thumb up in the `thumbs` form.",
            "defaultValue": "'Yes'"
          },
          {
            "name": "downLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the thumb down in the `thumbs` form.",
            "defaultValue": "'No'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Reasoning",
    "label": "Reasoning",
    "slug": "reasoning",
    "category": "ai",
    "description": "A model's thinking, disclosed behind a one-line summary and collapsed once it finishes.",
    "client": true,
    "importPath": "rift-ds/components/Reasoning/Reasoning",
    "barrel": "main",
    "exports": [
      {
        "component": "Reasoning",
        "props": [
          {
            "name": "streaming",
            "type": "boolean",
            "required": false,
            "description": "The model is still producing the trace. Opens the panel and shimmers the summary.",
            "defaultValue": "false"
          },
          {
            "name": "duration",
            "type": "number",
            "required": false,
            "description": "Seconds spent reasoning, shown in the summary once complete."
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Override the summary line in every state. By default it reports the streaming state and the duration through the three labels below."
          },
          {
            "name": "thinkingLabel",
            "type": "string",
            "required": false,
            "description": "The summary while reasoning streams. Defaults to \"Thinking\".",
            "defaultValue": "'Thinking'"
          },
          {
            "name": "durationLabel",
            "type": "((seconds: number) => string)",
            "required": false,
            "description": "The summary once complete with a duration, given the seconds. Defaults to \"Thought for <n>s\".",
            "defaultValue": "(seconds: number) => `Thought for ${seconds}s`"
          },
          {
            "name": "doneLabel",
            "type": "string",
            "required": false,
            "description": "The summary once complete with no duration. Defaults to \"Thought process\".",
            "defaultValue": "'Thought process'"
          },
          {
            "name": "summary",
            "type": "ReactNode",
            "required": false,
            "description": "Replace the summary text with custom content — typically an AgentStatus,\npairing the live indicator with the trace disclosure. The node owns its\nown appearance and announcement, so Reasoning's shimmer and live region\nstand down."
          },
          {
            "name": "summaryOnly",
            "type": "boolean",
            "required": false,
            "description": "Render the summary line alone, with no chevron, no trigger, and no\npanel — for a model that reports what it is doing but produces no trace\nto read. A disclosure that opens onto nothing is a promise the component\ncannot keep, so it stops being one.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Text scale, paired with ChatMessage's sizes: `default` matches default\nmessage text, `compact` matches compact message text.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Open state for controlled use. Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Open state for uncontrolled use. Defaults to open while `streaming`."
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires whenever the panel opens or closes, from a click or from the stream ending."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The reasoning trace."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ResourceTimeline",
    "label": "Resource timeline",
    "slug": "resource-timeline",
    "category": "data-display",
    "description": "Hours within one day: a row per person or resource and a bar from each start to its end, on an axis of hours.",
    "client": false,
    "importPath": "rift-ds/components/ResourceTimeline/ResourceTimeline",
    "barrel": "main",
    "exports": [
      {
        "component": "ResourceTimeline",
        "props": [
          {
            "name": "rows",
            "type": "ResourceTimelineRow[]",
            "required": true,
            "description": "The rows, top to bottom.",
            "typeRefs": [
              "ResourceTimelineRow"
            ]
          },
          {
            "name": "startHour",
            "type": "number",
            "required": false,
            "description": "The first hour the axis shows, 0 to 23. Defaults to 6.",
            "defaultValue": "6"
          },
          {
            "name": "endHour",
            "type": "number",
            "required": false,
            "description": "The hour the axis ends at, 1 to 24. Defaults to 22.",
            "defaultValue": "22"
          },
          {
            "name": "now",
            "type": "string",
            "required": false,
            "description": "A line at this time (`HH:MM`), such as the time now."
          },
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The timeline's name, read before its rows (\"Bookings, Tuesday 4 March\")."
          },
          {
            "name": "rowHeaderLabel",
            "type": "string",
            "required": false,
            "description": "The header of the label column. Defaults to \"Name\".",
            "defaultValue": "'Name'"
          },
          {
            "name": "onBarClick",
            "type": "((bar: ResourceTimelineBar, row: ResourceTimelineRow) => void)",
            "required": false,
            "description": "Called with the bar and its row when a bar is pressed; bars are buttons only when it is set.",
            "typeRefs": [
              "ResourceTimelineBar",
              "ResourceTimelineRow"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the times are written in, such as `de-DE`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder rows, a label line beside placeholder bars on the hour grid, while the rows are being fetched: as many as `rows` holds, or four when it is empty. The axis stays.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "RichDropdown",
    "label": "Rich dropdown",
    "slug": "rich-dropdown",
    "category": "forms",
    "description": "Dropdown's rich sibling: options preview their own heading face, body face, and key colour.",
    "client": true,
    "importPath": "rift-ds/components/RichDropdown/RichDropdown",
    "barrel": "main",
    "exports": [
      {
        "component": "RichDropdown",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Field label text"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Placeholder when no value selected",
            "defaultValue": "'Select an option'"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Selected option value for controlled use. Pair with `onValueChange`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initially selected option value for uncontrolled use."
          },
          {
            "name": "options",
            "type": "RichDropdownOption[]",
            "required": true,
            "description": "The options on offer, in display order.",
            "typeRefs": [
              "RichDropdownOption"
            ]
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is required",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the newly selected option's value."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the selected option's `value` submits with an\nenclosing form through a hidden input (nothing while no value is set,\nnothing while disabled), as Combobox does. Also the fallback for the\nelement id (`id || name || label`)."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ScatterChart",
    "label": "Scatter chart",
    "slug": "scatter-chart",
    "category": "charts",
    "description": "Plots point clusters across two axes to show correlation and distribution.",
    "client": true,
    "importPath": "rift-ds/components/Chart/ScatterChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "ScatterChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "datasets",
            "type": "ScatterDatasetConfig[]",
            "required": true,
            "description": "One or more scatter datasets to plot",
            "typeRefs": [
              "ScatterDatasetConfig"
            ]
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'x'"
          },
          {
            "name": "yKey",
            "type": "string",
            "required": false,
            "description": "Key in data for y-axis values",
            "defaultValue": "'y'"
          },
          {
            "name": "xLabel",
            "type": "string",
            "required": false,
            "description": "Display label for x-axis",
            "defaultValue": "'X'"
          },
          {
            "name": "yLabel",
            "type": "string",
            "required": false,
            "description": "Display label for y-axis",
            "defaultValue": "'Y'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale."
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SectionTitle",
    "label": "Section title",
    "slug": "section-title",
    "category": "layout",
    "description": "Heading with a divider line and optional trailing content for organising page sections.",
    "client": false,
    "importPath": "rift-ds/components/SectionTitle/SectionTitle",
    "barrel": "main",
    "exports": [
      {
        "component": "SectionTitle",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "Section heading text.\nNote: this shadows the native `title` tooltip attribute, which SectionTitle does not expose."
          },
          {
            "name": "trailing",
            "type": "ReactNode",
            "required": false,
            "description": "Optional trailing content (count, badge, metadata)"
          },
          {
            "name": "divider",
            "type": "boolean",
            "required": false,
            "description": "Whether to draw the bottom divider line. Set false above content that draws its own lines (bordered tables, calendars), so the section separates by whitespace alone.",
            "defaultValue": "true"
          },
          {
            "name": "anchor",
            "type": "string | boolean",
            "required": false,
            "description": "Give the heading an id and a \"#\" link to itself, shown on hover and\nfocus, as Heading's `anchor` does. `true` makes the id from the title;\na string sets it. The id lands on the heading, not the root, so an\n`id` passed through goes to the root and the link targets the anchor."
          },
          {
            "name": "anchorLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "Accessible name of the anchor link, given the title. Defaults to \"Link to <title>\".",
            "defaultValue": "(text) => `Link to ${text}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SegmentedControl",
    "label": "Segmented control",
    "slug": "segmented-control",
    "category": "actions",
    "description": "Pill-style toggle between related views with keyboard navigation and icon support.",
    "client": true,
    "importPath": "rift-ds/components/SegmentedControl/SegmentedControl",
    "barrel": "main",
    "exports": [
      {
        "component": "SegmentedControl",
        "props": [
          {
            "name": "segments",
            "type": "Segment[]",
            "required": true,
            "description": "Array of segments",
            "typeRefs": [
              "Segment"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Value of the active segment, for a controlled control. Leave it undefined\nto let the component keep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Value of the segment active on first render when the control is\nuncontrolled. Falls back to the first enabled segment."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the value of the segment the user selects"
          },
          {
            "name": "activeSegment",
            "type": "string",
            "required": false,
            "description": "Legacy name for `value`.",
            "deprecated": "Use `value` instead."
          },
          {
            "name": "onSegmentChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change callback; fires alongside `onValueChange`.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "Colour of the active segment: `default` takes the action colour, `neutral`\nfills it grey, for a set whose selection should not carry the action\ncolour's weight.",
            "values": [
              "default",
              "neutral"
            ]
          },
          {
            "name": "variant",
            "type": "\"neutral\" | \"primary\"",
            "required": false,
            "description": "Legacy name for `tone`, from before colour moved onto its own prop:\n`primary` is `tone=\"default\"`.",
            "values": [
              "neutral",
              "primary"
            ],
            "deprecated": "Use `tone` instead."
          },
          {
            "name": "fullWidth",
            "type": "boolean",
            "required": false,
            "description": "Full width — segments fill container",
            "defaultValue": "false"
          },
          {
            "name": "collapse",
            "type": "boolean",
            "required": false,
            "description": "Shed parts rather than overflow when the container is too narrow for the\nstrip. The control measures its own natural widths and drops to labels\nalone, then to icons alone, in that order — the label carries the\nmeaning, so the icon goes first. It only falls to icons when every\nsegment has one, and hidden labels stay in the accessibility tree, so\nnothing loses its name. Off by default; the control overflows as before.",
            "defaultValue": "false"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Show each segment's label beside its icon. Set it to `false` for an\nicon-only strip: each label becomes its segment's tooltip on hover and\nkeyboard focus and stays the segment's name in the accessibility tree,\nand a segment without an icon keeps its label on screen. Defaults to\n`true`.",
            "defaultValue": "true"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the strip.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "cycle",
            "type": "boolean",
            "required": false,
            "description": "Draw one circle in place of the strip, for a seat with room for a single\ncontrol (a collapsed rail's foot, a condensed header's actions): it shows\nthe current segment's glyph (a segment without an icon shows its label's\nfirst character), each press steps to the next enabled segment, round\nagain, and the current label is its tooltip. Its accessible name comes\nfrom `cycleLabel`. ThemeToggle's `cycle` is this form.",
            "defaultValue": "false"
          },
          {
            "name": "cycleLabel",
            "type": "((current: string, next: string) => string)",
            "required": false,
            "description": "The cycle circle's accessible name, from the current segment's label and the next one's. Default: the control's `aria-label`, then both, as in \"View: List. Switch to Grid\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SelectionCard",
    "label": "Selection card",
    "slug": "selection-card",
    "category": "data-display",
    "description": "Large option cards for high-visibility choices like settings and onboarding, with radio, checkbox or per-card toggle indicators.",
    "client": true,
    "importPath": "rift-ds/components/SelectionCard/SelectionCard",
    "barrel": "main",
    "exports": [
      {
        "component": "SelectionCard",
        "props": [
          {
            "name": "mode",
            "type": "\"checkbox\" | \"radio\" | \"toggle\"",
            "required": false,
            "description": "Selection mode — radio (single), checkbox (multi), or toggle (each card is an on/off switch)",
            "values": [
              "checkbox",
              "radio",
              "toggle"
            ],
            "defaultValue": "'radio'"
          },
          {
            "name": "options",
            "type": "SelectionCardOption[]",
            "required": true,
            "description": "Available options",
            "typeRefs": [
              "SelectionCardOption"
            ]
          },
          {
            "name": "value",
            "type": "string | string[]",
            "required": false,
            "description": "Currently selected value(s), controlled: a string for radio, a string[]\notherwise. Leave undefined to let the group keep its own selection,\nseeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string | string[]",
            "required": false,
            "description": "Selected value(s) on first render when uncontrolled (`value` undefined)."
          },
          {
            "name": "onValueChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Called with the next selection — a string in radio mode, an array otherwise"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name, also the group's aria-label when none is given. When set,\neach selected option's `value` submits with an enclosing form through a\nhidden input, repeated in checkbox and toggle modes as a set of native\ncheckboxes does; a disabled option submits nothing. In a form, name the group\nwith `aria-label` too, so a field key is never what a screen reader announces."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ShaderField",
    "label": "Shader field",
    "slug": "shader-field",
    "category": "effects",
    "description": "An ambient WebGL2 field of soft light sources that sample colour tokens, with a reported fallback status.",
    "client": true,
    "importPath": "rift-ds/components/ShaderField/ShaderField",
    "barrel": "main",
    "exports": [
      {
        "component": "ShaderField",
        "props": [
          {
            "name": "params",
            "type": "Partial<ShaderParams>",
            "required": false,
            "description": "Field parameters, merged over the shipped defaults, so passing one\nproperty changes one thing. Changing them never rebuilds the GL state.",
            "typeRefs": [
              "ShaderParams"
            ]
          },
          {
            "name": "blobs",
            "type": "readonly ShaderBlob[]",
            "required": false,
            "description": "The light sources. Defaults to an eight-source composition: six on the\nambient tokens (`--color-ambient-*`, which follow the core accents unless a\ntheme re-points them) and two on surface tokens. Fewer than `BLOB_COUNT` entries is fine — unused slots park\noff-field; more are ignored, because the shader's uniform arrays are\nfixed-size.",
            "defaultValue": "[\n  { token: \"--color-ambient-1\", size: 0.45, cx: 0.175, cy: 0.125, period: 18, phase: 0, weight: 1 },\n  { token: \"--color-ambient-2\", size: 0.55, cx: 0.125, cy: 0.125, period: 16, phase: 1, weight: 1 },\n  { token: \"--color-ambient-3\", size: 0.9, cx: 0.35, cy: 0.25, period: 22, phase: 0.5, weight: 1 },\n  { token: \"--color-bg-container-secondary\", size: 0.55, cx: 0.025, cy: 0.075, period: 14, phase: 1.5, weight: 1 },\n  { token: \"--color-ambient-4\", size: 0.55, cx: -0.125, cy: 0.475, period: 17, phase: 0.8, weight: 1 },\n  { token: \"--color-ambient-5\", size: 0.48, cx: 0.39, cy: -0.26, period: 19, phase: 0.3, weight: 1 },\n  { token: \"--color-ambient-6\", size: 0.3, cx: 0.35, cy: 0.3, period: 15, phase: 1.2, weight: 1 },\n  { token: \"--color-core-ui-secondary\", size: 0.75, cx: -0.125, cy: -0.025, period: 20, phase: 0.7, weight: 1 },\n]",
            "typeRefs": [
              "ShaderBlob"
            ]
          },
          {
            "name": "enabled",
            "type": "boolean",
            "required": false,
            "description": "False keeps WebGL entirely unmounted and reports `unavailable`, so the\ncaller's fallback is the whole background. This is the kill switch: a\nconfig lever, or an A/B against the fallback.",
            "defaultValue": "true"
          },
          {
            "name": "onStatusChange",
            "type": "((status: ShaderFieldStatus) => void)",
            "required": false,
            "description": "Called whenever the renderer's status changes. Drive the fallback layer's\nvisibility from this — the component deliberately does not own one, since\nwhat to paint instead is a design decision, not a rendering one.",
            "typeRefs": [
              "ShaderFieldStatus"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ShaderScene",
    "label": "Shader scene",
    "slug": "shader-scene",
    "category": "effects",
    "description": "A WebGL2 scene, from a night horizon to a spiral galaxy or one of your own in GLSL, in the theme's field colours, with fades, vignette and grain.",
    "client": true,
    "importPath": "rift-ds/components/ShaderScene/ShaderScene",
    "barrel": "main",
    "exports": [
      {
        "component": "ShaderScene",
        "props": [
          {
            "name": "scene",
            "type": "ShaderSceneSource | ShaderSceneId",
            "required": false,
            "description": "The scene to paint: one of the library's by id, or a scene of your own as\na `ShaderSceneSource` (its colour roles, its settings and the GLSL that\npaints it). The library's are `horizon`, a planet's limb at night, `rift`, a glowing tear, `glyphs`, soft light printed in type, `prism`, beams of light split into a spectrum, `meteors`, a shower over a planet's edge, `waves`, a rolling sea of points, `highway`, a straight highway at night drawn in light trails, `aurora`, ribbons of colour round a void, `ocean`, open water from above with sea life drawn in type, turquoise on a light page and moonlit on a dark one, `sky`, cloud massed overhead and burning with a low sun, a golden hour on a light page and the last of a sunset under a night sky on a dark one, `galaxy`, a spiral galaxy seen at a slant, deep in a field of stars, and `tide`, dusk over still water smeared like a long exposure, a periwinkle evening on a light page and the last of the light on a dark one. A scene of your own is compared by content, so\nan object written inline rebuilds nothing until what it says changes.",
            "defaultValue": "'horizon'",
            "typeRefs": [
              "ShaderSceneId",
              "ShaderSceneSource"
            ]
          },
          {
            "name": "params",
            "type": "Partial<Record<string, number>>",
            "required": false,
            "description": "The scene's settings, merged over its defaults (`SHADER_SCENES` lists each\nlibrary scene's keys and ranges; your own scene declares its own), so\npassing one changes one thing. Changing them\nnever rebuilds the GL state."
          },
          {
            "name": "passes",
            "type": "Partial<Record<string, ShaderScenePassSetting>>",
            "required": false,
            "description": "The finishing passes (`scrim`, `vignette`, `fadeTop`, `fadeBottom`,\n`grain`), each merged over its defaults.",
            "typeRefs": [
              "ShaderScenePassSetting"
            ]
          },
          {
            "name": "speed",
            "type": "number",
            "required": false,
            "description": "Scene seconds per second: how fast it moves. 0 holds it still.",
            "defaultValue": "1.6"
          },
          {
            "name": "liveRef",
            "type": "RefObject<Values | null>",
            "required": false,
            "description": "A ref the scene reads every frame in place of `params`, `passes` and\n`speed`, for a host that tunes it by drag: writing the ref moves the\nscene and renders nothing. Empty falls back to the props.",
            "typeRefs": [
              "Values"
            ]
          },
          {
            "name": "enabled",
            "type": "boolean",
            "required": false,
            "description": "False never starts WebGL and reports `unavailable`, painting nothing:\nthe kill switch, as on ShaderField.",
            "defaultValue": "true"
          },
          {
            "name": "onStatusChange",
            "type": "((status: ShaderSceneStatus) => void)",
            "required": false,
            "description": "Called whenever the status changes. Drive a fallback from this, or lay\none under the scene: it paints nothing until it is `active`, so what\nshows while it is pending or cannot run is the caller's design\ndecision.",
            "typeRefs": [
              "ShaderSceneStatus"
            ]
          },
          {
            "name": "onError",
            "type": "((message: string) => void)",
            "required": false,
            "description": "Called with the compiler's log when the scene's GLSL fails to compile or\nlink, for a scene of your own. Its line numbers count from the first\nline of the scene's `glsl`, written `1:<line>`. The status becomes\n`unavailable` as well, and the log still reaches the console. Replaces\nthe native `onError` attribute, which a scene's root never fires."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SideNav",
    "label": "Side nav",
    "slug": "side-nav",
    "category": "navigation",
    "description": "Vertical navigation links for drawers and long sidebars: sections, three indent levels, expand toggles, a compact size and its own scroll.",
    "client": true,
    "importPath": "rift-ds/components/SideNav/SideNav",
    "barrel": "main",
    "exports": [
      {
        "component": "SideNav",
        "props": [
          {
            "name": "items",
            "type": "SideNavEntry[]",
            "required": true,
            "description": "Navigation tree to render: rows, and at the top level, sections of rows.",
            "typeRefs": [
              "SideNavEntry"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Row density. `default` sets every row on the default control height; `compact` sets\nevery row on the 32px compact control height, for a long sidebar of\npages (a documentation site's hundred entries).",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "scrollable",
            "type": "boolean",
            "required": false,
            "description": "Make the list its own scroll area: it fills the height its parent\ngives it, scrolls inside without carrying the page along at its ends,\nand brings the current row into view when it first renders. Put it in\na column with a fixed or sticky height.",
            "defaultValue": "false"
          },
          {
            "name": "currentHref",
            "type": "string",
            "required": false,
            "description": "href of the current page — the exactly matching row gets `aria-current=\"page\"` and the active treatment."
          },
          {
            "name": "expandedIds",
            "type": "string[]",
            "required": false,
            "description": "Controlled list of expanded item ids."
          },
          {
            "name": "defaultExpandedIds",
            "type": "string[]",
            "required": false,
            "description": "Initially expanded item ids (uncontrolled). The branch and the\ncollapsible section that hold the current page start open as well, so a\nreader landing deep in a long tree sees where they are."
          },
          {
            "name": "onExpandedChange",
            "type": "((expandedIds: string[]) => void)",
            "required": false,
            "description": "Fires with the full new list of expanded ids whenever a toggle is pressed, in both controlled and uncontrolled modes."
          },
          {
            "name": "multiple",
            "type": "boolean",
            "required": false,
            "description": "Allow several branches expanded at once. Default false: expanding one collapses its siblings, never the section or the rows it sits in.",
            "defaultValue": "false"
          },
          {
            "name": "onNavigate",
            "type": "((item: SideNavItem, event: MouseEvent<HTMLElement, MouseEvent>) => void)",
            "required": false,
            "description": "Fires when any link is clicked, alongside native navigation — e.g. to close the drawer that contains the list.",
            "typeRefs": [
              "SideNavItem"
            ]
          },
          {
            "name": "expandLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "Accessible name of a collapsed row's or section's toggle, given its label. Defaults to \"Expand <label>\".",
            "defaultValue": "(label) => `Expand ${label}`"
          },
          {
            "name": "collapseLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "Accessible name of an expanded row's or section's toggle, given its label. Defaults to \"Collapse <label>\".",
            "defaultValue": "(label) => `Collapse ${label}`"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; passed on to each row's Button. Wins over a\nLinkProvider's; a plain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SignaturePad",
    "label": "Signature pad",
    "slug": "signature-pad",
    "category": "forms",
    "description": "A signature drawn with a pointer or typed, kept as SVG with a PNG on demand.",
    "client": true,
    "importPath": "rift-ds/components/SignaturePad/SignaturePad",
    "barrel": "main",
    "exports": [
      {
        "component": "SignaturePad",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text above the pad."
          },
          {
            "name": "mode",
            "type": "\"both\" | \"type\" | \"draw\"",
            "required": false,
            "description": "`draw` takes a drawn signature, `type` a typed name, `both` lets the reader choose. Defaults to `both`, since typing is the way in for anyone who cannot draw with a pointer.",
            "values": [
              "both",
              "draw",
              "type"
            ],
            "defaultValue": "'both'"
          },
          {
            "name": "value",
            "type": "SignatureValue | null",
            "required": false,
            "description": "The signature (controlled). A drawn one cannot be loaded back for editing: pass `null` to clear the pad, or keep the value the pad last handed over.",
            "typeRefs": [
              "SignatureValue"
            ]
          },
          {
            "name": "defaultValue",
            "type": "{ kind: \"typed\"; text: string; } | null",
            "required": false,
            "description": "The typed name the pad starts with (uncontrolled), which also starts it on the type tab.",
            "defaultValue": "null"
          },
          {
            "name": "onValueChange",
            "type": "((value: SignatureValue | null) => void)",
            "required": false,
            "description": "Called with the signature after each stroke, each change to the typed name, and each clear (with `null`).",
            "typeRefs": [
              "SignatureValue"
            ]
          },
          {
            "name": "height",
            "type": "\"default\" | \"tall\"",
            "required": false,
            "description": "The pad's height: `default`, or `tall` for a wider hand or a touch screen.",
            "values": [
              "default",
              "tall"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the pad is disabled",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state without a message of its own."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message under the pad; setting it marks the pad invalid."
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text below the pad."
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Marks the pad required."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "The form field name: the form receives the signature's SVG through a hidden input."
          },
          {
            "name": "placeholderLabel",
            "type": "string",
            "required": false,
            "description": "Text on the baseline before anything is drawn. Defaults to \"Sign here\".",
            "defaultValue": "'Sign here'"
          },
          {
            "name": "padLabel",
            "type": "string",
            "required": false,
            "description": "The drawing surface's accessible name. Defaults to \"Signature drawing area\".",
            "defaultValue": "'Signature drawing area'"
          },
          {
            "name": "modeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the draw and type choice. Defaults to \"Signature method\".",
            "defaultValue": "'Signature method'"
          },
          {
            "name": "drawLabel",
            "type": "string",
            "required": false,
            "description": "The draw tab's text. Defaults to \"Draw\".",
            "defaultValue": "'Draw'"
          },
          {
            "name": "typeLabel",
            "type": "string",
            "required": false,
            "description": "The type tab's text. Defaults to \"Type\".",
            "defaultValue": "'Type'"
          },
          {
            "name": "nameLabel",
            "type": "string",
            "required": false,
            "description": "The typed name's field label. Defaults to \"Type your full name\".",
            "defaultValue": "'Type your full name'"
          },
          {
            "name": "clearLabel",
            "type": "string",
            "required": false,
            "description": "The clear button's text. Defaults to \"Clear\".",
            "defaultValue": "'Clear'"
          },
          {
            "name": "undoLabel",
            "type": "string",
            "required": false,
            "description": "The undo button's text. Defaults to \"Undo\".",
            "defaultValue": "'Undo'"
          },
          {
            "name": "addedLabel",
            "type": "string",
            "required": false,
            "description": "Announced politely after a stroke is drawn. Defaults to \"Signature added\".",
            "defaultValue": "'Signature added'"
          },
          {
            "name": "clearedLabel",
            "type": "string",
            "required": false,
            "description": "Announced politely after the pad is cleared. Defaults to \"Signature cleared\".",
            "defaultValue": "'Signature cleared'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SiteFooter",
    "label": "Site footer",
    "slug": "site-footer",
    "category": "navigation",
    "description": "The bottom of a site: brand, columns of links, and a row of small print and social links.",
    "client": false,
    "importPath": "rift-ds/components/SiteFooter/SiteFooter",
    "barrel": "main",
    "exports": [
      {
        "component": "SiteFooter",
        "props": [
          {
            "name": "columns",
            "type": "SiteFooterColumn[]",
            "required": false,
            "description": "The sitemap columns, in order along the row. Leave it out for a footer of small print alone.",
            "defaultValue": "[]",
            "typeRefs": [
              "SiteFooterColumn"
            ]
          },
          {
            "name": "brand",
            "type": "ReactNode",
            "required": false,
            "description": "The brand at the start of the footer: a logo, a name, or both."
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A line about the site under the brand."
          },
          {
            "name": "social",
            "type": "ReactNode",
            "required": false,
            "description": "Social or utility controls for the bottom row's end, such as IconButtons."
          },
          {
            "name": "legal",
            "type": "ReactNode",
            "required": false,
            "description": "The bottom row's small print: a copyright, a licence, a privacy link."
          },
          {
            "name": "navLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the navigation landmark that holds the columns.",
            "defaultValue": "'Site'"
          },
          {
            "name": "externalLabel",
            "type": "string",
            "required": false,
            "description": "Text read after an external link's name, for a screen reader.",
            "defaultValue": "'(opens in a new tab)'"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`. A plain\n`<a>` when unset. Server-renderable, so it reads no LinkProvider: pass\nit here.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SiteHeader",
    "label": "Site header",
    "slug": "site-header",
    "category": "navigation",
    "description": "A site's sticky top bar of section pills and mega menus, folding to a drawer when the pills no longer fit or below a set breakpoint.",
    "client": true,
    "importPath": "rift-ds/components/SiteHeader/SiteHeader",
    "barrel": "main",
    "exports": [
      {
        "component": "SiteHeader",
        "props": [
          {
            "name": "brand",
            "type": "ReactNode",
            "required": false,
            "description": "The brand at the bar's start, usually a logo linking home. Rendered as\ngiven, so it carries its own link."
          },
          {
            "name": "sections",
            "type": "SiteHeaderSection[]",
            "required": true,
            "description": "The site's top-level sections, in order.",
            "typeRefs": [
              "SiteHeaderSection"
            ]
          },
          {
            "name": "currentHref",
            "type": "string",
            "required": false,
            "description": "The path of the page being viewed, used to mark the current section, row and drawer item."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Controls at the bar's end that stay at every width, such as a search button; `condensedActions`, when given, stand in for them on the condensed step."
          },
          {
            "name": "condensedActions",
            "type": "ReactNode",
            "required": false,
            "description": "The same controls drawn narrower, such as an icon-only CommandPaletteTrigger and a\n`cycle` ThemeToggle. When the full row stops fitting, these take the place of\n`actions` (the header adds `ds-site-header--condensed`), and the pills fold to the\nmenu button only when the condensed row does not fit either. Without it the\nheader folds as soon as the full row stops fitting."
          },
          {
            "name": "wideActions",
            "type": "ReactNode",
            "required": false,
            "description": "Controls at the bar's end that show only while the pills fit, such as a\nGet started button. Once the bar folds to its menu button they leave it; put\ntheir drawer twin in `drawerFooter`."
          },
          {
            "name": "drawerFooter",
            "type": "ReactNode",
            "required": false,
            "description": "Content for the drawer's footer, such as the controls `wideActions` holds in the bar. It shows on the drawer's first level only: a level the reader drilled into leaves it out."
          },
          {
            "name": "drawerHeader",
            "type": "ReactNode",
            "required": false,
            "description": "Content above the drawer's first level of rows, such as a search field. It leaves when the reader drills in."
          },
          {
            "name": "drawerEntries",
            "type": "DrillMenuEntry[]",
            "required": false,
            "description": "More of the drawer's first level, after the sections: rows and sections\nof DrillMenu entries, such as a row that drills into a site's resources\nor a group of settings that drill into their choices. Plain rows ahead\nof the first section join the sections' own list, with no gap; a\nsection starts a group of its own.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "drawerOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the folded bar's drawer is open, for a host that owns that state. Pair with `onDrawerOpenChange`."
          },
          {
            "name": "defaultDrawerOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the drawer starts open, when the header owns its state.",
            "defaultValue": "false"
          },
          {
            "name": "onDrawerOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called when the drawer opens or closes, controlled or not."
          },
          {
            "name": "initialFold",
            "type": "\"tablet\" | \"mid\" | \"never\"",
            "required": false,
            "description": "Where the bar folds before it has measured itself: on the first frame,\nwhich a server-rendered page shows before its script runs. Below this\nbreakpoint (`tablet` or the wider `mid`) the bar starts folded by CSS\nalone, so a phone never sees the pills overflow; the measurement takes\nover once the script runs. Pick the step nearest where the pills stop\nfitting, or `never` for a bar that fits at every width. Defaults to\n`foldBelow` when that is set, so a bar told to fold at a step starts\nfolded there too and never shifts when its script runs.",
            "values": [
              "mid",
              "never",
              "tablet"
            ],
            "defaultValue": "foldBelow ?? 'tablet'"
          },
          {
            "name": "foldBelow",
            "type": "\"tablet\" | \"mid\"",
            "required": false,
            "description": "Fold the bar into its menu at or below this breakpoint even when the\npills would fit (`tablet` is 959px and below, `mid` 1279px), for a site\nwhose sidebar of pages leaves the page there: the menu then carries the\npages (each section's `drawerItems`), so the reader always has one way\nin. Leave it out to fold only when the row runs out of room.",
            "values": [
              "mid",
              "tablet"
            ],
            "defaultValue": "undefined"
          },
          {
            "name": "sticky",
            "type": "boolean",
            "required": false,
            "description": "Whether the header sticks to the top of the viewport over a progressive\nblur. Off, it scrolls away with the page and draws no blur.",
            "defaultValue": "true"
          },
          {
            "name": "tintAfter",
            "type": "number",
            "required": false,
            "description": "How far, in pixels, the page scrolls before the page-surface tint fades\nin over the sticky header's blur. By default it arrives with the first\npixel of scroll, at the fast step, so page text never slides up under a\nclear bar.",
            "defaultValue": "0"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component every link renders through, so a router's link (Next.js\n`Link`) navigates without a reload. Falls back to the nearest\n`LinkProvider`, then `<a>`.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "navLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the section links' `<nav>` landmark.",
            "defaultValue": "'Primary'"
          },
          {
            "name": "drawerOpenLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the menu button that opens the drawer.",
            "defaultValue": "'Open menu'"
          },
          {
            "name": "drawerTitle",
            "type": "string",
            "required": false,
            "description": "The drawer's title, naming the dialog. Shown at its top when there is no\n`brand`; with one, the brand takes its place and the title is read only\nby assistive tech.",
            "defaultValue": "'Menu'"
          },
          {
            "name": "drawerCloseLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawer's close button.",
            "defaultValue": "'Close menu'"
          },
          {
            "name": "drawerBackLabel",
            "type": "((title: string) => string)",
            "required": false,
            "description": "The drawer's back row's accessible name, given the title of the level it\nreturns to, for a site in another language. The drill menu's own default.",
            "defaultValue": "(title) => `Back to ${title}`"
          },
          {
            "name": "drawerOverviewLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "The text of the overview row a drilled level opens with when its row has\na page of its own, given that row's label, for a site in another\nlanguage. The drill menu's own default.",
            "defaultValue": "(label) => `${label} overview`"
          },
          {
            "name": "width",
            "type": "\"contained\" | \"full\"",
            "required": false,
            "description": "How wide the bar's contents run, read from the shell recipe's width\naxis. `contained` centres them in the contained width (1440px, or the\nnearest `--ds-shell-contained-width`) with the side gutter, lining up\nwith a contained page below; `full` runs them edge to edge, the gutter\naside. Leave it out and the bar fills whatever box the host gives it,\nwith no gutter of its own; inside a SiteLayout it follows the layout's\n`headerWidth` instead.",
            "values": [
              "contained",
              "full"
            ],
            "defaultValue": "undefined"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the `<header>`.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SiteLayout",
    "label": "Site layout",
    "slug": "site-layout",
    "category": "layout",
    "description": "The frame of a docs or marketing site: header, sidebar, content, aside and footer, with the page's width and the sidebar's dock set apart.",
    "client": false,
    "importPath": "rift-ds/components/SiteLayout/SiteLayout",
    "barrel": "main",
    "exports": [
      {
        "component": "SiteLayout",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The page's main content: the article, the page."
          },
          {
            "name": "header",
            "type": "ReactNode",
            "required": false,
            "description": "The top bar, usually a SiteHeader. A SiteHeader given no `width` of its\nown follows `headerWidth`, so the bar lines up with the page below it."
          },
          {
            "name": "sidebar",
            "type": "ReactNode",
            "required": false,
            "description": "The navigation column, usually a scrollable SideNav: the wide-screen\nform of the site's sub-navigation. Sticks below the header; below\n960px it leaves the page, and the header's own menu carries the same\npages (give each SiteHeader section its `drawerItems`, and set the\nheader's `foldBelow=\"tablet\"` so it folds at the same step), so a\nreader has one menu, never two."
          },
          {
            "name": "aside",
            "type": "ReactNode",
            "required": false,
            "description": "The column after the content, usually an AnchorNav reading the page's headings. Gives way below 1152px in the `column` placement."
          },
          {
            "name": "asidePlacement",
            "type": "\"column\" | \"edge\"",
            "required": false,
            "description": "Where the aside sits. `column` gives it a column of its own after the\ncontent. `edge` pins it to the window's end edge, centred on the\nheight, and gives the content the room: the place for AnchorNav's\n`floating` variant, a minimap that opens on hover or focus. Hidden\nbelow 960px in either.",
            "values": [
              "column",
              "edge"
            ],
            "defaultValue": "'column'"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "The bottom of the site, usually a SiteFooter."
          },
          {
            "name": "width",
            "type": "\"contained\" | \"full\"",
            "required": false,
            "description": "How wide the page runs, the shell recipe's width axis. `contained`\ncentres the columns at the contained width (1440px, or the nearest\n`--ds-shell-contained-width`); `full` runs them edge to edge, the side\ngutter aside.",
            "values": [
              "contained",
              "full"
            ],
            "defaultValue": "'contained'"
          },
          {
            "name": "containedWidth",
            "type": "\"default\" | \"narrow\" | \"wide\"",
            "required": false,
            "description": "The contained width's step, for a page a level narrower or wider than\nthe default: `narrow` (1200px, a 1080px article beside an edge-docked sidebar), `default` (1440px) or `wide` (1680px).\nThe header and the footer follow it when contained. With the sidebar\ndocked to the edge, the step caps the room after the sidebar; docked to\nthe content, it caps the sidebar and the content together.",
            "values": [
              "default",
              "narrow",
              "wide"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "headerWidth",
            "type": "\"contained\" | \"full\"",
            "required": false,
            "description": "How wide the header's bar runs, for a SiteHeader that sets no `width`\nof its own. It moves with the sidebar's dock: `full` when the sidebar\ndocks to the window's edge (so the brand sits over the sidebar, flush\nwith the same edge), the page's `width` when it docks beside the\ncontent. Set it only to break that pairing.",
            "values": [
              "contained",
              "full"
            ],
            "defaultValue": "sidebarDock === 'edge' ? 'full' : width"
          },
          {
            "name": "footerWidth",
            "type": "\"contained\" | \"full\"",
            "required": false,
            "description": "How wide the footer's row runs. It moves with the header: `full` when\nthe sidebar docks to the window's edge, the page's `width` when it\ndocks beside the content, so the top and the bottom of the site always\nagree. Set it only to break that pairing.",
            "values": [
              "contained",
              "full"
            ],
            "defaultValue": "sidebarDock === 'edge' ? 'full' : width"
          },
          {
            "name": "sidebarDock",
            "type": "\"content\" | \"edge\"",
            "required": false,
            "description": "Where the sidebar sits. `content` keeps it in the page's row, beside the\ncontent, so a contained page centres all three columns together. `edge`\ndocks it to the window's start edge behind a hairline, and the content\nand aside are laid out (and contained) in the room after it.",
            "values": [
              "content",
              "edge"
            ],
            "defaultValue": "'content'"
          },
          {
            "name": "readingWidth",
            "type": "boolean",
            "required": false,
            "description": "Hold the main column to a reading width (about 75 characters of body\ntext, centred in its column) while the page is contained. A full-width page lets the content run the whole column.\n`--ds-site-layout-reading-width` sets the measure.",
            "defaultValue": "false"
          },
          {
            "name": "mainId",
            "type": "string",
            "required": false,
            "description": "The id of the main region, the skip link's target.",
            "defaultValue": "'main'"
          },
          {
            "name": "skipLinkLabel",
            "type": "string",
            "required": false,
            "description": "The skip link's text, the page's first stop. Pass an empty string for none.",
            "defaultValue": "'Skip to content'"
          },
          {
            "name": "sidebarLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the sidebar's navigation landmark.",
            "defaultValue": "'Pages'"
          },
          {
            "name": "asideLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the aside's complementary landmark.",
            "defaultValue": "'On this page'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Skeleton",
    "label": "Skeleton",
    "slug": "skeleton",
    "category": "feedback",
    "description": "Placeholder loading indicators with text, circular, and rectangular variants.",
    "client": false,
    "importPath": "rift-ds/components/Skeleton/Skeleton",
    "barrel": "main",
    "exports": [
      {
        "component": "Skeleton",
        "props": [
          {
            "name": "variant",
            "type": "\"text\" | \"circular\" | \"rectangular\"",
            "required": false,
            "description": "Shape of the skeleton",
            "values": [
              "circular",
              "rectangular",
              "text"
            ],
            "defaultValue": "'text'"
          },
          {
            "name": "width",
            "type": "string",
            "required": false,
            "description": "Width (CSS value, e.g. '100%', '200px')"
          },
          {
            "name": "height",
            "type": "string",
            "required": false,
            "description": "Height (CSS value, e.g. '20px', '100px')"
          },
          {
            "name": "lines",
            "type": "number",
            "required": false,
            "description": "Number of text lines to render (only for text variant)",
            "defaultValue": "1"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while the placeholder shows. A passed `aria-label` takes precedence.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes. On a multi-line text skeleton they apply to each line, not the group.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Slider",
    "label": "Slider",
    "slug": "slider",
    "category": "forms",
    "description": "Range input for selecting a value between a minimum and maximum, in default and compact sizes.",
    "client": true,
    "importPath": "rift-ds/components/Slider/Slider",
    "barrel": "main",
    "exports": [
      {
        "component": "Slider",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text rendered above the slider, which names it. Without one the\nslider is named by the native `aria-label`, then the deprecated\n`ariaLabel`, and defaults to \"Slider\" so it is never nameless."
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message rendered below the slider"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — recolours the helper text and marks the slider invalid",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Marks the slider required and renders the required marker on its label",
            "defaultValue": "false"
          },
          {
            "name": "showValue",
            "type": "boolean",
            "required": false,
            "description": "Shows the current value opposite the helper line",
            "defaultValue": "false"
          },
          {
            "name": "value",
            "type": "number",
            "required": false,
            "description": "Current value (controlled). Leave it undefined for an uncontrolled\nslider, which keeps its own state seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "number",
            "required": false,
            "description": "Initial value when uncontrolled (`value` undefined). Defaults to 50.",
            "defaultValue": "50"
          },
          {
            "name": "min",
            "type": "number",
            "required": false,
            "description": "Minimum value",
            "defaultValue": "0"
          },
          {
            "name": "max",
            "type": "number",
            "required": false,
            "description": "Maximum value",
            "defaultValue": "100"
          },
          {
            "name": "step",
            "type": "number",
            "required": false,
            "description": "Step increment",
            "defaultValue": "1"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onValueChange",
            "type": "((value: number) => void)",
            "required": false,
            "description": "Convenience callback receiving the numeric value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries work unmodified."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SourceChip",
    "label": "Source chip",
    "slug": "source-chip",
    "category": "ai",
    "description": "A numbered citation pill linking a claim to its source.",
    "client": true,
    "importPath": "rift-ds/components/SourceChip/SourceChip",
    "barrel": "main",
    "exports": [
      {
        "component": "SourceChip",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The source name, e.g. \"Design tokens quarterly\". Truncates with an ellipsis when long.\nNote: this shadows the native `title` tooltip attribute, which SourceChip does not expose."
          },
          {
            "name": "index",
            "type": "number",
            "required": false,
            "description": "Citation number, rendered as a leading numeral in its own small badge circle. Wins the leading slot over `logo` and `icon`."
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "The glyph for a source with neither a number nor a logo — a Material Symbol\nname (string) or custom element (ReactNode). Defaults to a globe, so the\nleading slot is never empty.",
            "defaultValue": "'language'"
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Optional href — renders as an `<a>` instead of a `<span>`."
          },
          {
            "name": "excerpt",
            "type": "string",
            "required": false,
            "description": "The passage the answer drew on. Setting it gives the chip a preview panel\nthat opens on hover, focus or press: the full title over this excerpt.\nWithout an `href` the chip then renders as a `<button>`, so the preview\nis reachable from the keyboard."
          },
          {
            "name": "source",
            "type": "string",
            "required": false,
            "description": "Where the source lives, shown as the preview's top line, e.g. \"docs.acme.com\". Only rendered with `excerpt`."
          },
          {
            "name": "logo",
            "type": "string | ReactNode",
            "required": false,
            "description": "The source's logo or favicon — an image URL (string) or a custom element\n(ReactNode), cropped to a circle. It fills the chip's leading slot when\nthere is no `index`, and always leads the preview's top line. Decorative:\nthe title and `source` text carry the name."
          },
          {
            "name": "meta",
            "type": "string",
            "required": false,
            "description": "A short trailing fact for the preview's top line, e.g. \"Updated 3 days ago\". Only rendered with `excerpt`."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the index numeral is written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component the link renders with, such as Next.js's `Link`, so it\nnavigates through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SourceTrail",
    "label": "Source trail",
    "slug": "source-trail",
    "category": "ai",
    "description": "The sources an agent opened while answering, as a collapsible list with per-item status.",
    "client": true,
    "importPath": "rift-ds/components/SourceTrail/SourceTrail",
    "barrel": "main",
    "exports": [
      {
        "component": "SourceTrail",
        "props": [
          {
            "name": "items",
            "type": "SourceTrailItem[]",
            "required": true,
            "description": "The sources, in the order the agent opened them.",
            "typeRefs": [
              "SourceTrailItem"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Header text. Left unset, it is computed from the items —\n\"Reading 3 sources\" while any is still pending or active,\n\"Read 3 sources\" once every visit has settled.\nNote: this shadows the native `title` tooltip attribute, which SourceTrail does not expose."
          },
          {
            "name": "readingLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The computed header while any visit is pending or active, or while\n`streaming`, given the number of sources. Defaults to \"Reading 1 source\"\nor \"Reading N sources\". Ignored when `title` is set.",
            "defaultValue": "(count: number) =>\n  `Reading ${count} source${count === 1 ? '' : 's'}`"
          },
          {
            "name": "readLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The computed header once every visit has settled, given the number of\nsources. Defaults to \"Read 1 source\" or \"Read N sources\". Ignored when\n`title` is set.",
            "defaultValue": "(count: number) => `Read ${count} source${count === 1 ? '' : 's'}`"
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<SourceTrailStatus, string>>",
            "required": false,
            "description": "Visually hidden text announcing each row's status after its source. Merged over the English defaults (Not opened yet, Reading now, Read).",
            "typeRefs": [
              "SourceTrailStatus"
            ]
          },
          {
            "name": "streaming",
            "type": "boolean",
            "required": false,
            "description": "Still researching: newly appended rows animate in.",
            "defaultValue": "false"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Open state for controlled use. Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Open state for uncontrolled use.",
            "defaultValue": "true"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires whenever the panel opens or closes."
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; passed on to each source's SourceChip. Wins over a\nLinkProvider's; a plain `<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Sparkline",
    "label": "Sparkline",
    "slug": "sparkline",
    "category": "charts",
    "description": "Inline trend line for stats and table cells, drawn without axes or chrome.",
    "client": false,
    "importPath": "rift-ds/components/Sparkline/Sparkline",
    "barrel": "main",
    "exports": [
      {
        "component": "Sparkline",
        "props": [
          {
            "name": "data",
            "type": "number[]",
            "required": true,
            "description": "The series to plot, in order. Values are normalised into the viewBox."
          },
          {
            "name": "variant",
            "type": "\"area\" | \"line\"",
            "required": false,
            "description": "Rendering treatment — a bare line, or a line with a soft fill underneath.",
            "values": [
              "area",
              "line"
            ],
            "defaultValue": "'line'"
          },
          {
            "name": "tone",
            "type": "\"error\" | \"positive\" | \"neutral\" | \"accent\" | \"negative\"",
            "required": false,
            "description": "Colour role for the line and end dot. `accent` follows the chart palette's\nlead colour; `positive`/`error` map to the trend pair (up and down), named\nlike the status roles Gauge and the status components use; `neutral`\nrecedes to secondary text. `negative` is the legacy name for `error`.",
            "values": [
              "accent",
              "error",
              "negative",
              "neutral",
              "positive"
            ],
            "defaultValue": "'accent'"
          },
          {
            "name": "showDot",
            "type": "boolean",
            "required": false,
            "description": "Marks the final point with a small dot.",
            "defaultValue": "true"
          },
          {
            "name": "strokeWidth",
            "type": "number",
            "required": false,
            "description": "Line thickness in viewBox units — an SVG geometry attribute, not a token.",
            "defaultValue": "2"
          },
          {
            "name": "width",
            "type": "number",
            "required": false,
            "description": "ViewBox width. Also the default rendered width; the SVG scales to its\ncontainer when sized externally via CSS. Intentionally shadows the native\nSVG `width` attribute, which it sets.",
            "defaultValue": "120"
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "ViewBox height. Also the default rendered height; the SVG scales to its\ncontainer when sized externally via CSS. Intentionally shadows the native\nSVG `height` attribute, which it sets.",
            "defaultValue": "32"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible description of the trend, e.g. \"Revenue, trending up\". When\nomitted the SVG is decorative and hidden from assistive technology."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Draws a quiet placeholder line, pulsing, in place of the trend while its data is being fetched. `data` is ignored meanwhile.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Spinner",
    "label": "Spinner",
    "slug": "spinner",
    "category": "feedback",
    "description": "Animated circular loading indicator in three sizes and a default, neutral or inherit tone.",
    "client": false,
    "importPath": "rift-ds/components/Spinner/Spinner",
    "barrel": "main",
    "exports": [
      {
        "component": "Spinner",
        "props": [
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "required": false,
            "description": "Size of the spinner",
            "values": [
              "lg",
              "md",
              "sm"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "tone",
            "type": "\"inherit\" | \"default\" | \"neutral\"",
            "required": false,
            "description": "Colour of the arc: `default` in the primary text colour, `neutral` in\nthe secondary one, `inherit` in `currentColor`, for use inside coloured\ncontrols.",
            "values": [
              "default",
              "inherit",
              "neutral"
            ]
          },
          {
            "name": "variant",
            "type": "\"inherit\" | \"neutral\" | \"primary\"",
            "required": false,
            "description": "Legacy name for `tone`, from before colour moved onto its own prop:\n`primary` is `tone=\"default\"`.",
            "values": [
              "inherit",
              "neutral",
              "primary"
            ],
            "deprecated": "Use `tone` instead."
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible label, announced as the spinner's name. A passed `aria-label` takes precedence.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SplitButton",
    "label": "Split button",
    "slug": "split-button",
    "category": "actions",
    "description": "Primary action with an attached menu of alternatives, composing Button and DropdownMenu in one pill, in primary or secondary emphasis and any tone.",
    "client": false,
    "importPath": "rift-ds/components/SplitButton/SplitButton",
    "barrel": "main",
    "exports": [
      {
        "component": "SplitButton",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "Label of the primary action"
          },
          {
            "name": "onClick",
            "type": "MouseEventHandler<HTMLButtonElement>",
            "required": false,
            "description": "Click handler for the primary action"
          },
          {
            "name": "type",
            "type": "\"button\" | \"submit\" | \"reset\"",
            "required": false,
            "description": "The primary segment's native type. Defaults to `button`; set `submit` to\nmake the primary action its form's submit button. The menu trigger is\nalways `button`, so opening the menu never submits.",
            "values": [
              "button",
              "reset",
              "submit"
            ],
            "defaultValue": "'button'"
          },
          {
            "name": "items",
            "type": "DropdownMenuEntry[]",
            "required": true,
            "description": "Menu entries for the alternative actions",
            "typeRefs": [
              "DropdownMenuEntry"
            ]
          },
          {
            "name": "variant",
            "type": "\"neutral\" | \"primary\" | \"secondary\"",
            "required": false,
            "description": "Emphasis, shared by both segments: `primary` (filled) or `secondary`\n(outlined). The colour is `tone`'s job. `neutral` is the legacy value\nfrom before the split and renders as `variant=\"primary\" tone=\"neutral\"`.",
            "values": [
              "neutral",
              "primary",
              "secondary"
            ],
            "defaultValue": "'primary'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"destructive\" | \"neutral\"",
            "required": false,
            "description": "Colour, shared by both segments: `default` carries the action colour,\n`neutral` the greys, `destructive` the danger colour.",
            "values": [
              "default",
              "destructive",
              "neutral"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Disables both segments",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Shows a spinner on the primary segment and blocks interaction while an async action runs",
            "defaultValue": "false"
          },
          {
            "name": "iconLeft",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon for the primary segment — Material Symbol name or custom element"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Horizontal alignment of the menu panel relative to the control",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'end'"
          },
          {
            "name": "menuLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the menu trigger segment",
            "defaultValue": "'More actions'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the wrapper around both segments, not the primary button",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SplitPane",
    "label": "Split pane",
    "slug": "split-pane",
    "category": "layout",
    "description": "Two resizable regions with a draggable, keyboard-operable divider between them.",
    "client": true,
    "importPath": "rift-ds/components/SplitPane/SplitPane",
    "barrel": "main",
    "exports": [
      {
        "component": "SplitPane",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "The two panes, in order. Children beyond the first two are ignored."
          },
          {
            "name": "direction",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Which way the panes sit: side by side, or stacked.",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'horizontal'"
          },
          {
            "name": "split",
            "type": "number",
            "required": false,
            "description": "First pane's share as a percentage (controlled). Pair with `onSplitChange`."
          },
          {
            "name": "defaultSplit",
            "type": "number",
            "required": false,
            "description": "First pane's share as a percentage (uncontrolled initial value).",
            "defaultValue": "50"
          },
          {
            "name": "minSplit",
            "type": "number",
            "required": false,
            "description": "Smallest share the first pane can be dragged to, as a percentage.",
            "defaultValue": "10"
          },
          {
            "name": "maxSplit",
            "type": "number",
            "required": false,
            "description": "Largest share the first pane can be dragged to, as a percentage.",
            "defaultValue": "90"
          },
          {
            "name": "onSplitChange",
            "type": "((split: number) => void)",
            "required": false,
            "description": "Fires with the new percentage on every drag step or keyboard resize."
          },
          {
            "name": "separatorLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the resize handle.",
            "defaultValue": "'Resize panes'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Stack",
    "label": "Stack",
    "slug": "stack",
    "category": "layout",
    "description": "Children in one direction, a column or a row, with a gap from the scale between them.",
    "client": false,
    "importPath": "rift-ds/components/Stack/Stack",
    "barrel": "main",
    "exports": [
      {
        "component": "Stack",
        "props": [
          {
            "name": "direction",
            "type": "\"row\" | \"column\"",
            "required": false,
            "description": "`column` lays the children top to bottom; `row` lays them in the reading direction.",
            "values": [
              "column",
              "row"
            ],
            "defaultValue": "'column'"
          },
          {
            "name": "gap",
            "type": "StackGap",
            "required": false,
            "description": "The space between children, as a step on the gap scale (`--gap-400` by default).",
            "values": [
              "050",
              "100",
              "200",
              "300",
              "400",
              "500",
              "1000",
              "1500",
              "2000",
              "3000"
            ],
            "defaultValue": "'400'",
            "typeRefs": [
              "StackGap"
            ]
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\" | \"end\" | \"baseline\" | \"stretch\"",
            "required": false,
            "description": "How children line up across the stack: `stretch` fills it, which keeps\ncards in a row the same height. A column stretches and a row centres\nunless it is set.",
            "values": [
              "baseline",
              "center",
              "end",
              "start",
              "stretch"
            ],
            "defaultValue": "'stretch' in a column, 'center' in a row"
          },
          {
            "name": "justify",
            "type": "\"center\" | \"start\" | \"end\" | \"between\"",
            "required": false,
            "description": "How children spread along the stack. `between` pushes the first and last to the ends.",
            "values": [
              "between",
              "center",
              "end",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "wrap",
            "type": "boolean",
            "required": false,
            "description": "Lets a row wrap onto more lines when it runs out of room, keeping the gap between lines.",
            "defaultValue": "false"
          },
          {
            "name": "as",
            "type": "\"div\" | \"fieldset\" | \"footer\" | \"form\" | \"header\" | \"li\" | \"nav\" | \"ol\" | \"section\" | \"span\" | \"ul\"",
            "required": false,
            "description": "The element the stack renders as, so it can be a list, a section or a form.",
            "values": [
              "div",
              "fieldset",
              "footer",
              "form",
              "header",
              "li",
              "nav",
              "ol",
              "section",
              "span",
              "ul"
            ],
            "defaultValue": "'div'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The stack's children."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "StackedBarChart",
    "label": "Stacked bar chart",
    "slug": "stacked-bar-chart",
    "category": "charts",
    "description": "Bars split into stacked segments to compare totals and their composition.",
    "client": true,
    "importPath": "rift-ds/components/Chart/StackedBarChart",
    "barrel": "charts",
    "exports": [
      {
        "component": "StackedBarChart",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "Record<string, unknown>[]",
            "required": true,
            "description": "Array of data objects"
          },
          {
            "name": "xKey",
            "type": "string",
            "required": false,
            "description": "Key in data for x-axis values",
            "defaultValue": "'label'"
          },
          {
            "name": "series",
            "type": "BarSeriesConfig[]",
            "required": true,
            "description": "One or more bar series to render (stacked)",
            "typeRefs": [
              "BarSeriesConfig"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "yAxisFormatter",
            "type": "((value: number) => string)",
            "required": false,
            "description": "Y-axis tick formatter"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "required": false,
            "description": "Show the legend under a multi-series chart. On by default; a chart with one series never draws it.",
            "defaultValue": "true"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "onActiveChange",
            "type": "ChartActiveHandler",
            "required": false,
            "description": "Called when the active point changes: with the row of `data` under the\npointer or the keyboard cursor and its index, and with `null, null` once\nneither is on the plot. For a headline figure that follows the cursor.",
            "typeRefs": [
              "ChartActiveHandler"
            ]
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "drawingLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else \"Chart\"."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Stat",
    "label": "Stat",
    "slug": "stat",
    "category": "data-display",
    "description": "Headline metrics with labels, trend deltas, an optional icon tile and caption, and a slot for a sparkline.",
    "client": false,
    "importPath": "rift-ds/components/Stat/Stat",
    "barrel": "main",
    "exports": [
      {
        "component": "Stat",
        "props": [
          {
            "name": "value",
            "type": "ReactNode",
            "required": true,
            "description": "The headline number, e.g. \"~900%\" or \"3.8M\" — or a node, such as an AnimatedNumber, for figures that move"
          },
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "What the number measures"
          },
          {
            "name": "delta",
            "type": "string",
            "required": false,
            "description": "Optional change annotation, e.g. \"+42% vs last quarter\""
          },
          {
            "name": "trend",
            "type": "\"neutral\" | \"up\" | \"down\"",
            "required": false,
            "description": "Direction of the delta: it draws the arrow, and colours the delta too unless `sentiment` says otherwise.",
            "values": [
              "down",
              "neutral",
              "up"
            ],
            "defaultValue": "'neutral'"
          },
          {
            "name": "sentiment",
            "type": "\"positive\" | \"neutral\" | \"negative\"",
            "required": false,
            "description": "Whether the change is good news, apart from which way it went: `positive`,\n`negative` or `neutral`. It sets the delta's colour and leaves the arrow to\n`trend`, so a figure where lower is better (a response time, a churn rate)\nshows a down arrow in the positive colour. Without it the colour follows\n`trend`: up is positive, down is negative.",
            "values": [
              "negative",
              "neutral",
              "positive"
            ],
            "defaultValue": "the colour `trend` gives"
          },
          {
            "name": "deltaPlacement",
            "type": "\"auto\" | \"inline\" | \"stacked\"",
            "required": false,
            "description": "Where the delta sits: stacked below the label, inline to the right of the\nvalue (bottom-aligned), or `auto`: inline while the stat has room and\nstacked once it is narrow, such as a KPI tile in a two-up phone grid.\n`auto` fills its parent's width and reads its own, so it restacks\nwherever it sits, whatever the viewport. Each tile decides for itself, so\nin a row whose figures differ much in length one delta can wrap while its\nneighbours sit inline; give every Stat in such a row `stacked` (or\n`inline`) and they all take one shape.",
            "values": [
              "auto",
              "inline",
              "stacked"
            ],
            "defaultValue": "'stacked'"
          },
          {
            "name": "size",
            "type": "\"default\" | \"large\"",
            "required": false,
            "description": "Stat size",
            "values": [
              "default",
              "large"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "A decorative mark in a round tile above the value, naming what the metric is about: a Material Symbol name (string) or a node."
          },
          {
            "name": "caption",
            "type": "ReactNode",
            "required": false,
            "description": "A short note at the far end of the top row, in the caption face: the period the figure covers (\"Last 30 days\"), its source."
          },
          {
            "name": "captionPlacement",
            "type": "\"head\" | \"label\"",
            "required": false,
            "description": "Where the caption sits: `head`, at the far end of the top row beside the\nicon, or `label`, a second line under the label. Defaults to `head`.",
            "values": [
              "head",
              "label"
            ],
            "defaultValue": "'head'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Shown after the value, label and delta, such as a Sparkline of the metric's recent history or an AvatarGroup of who it counts."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale a number `value` is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds a placeholder where the value goes, and one for the delta when a `delta` is passed, while the figure is being fetched. The label, icon and caption stay.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "StatusDot",
    "label": "Status dot",
    "slug": "status-dot",
    "category": "feedback",
    "description": "The bare status mark: a dot in the five status roles, with an optional label and a live pulse for recording and online-now states.",
    "client": false,
    "importPath": "rift-ds/components/StatusDot/StatusDot",
    "barrel": "main",
    "exports": [
      {
        "component": "StatusDot",
        "props": [
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Status role the dot carries — coloured through the plain-surface `--color-status-*-icon` steps.",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'neutral'"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\" | \"xs\"",
            "required": false,
            "description": "Dot diameter, derived from the icon scale (half of `--icon-size-500/600/800`); `xs` is the 8px list-row mark, sized on the gap scale.",
            "values": [
              "lg",
              "md",
              "sm",
              "xs"
            ],
            "defaultValue": "'md'"
          },
          {
            "name": "outline",
            "type": "boolean",
            "required": false,
            "description": "Draws the dot hollow: a ring in the role's colour around an empty\ncentre, for a settled or empty state that still holds its seat beside\nfilled dots.",
            "defaultValue": "false"
          },
          {
            "name": "pulse",
            "type": "boolean",
            "required": false,
            "description": "Radiates a repeating ring from the dot for a live state — recording,\nonline now, deploy in flight. The ring stills under reduced motion.",
            "defaultValue": "false"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Visible text beside the dot. Omit it for a bare dot only when the meaning\nhas another home — a row label, or an `aria-label` passed through — since\na colour alone announces nothing."
          },
          {
            "name": "decorative",
            "type": "boolean",
            "required": false,
            "description": "Renders the dot as decoration: no `role=\"status\"`, hidden from assistive\ntechnology. For a dot repeated down a list, where the host announces the\nstate in the row's own text and a live region per row would be noise.",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Stepper",
    "label": "Stepper",
    "slug": "stepper",
    "category": "navigation",
    "description": "Step-by-step progress indicator for wizards and multi-stage flows.",
    "client": true,
    "importPath": "rift-ds/components/Stepper/Stepper",
    "barrel": "main",
    "exports": [
      {
        "component": "Stepper",
        "props": [
          {
            "name": "steps",
            "type": "StepperStep[]",
            "required": true,
            "description": "Ordered list of steps in the flow",
            "typeRefs": [
              "StepperStep"
            ]
          },
          {
            "name": "activeStep",
            "type": "number",
            "required": true,
            "description": "Index of the active step. Steps before it render as complete (check\nicon), steps after it as upcoming (step number). Pass `steps.length`\nto mark the whole flow complete."
          },
          {
            "name": "onStepClick",
            "type": "((index: number) => void)",
            "required": false,
            "description": "Callback with the clicked step's index. When provided, completed steps\nand the active step become buttons so the reader can revisit an earlier\nstage; upcoming steps stay non-interactive either way."
          },
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Layout direction",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'horizontal'"
          },
          {
            "name": "completeLabel",
            "type": "string",
            "required": false,
            "description": "Status read after a completed step's label. The check mark that draws the\nstate is decorative, so this visually hidden text is what tells a screen\nreader a done step from an upcoming one. Defaults to \"Completed\".",
            "defaultValue": "'Completed'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the step numbers is written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "StreamingText",
    "label": "Streaming text",
    "slug": "streaming-text",
    "category": "ai",
    "description": "Progressive reveal for text arriving in chunks, with a blinking cursor while more is coming.",
    "client": true,
    "importPath": "rift-ds/components/StreamingText/StreamingText",
    "barrel": "main",
    "exports": [
      {
        "component": "StreamingText",
        "props": [
          {
            "name": "text",
            "type": "string",
            "required": true,
            "description": "The text received so far. Grow it across renders as chunks arrive; the\nreveal animates through the appended part. A value that does not extend\nthe previous one is treated as a new message and reveals from the start."
          },
          {
            "name": "streaming",
            "type": "boolean",
            "required": false,
            "description": "Whether the source is still producing text. Keeps the cursor visible\nbetween chunks, when the reveal has caught up but more may arrive.",
            "defaultValue": "false"
          },
          {
            "name": "floorCps",
            "type": "number",
            "required": false,
            "description": "Slowest the reveal ever runs, in characters per second — the pace a\nthin trickle of chunks types at. Defaults to MOTION_STREAM_FLOOR_CPS."
          },
          {
            "name": "drainMs",
            "type": "number",
            "required": false,
            "description": "However much text is waiting, it is fully on screen within this long,\nin milliseconds — the rate rises with the backlog. Defaults to\nMOTION_STREAM_DRAIN_MS."
          },
          {
            "name": "charIntervalMs",
            "type": "number",
            "required": false,
            "description": "The retired interval between reveal steps; when set and `floorCps` is\nnot, its equivalent rate becomes the reveal's floor.",
            "deprecated": "The reveal is frame-driven now — pace it with `floorCps`\nand `drainMs` instead."
          },
          {
            "name": "cursor",
            "type": "boolean",
            "required": false,
            "description": "Shows the blinking cursor while streaming or revealing.",
            "defaultValue": "true"
          },
          {
            "name": "onRevealComplete",
            "type": "(() => void)",
            "required": false,
            "description": "Fires once when the reveal catches up with `text` after `streaming` has\nended — the moment the message is fully on screen."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "SubNavPanel",
    "label": "Sub-nav panel",
    "slug": "sub-nav-panel",
    "category": "layout",
    "description": "Secondary navigation column listing one section's pages, with group headings and one level of accordion nesting.",
    "client": true,
    "importPath": "rift-ds/components/SubNavPanel/SubNavPanel",
    "barrel": "main",
    "exports": [
      {
        "component": "SubNavPanel",
        "props": [
          {
            "name": "items",
            "type": "SubNavPanelItem[]",
            "required": true,
            "description": "Items to list, optionally grouped with `group` and nested one level with `children`",
            "typeRefs": [
              "SubNavPanelItem"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Heading at the top of the panel, usually the label of the item that opened it. Also the panel's accessible name, after a native `aria-label`; with neither, the panel is named \"Section navigation\".\nNote: this shadows the native `title` tooltip attribute, which SubNavPanel does not expose."
          },
          {
            "name": "activeKey",
            "type": "string",
            "required": false,
            "description": "Key of the item for the current page. Its accordion parent starts open"
          },
          {
            "name": "defaultOpenKeys",
            "type": "string[]",
            "required": false,
            "description": "Keys of the accordion rows open on first render, in addition to the active item's parent"
          },
          {
            "name": "onCollapse",
            "type": "(() => void)",
            "required": false,
            "description": "Renders a collapse button beside the heading and calls this when it is pressed"
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the collapse button. Defaults to \"Collapse <title>\", or \"Collapse panel\" when there is no title"
          },
          {
            "name": "onBack",
            "type": "(() => void)",
            "required": false,
            "description": "Renders a back row above the heading and calls this when it is pressed, for a host that drills into the panel as a screen of its own"
          },
          {
            "name": "backLabel",
            "type": "string",
            "required": false,
            "description": "Label of the back row",
            "defaultValue": "'Back'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          },
          {
            "name": "size",
            "type": "AppShellSize",
            "required": false,
            "description": "The density of the rows, on the row-control scale: `default` rows are\n40px, `compact` 32px with the small paragraph type. Beside an\nAppSidebar or inside an AppLayout it takes their size when it is given\nnone, so the two columns stay at one density.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'",
            "typeRefs": [
              "AppShellSize"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Swatch",
    "label": "Swatch",
    "slug": "swatch",
    "category": "forms",
    "description": "Clickable colour tile for preset palettes and picker triggers, with a theme-aware selection ring.",
    "client": false,
    "importPath": "rift-ds/components/Swatch/Swatch",
    "barrel": "main",
    "exports": [
      {
        "component": "Swatch",
        "props": [
          {
            "name": "value",
            "type": "string",
            "required": true,
            "description": "The colour this swatch shows — any valid CSS colour, typically a hex value"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the swatch. Defaults to the colour value, which is\nmeaningful but terse — prefer a human name (\"Teal 07\") when you have one."
          },
          {
            "name": "selected",
            "type": "boolean",
            "required": false,
            "description": "Selected state — renders the selection ring and sets aria-pressed",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Swatch size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "shape",
            "type": "\"circle\" | \"square\"",
            "required": false,
            "description": "Corner treatment — circle matches the site's preset grids; square suits picker triggers",
            "values": [
              "circle",
              "square"
            ],
            "defaultValue": "'circle'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the swatch is disabled",
            "defaultValue": "false"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Table",
    "label": "Table",
    "slug": "table",
    "category": "data-display",
    "description": "Data table with flexible cell content, striped rows, a frameless look, compact sizing, code columns, and support for icons, inputs and controls.",
    "client": false,
    "importPath": "rift-ds/components/Table/Table",
    "barrel": "main",
    "exports": [
      {
        "component": "Table",
        "props": [
          {
            "name": "columns",
            "type": "TableColumn[]",
            "required": true,
            "description": "Column definitions",
            "typeRefs": [
              "TableColumn"
            ]
          },
          {
            "name": "rows",
            "type": "TableRow[]",
            "required": true,
            "description": "Row data",
            "typeRefs": [
              "TableRow"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Visual size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "striped",
            "type": "boolean",
            "required": false,
            "description": "Alternating row background colours",
            "defaultValue": "false"
          },
          {
            "name": "bordered",
            "type": "boolean",
            "required": false,
            "description": "Adds an outer border + border-radius container, a tinted thead background,\nand `--color-divider` row lines — matching the bordered table style used on\nmarkdown content pages. `frameless` wins when both are set.",
            "defaultValue": "false"
          },
          {
            "name": "columnDividers",
            "type": "boolean",
            "required": false,
            "description": "Draws a vertical line between columns, as well as the lines between rows. A frameless table draws none.",
            "defaultValue": "false"
          },
          {
            "name": "frameless",
            "type": "boolean",
            "required": false,
            "description": "Draws the table with no frame: no outline, no header band and no column\ndividers, the first and last columns' content flush with the page, and\na hovered row lifted into a raised tile that reaches past the columns.\nThe page needs room for that reach on both sides (`--padding-400`).\nWins over `bordered`. On a phone (a viewport under `BREAKPOINT_PHONE_PX`)\nit is drawn as the plain table, the outer control as an ordinary column.",
            "defaultValue": "false"
          },
          {
            "name": "roundMarks",
            "type": "boolean",
            "required": false,
            "description": "Draws every mark in the cells (an Avatar, an AvatarGroup, an Icon tile,\na PixelAvatar tile, a logo) as a true circle whatever the theme's radius,\nthrough the shared mark hook, `--ds-mark-radius`. A wide picture is not a\nmark and keeps its corners.",
            "defaultValue": "false"
          },
          {
            "name": "outerControl",
            "type": "boolean",
            "required": false,
            "description": "With `frameless`, makes the first column the row's outer control: a\n40px column, its content centred, that sits inside the tile's start and\nshows on hover, on keyboard focus, when checked, or while any row is\nchecked. Put a drag grip or a checkbox in it. The page needs 40px of\nroom on the table's start side for it. Leave at least one other column\nwithout a width: when every column has one, the browser stretches them\nall, the control's with them.",
            "defaultValue": "false"
          },
          {
            "name": "caption",
            "type": "string",
            "required": false,
            "description": "Accessible caption for the table"
          },
          {
            "name": "captionHidden",
            "type": "boolean",
            "required": false,
            "description": "Whether to visually hide the caption (still available to screen readers)",
            "defaultValue": "false"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder rows under the header while the rows are being fetched: as many as `rows` holds, or five when it is empty.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "TableToolbar",
    "label": "Table toolbar",
    "slug": "table-toolbar",
    "category": "data-display",
    "description": "The control bar over a table: search, filter chips, sort, group, columns, density, saved views and a bulk bar, wired to a DataTable in its toolbar slot.",
    "client": true,
    "importPath": "rift-ds/components/TableToolbar/TableToolbar",
    "barrel": "main",
    "exports": [
      {
        "component": "TableToolbar",
        "props": [
          {
            "name": "columns",
            "type": "TableToolbarColumn[]",
            "required": false,
            "description": "The columns the bar filters and shows, for a bar over some other table. Inside a DataTable's `toolbar` the table's own columns are used.",
            "typeRefs": [
              "TableToolbarColumn"
            ]
          },
          {
            "name": "filters",
            "type": "Filter[]",
            "required": false,
            "description": "The filters, for controlled use. Inside a DataTable the table's filters are used unless this is set.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "defaultFilters",
            "type": "Filter[]",
            "required": false,
            "description": "Starting filters, for uncontrolled use outside a DataTable.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "onFiltersChange",
            "type": "((filters: Filter[]) => void)",
            "required": false,
            "description": "Fires with every filter after one is added, changed or removed.",
            "typeRefs": [
              "DataTableFilter"
            ]
          },
          {
            "name": "search",
            "type": "string",
            "required": false,
            "description": "The search text, for controlled use. Inside a DataTable the table's search is used unless this is set."
          },
          {
            "name": "defaultSearch",
            "type": "string",
            "required": false,
            "description": "Starting search text, for uncontrolled use outside a DataTable."
          },
          {
            "name": "onSearchChange",
            "type": "((search: string) => void)",
            "required": false,
            "description": "Fires with the search text as it changes."
          },
          {
            "name": "hiddenColumns",
            "type": "string[]",
            "required": false,
            "description": "Hidden column keys, for controlled use. Inside a DataTable the table's are used unless this is set."
          },
          {
            "name": "defaultHiddenColumns",
            "type": "string[]",
            "required": false,
            "description": "Starting hidden keys, for uncontrolled use outside a DataTable."
          },
          {
            "name": "onHiddenColumnsChange",
            "type": "((hidden: string[]) => void)",
            "required": false,
            "description": "Fires with every hidden key after the Columns panel changes one."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "The density the bar's controls take and its switch sets, for controlled use. Inside a DataTable the table's density is used unless this is set.",
            "values": [
              "compact",
              "default"
            ]
          },
          {
            "name": "defaultSize",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Starting density, for uncontrolled use outside a DataTable.",
            "values": [
              "compact",
              "default"
            ]
          },
          {
            "name": "onSizeChange",
            "type": "((size: \"default\" | \"compact\") => void)",
            "required": false,
            "description": "Fires when the density switch changes."
          },
          {
            "name": "count",
            "type": "{ shown: number; total: number; }",
            "required": false,
            "description": "The result count's numbers, outside a DataTable: rows that match and rows in all."
          },
          {
            "name": "searchable",
            "type": "boolean",
            "required": false,
            "description": "Shows the search field. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "filterable",
            "type": "boolean",
            "required": false,
            "description": "Shows the Filter button and the filter chips. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "columnsPanel",
            "type": "boolean",
            "required": false,
            "description": "Shows the Columns panel. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "densitySwitch",
            "type": "boolean",
            "required": false,
            "description": "Shows the density switch (in More when the bar folds). Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "showCount",
            "type": "boolean",
            "required": false,
            "description": "Shows the result count in the bar. Defaults to true over some other table and false inside a DataTable, whose footer carries the count; set it to move the count into the bar, and the footer leaves it out."
          },
          {
            "name": "columnOrder",
            "type": "string[]",
            "required": false,
            "description": "Every column key in display order, for controlled use. Inside a DataTable the table's order is used unless this is set."
          },
          {
            "name": "defaultColumnOrder",
            "type": "string[]",
            "required": false,
            "description": "Starting column order, for uncontrolled use outside a DataTable."
          },
          {
            "name": "onColumnOrderChange",
            "type": "((order: string[]) => void)",
            "required": false,
            "description": "Fires with the full column order after the Columns panel moves one."
          },
          {
            "name": "bulkActions",
            "type": "TableToolbarBulkAction[]",
            "required": false,
            "description": "The actions for the selected rows. Inside a DataTable with `selectable`, selecting a row turns the bar, at the same height, into the bulk bar: Clear, the count, Select all N, then these, the first non-destructive one and the first destructive one labelled and the rest in a More menu.",
            "defaultValue": "[]",
            "typeRefs": [
              "TableToolbarBulkAction"
            ]
          },
          {
            "name": "sorts",
            "type": "DataTableSort[]",
            "required": false,
            "description": "Every sort, first sort first, for controlled use. Inside a DataTable the table's sorts are used unless this is set.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "defaultSorts",
            "type": "DataTableSort[]",
            "required": false,
            "description": "Initial sorts for uncontrolled use.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "onSortsChange",
            "type": "((sorts: DataTableSort[]) => void)",
            "required": false,
            "description": "Fires with every sort after the sort panel changes one.",
            "typeRefs": [
              "DataTableSort"
            ]
          },
          {
            "name": "views",
            "type": "TableToolbarView[]",
            "required": false,
            "description": "Saved views, shown as tabs over the bar inside a DataTable: picking one\napplies its setup to the table, its tab shows a dot while the table no\nlonger matches it, and its menu saves, saves as new, resets, renames\nand deletes. For controlled use; store them however you like (each\n`view` is plain data). Pair with `onViewsChange`.",
            "typeRefs": [
              "TableToolbarView"
            ]
          },
          {
            "name": "defaultViews",
            "type": "TableToolbarView[]",
            "required": false,
            "description": "The saved views to start with, for uncontrolled use.",
            "typeRefs": [
              "TableToolbarView"
            ]
          },
          {
            "name": "onViewsChange",
            "type": "((views: TableToolbarView[]) => void)",
            "required": false,
            "description": "Fires with every view after one is saved, added, renamed or deleted.",
            "typeRefs": [
              "TableToolbarView"
            ]
          },
          {
            "name": "activeView",
            "type": "string",
            "required": false,
            "description": "The active view's id, for controlled use. Pair with `onActiveViewChange`."
          },
          {
            "name": "defaultActiveView",
            "type": "string",
            "required": false,
            "description": "The view active to begin with, for uncontrolled use. Defaults to the first."
          },
          {
            "name": "onActiveViewChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the id of the view picked or added."
          },
          {
            "name": "grouping",
            "type": "string[]",
            "required": false,
            "description": "The column keys the rows are grouped by, for controlled use. Inside a DataTable the table's grouping is used unless this is set."
          },
          {
            "name": "defaultGrouping",
            "type": "string[]",
            "required": false,
            "description": "The grouping to start with, for uncontrolled use."
          },
          {
            "name": "onGroupingChange",
            "type": "((grouping: string[]) => void)",
            "required": false,
            "description": "Fires with the new grouping when the Group panel changes it."
          },
          {
            "name": "groupable",
            "type": "boolean",
            "required": false,
            "description": "Shows the Group button, whose panel picks the column the rows group by. Defaults to true; it shows when a column is `groupable`.",
            "defaultValue": "true"
          },
          {
            "name": "sortable",
            "type": "boolean",
            "required": false,
            "description": "Shows the Sort button, whose panel orders, flips and removes the sorts. Defaults to true; inside a DataTable it shows when a column sorts, and holds one sort unless the table has `multiSort`.",
            "defaultValue": "true"
          },
          {
            "name": "primaryAction",
            "type": "TableToolbarAction",
            "required": false,
            "description": "The page's main action (New project, Invite), drawn as the primary button at the bar's end.",
            "typeRefs": [
              "TableToolbarAction"
            ]
          },
          {
            "name": "secondaryActions",
            "type": "TableToolbarAction[]",
            "required": false,
            "description": "Actions beside the primary one (Export, Import), drawn as icon buttons before it, each named and tooltipped by its label; folded, they move into the More panel.",
            "defaultValue": "[]",
            "typeRefs": [
              "TableToolbarAction"
            ]
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Any other controls at the bar's end, after the actions. Give them the bar's size, so they stand as tall as its own controls: the default size, or `compact` on a compact bar. For actions, `primaryAction` and `secondaryActions` draw bar-sized controls on their own."
          },
          {
            "name": "command",
            "type": "TableToolbarCommand",
            "required": false,
            "description": "The AI command: a button at the bar's start that turns the whole row into a\none-off composer, as selecting rows turns it into the bulk bar, whose\ntext your handler turns into a whole table setup. It reaches everything a\nview holds (filters, sorts, search, columns, pinning, grouping, density),\nso it can do in a sentence what the bar's other controls do one at a time.\nA long request grows the composer to three rows, pushing the table down.\nThe library calls no model; your handler does. A change or an error lands in\na toast, in the surrounding ToastProvider's stack if there is one, else in the\nbar's own at the bottom-right. Shows only inside a DataTable.",
            "typeRefs": [
              "TableToolbarCommand"
            ]
          },
          {
            "name": "labels",
            "type": "Partial<TableToolbarLabels>",
            "required": false,
            "description": "The bar's words, merged over their English defaults.",
            "typeRefs": [
              "TableToolbarLabels"
            ]
          },
          {
            "name": "filterLabels",
            "type": "Partial<FilterLabels>",
            "required": false,
            "description": "The filters' words, merged over their English defaults (inside a DataTable, over the table's).",
            "typeRefs": [
              "DataTableFilterLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Tabs",
    "label": "Tabs",
    "slug": "tabs",
    "category": "navigation",
    "description": "Tabs with an underline indicator, icons and counts, compact and full-width modes, and panels it can render itself.",
    "client": true,
    "importPath": "rift-ds/components/Tabs/Tabs",
    "barrel": "main",
    "exports": [
      {
        "component": "Tabs",
        "props": [
          {
            "name": "tabs",
            "type": "Tab[]",
            "required": true,
            "description": "Array of tab definitions",
            "typeRefs": [
              "Tab"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Value of the selected tab, for a controlled set. Leave it undefined to let\nthe component keep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Value of the tab selected on first render when the set is uncontrolled.\nFalls back to the first enabled tab."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the value of the tab the user selects"
          },
          {
            "name": "activeTab",
            "type": "string",
            "required": false,
            "description": "Legacy name for `value`.",
            "deprecated": "Use `value` instead."
          },
          {
            "name": "onTabChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Legacy change callback; fires alongside `onValueChange`.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Visual size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "fullWidth",
            "type": "boolean",
            "required": false,
            "description": "Whether tabs fill the available width",
            "defaultValue": "false"
          },
          {
            "name": "countLabel",
            "type": "((count: string) => string)",
            "required": false,
            "description": "What a screen reader hears after a tab's label for its count, given the count already written in the resolved locale. Defaults to \", 3\"; say what it counts (\", 3 unread\") when the label does not.",
            "defaultValue": "(count: string) => `, ${count}`"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the tab counts are written in, such as `ar-EG`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the tab list.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "TagInput",
    "label": "Tag input",
    "slug": "tag-input",
    "category": "forms",
    "description": "Multi-value text input with entries held as removable tags.",
    "client": true,
    "importPath": "rift-ds/components/TagInput/TagInput",
    "barrel": "main",
    "exports": [
      {
        "component": "TagInput",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Field label text"
          },
          {
            "name": "values",
            "type": "string[]",
            "required": false,
            "description": "Committed tags (controlled) — pair with `onValuesChange`"
          },
          {
            "name": "defaultValues",
            "type": "string[]",
            "required": false,
            "description": "Initial tags when uncontrolled"
          },
          {
            "name": "onValuesChange",
            "type": "((values: string[]) => void)",
            "required": false,
            "description": "Convenience callback receiving the full tag array whenever a tag is added\nor removed. The native `onChange` still fires for draft-text edits, which\nkeeps the standard React event signature for form libraries."
          },
          {
            "name": "maxTags",
            "type": "number",
            "required": false,
            "description": "Maximum number of tags — at the limit the input stops accepting new ones"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size (not the native character-width `size` attribute)",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — shows error styling and message",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message displayed below the control"
          },
          {
            "name": "removeLabel",
            "type": "((tag: string) => string)",
            "required": false,
            "description": "Accessible name of a tag's remove button, given the tag. Defaults to \"Remove <tag>\".",
            "defaultValue": "(tag) => `Remove ${tag}`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <input>",
            "defaultValue": "''"
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the committed tags submit with an enclosing\nform through hidden inputs, one entry per tag, nothing while disabled.\nThe draft text being typed is never submitted. Also the fallback for the\nelement id (`id || name || label`)."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Text",
    "label": "Text",
    "slug": "text",
    "category": "typography",
    "description": "Running text in a tier of the type scale, with tones, truncation, and tabular figures.",
    "client": false,
    "importPath": "rift-ds/components/Text/Text",
    "barrel": "main",
    "exports": [
      {
        "component": "Text",
        "props": [
          {
            "name": "tier",
            "type": "TextTier",
            "required": false,
            "description": "The type style: `paragraph` for body copy, `paragraph-sm` for helper copy and table cells, `caption` for the smallest notes, `overline` for an eyebrow above a title, `code` for an inline identifier in the code face.",
            "values": [
              "caption",
              "code",
              "overline",
              "paragraph",
              "paragraph-sm"
            ],
            "defaultValue": "'paragraph'",
            "typeRefs": [
              "TextTier"
            ]
          },
          {
            "name": "as",
            "type": "\"div\" | \"em\" | \"label\" | \"p\" | \"span\" | \"strong\"",
            "required": false,
            "description": "The element it renders as. Defaults to `p`; `span` sits inside a line, `label` names a control (pass `htmlFor`).",
            "values": [
              "div",
              "em",
              "label",
              "p",
              "span",
              "strong"
            ],
            "defaultValue": "'p'"
          },
          {
            "name": "tone",
            "type": "\"inherit\" | \"default\" | \"error\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "The colour role: `default` the primary text, `neutral` the secondary for quieter copy, a status role for a message of that kind, `inherit` the surrounding colour.",
            "values": [
              "default",
              "error",
              "inherit",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "weight",
            "type": "\"default\" | \"emphasis\"",
            "required": false,
            "description": "`emphasis` sets the tier's emphasis weight, the one heavier weight the type scale gives running text.",
            "values": [
              "default",
              "emphasis"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "truncate",
            "type": "boolean",
            "required": false,
            "description": "Keep the text on one line, ending in an ellipsis where it runs out of room.",
            "defaultValue": "false"
          },
          {
            "name": "lines",
            "type": "number",
            "required": false,
            "description": "Clamp the text to this many lines, ending in an ellipsis. Overrides `truncate`."
          },
          {
            "name": "numeric",
            "type": "boolean",
            "required": false,
            "description": "Tabular figures, so digits line up in a column of amounts or times.",
            "defaultValue": "false"
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\" | \"end\"",
            "required": false,
            "description": "Where the text sits on the line, along the reading direction. `end` lines up a column of amounts.",
            "values": [
              "center",
              "end",
              "start"
            ]
          },
          {
            "name": "htmlFor",
            "type": "string",
            "required": false,
            "description": "The control this text names, when `as` is `label`."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The text."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Textarea",
    "label": "Textarea",
    "slug": "textarea",
    "category": "forms",
    "description": "Multi-line text input with character counter, resize control, helper text, and error states.",
    "client": true,
    "importPath": "rift-ds/components/Textarea/Textarea",
    "barrel": "main",
    "exports": [
      {
        "component": "Textarea",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Textarea label text"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Current value (controlled). Leave it undefined for an uncontrolled\ntextarea, which keeps its own state seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initial value when uncontrolled (`value` undefined)."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring."
          },
          {
            "name": "resize",
            "type": "\"none\" | \"both\" | \"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Whether the textarea is resizable",
            "values": [
              "both",
              "horizontal",
              "none",
              "vertical"
            ],
            "defaultValue": "'vertical'"
          },
          {
            "name": "maxLength",
            "type": "number",
            "required": false,
            "description": "Max character count — shows counter when set"
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Convenience callback receiving the value directly.\nFires alongside `onChange`, which keeps the standard React event signature\nso form libraries work unmodified."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes — applied to the wrapper, not the <textarea>",
            "defaultValue": "''"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ThemePicker",
    "label": "Theme picker",
    "slug": "theme-picker",
    "category": "actions",
    "description": "A circular trigger wearing the active theme's swatch, opening a menu of every theme on offer with its colour, corner and faces.",
    "client": true,
    "importPath": "rift-ds/components/ThemePicker/ThemePicker",
    "barrel": "main",
    "exports": [
      {
        "component": "ThemePicker",
        "props": [
          {
            "name": "themes",
            "type": "ThemePickerOption[]",
            "required": true,
            "description": "The themes on offer, in the order the menu lists them.",
            "typeRefs": [
              "ThemePickerOption"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The active theme, controlled. Leave undefined to let the picker keep its own, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The active theme on first render when uncontrolled. Defaults to the first theme."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Fires with the chosen theme's value. The host applies it (a `data-brand` attribute on `<html>`, for the shipped presets)."
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether the menu is open, controlled. Leave undefined to let the picker open and close itself."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether the menu starts open when uncontrolled.",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires when the menu opens or closes."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled: the trigger takes no press and the menu cannot open.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Trigger size, on the row-control scale: `default` is 40px, `compact` 32px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "placement",
            "type": "\"top\" | \"bottom\"",
            "required": false,
            "description": "Which side of the trigger the menu prefers; it flips when that side has no room.",
            "values": [
              "bottom",
              "top"
            ],
            "defaultValue": "'bottom'"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "required": false,
            "description": "Which trigger edge the menu lines up with.",
            "values": [
              "end",
              "start"
            ],
            "defaultValue": "'end'"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "Content after the themes, below a divider: a link to make a theme of your own, say. Give each control in it `role=\"menuitem\"`, since a menu holds only menu items; the arrow keys reach it."
          },
          {
            "name": "triggerLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "Accessible name of the trigger, given the active theme's name. Defaults to \"Theme: \" followed by it.",
            "defaultValue": "(label: string) => `Theme: ${label}`"
          },
          {
            "name": "menuLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the menu.",
            "defaultValue": "'Theme'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ThemeToggle",
    "label": "Theme toggle",
    "slug": "theme-toggle",
    "category": "actions",
    "description": "The colour-mode control: System, Light and Dark over a stored setting, with the script that applies it before first paint.",
    "client": true,
    "importPath": "rift-ds/components/ThemeToggle/ThemeToggle",
    "barrel": "main",
    "exports": [
      {
        "component": "ThemeToggle",
        "props": [
          {
            "name": "value",
            "type": "\"dark\" | \"system\" | \"light\"",
            "required": false,
            "description": "The setting shown, for a host that owns colour mode (its own settings\nstore, or a library such as next-themes). A pick then only calls\n`onValueChange`, and the host applies it. Leave undefined to let the\ntoggle keep the setting in its own store, `useColorMode`.",
            "values": [
              "dark",
              "light",
              "system"
            ],
            "typeRefs": [
              "ColorModeSetting"
            ]
          },
          {
            "name": "defaultValue",
            "type": "\"dark\" | \"system\" | \"light\"",
            "required": false,
            "description": "The setting applied when the store holds no choice yet, for uncontrolled use. Without it, a first visit follows the operating system.",
            "values": [
              "dark",
              "light",
              "system"
            ],
            "typeRefs": [
              "ColorModeSetting"
            ]
          },
          {
            "name": "onValueChange",
            "type": "((value: \"dark\" | \"system\" | \"light\") => void)",
            "required": false,
            "description": "Fires with the setting after every pick, controlled or not.",
            "typeRefs": [
              "ColorModeSetting"
            ]
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Control size, on SegmentedControl's scale: `default` (the default), the height of the CommandPaletteTrigger and AiButton beside it in a top bar, or `compact`.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Show each segment's label beside its icon. Set `false` for an icon-only strip: each label becomes the segment's tooltip on hover and keyboard focus, and stays its accessible name. The labelled strip is wider than an expanded AppSidebar, so its `footerSlot` takes the icon-only strip.",
            "defaultValue": "true"
          },
          {
            "name": "cycle",
            "type": "boolean",
            "required": false,
            "description": "Draw one circle that shows the current setting and steps to the next on\neach press (System, Light, Dark), in place of the strip, for a row short\nof room, such as a condensed SiteHeader's `condensedActions`. Each label\nbecomes the circle's tooltip and its accessible name comes from `cycleLabel`.",
            "defaultValue": "false"
          },
          {
            "name": "cycleLabel",
            "type": "((current: string, next: string) => string)",
            "required": false,
            "description": "The cycle circle's accessible name, from the current setting's label and the next one's. Default: the control's `aria-label`, then both, as in \"Colour mode: Light. Switch to Dark\".",
            "defaultValue": "(current: string, next: string) => `${ariaLabel}: ${current}. Switch to ${next}`"
          },
          {
            "name": "storageKey",
            "type": "string",
            "required": false,
            "description": "The localStorage key the choice is kept under. Match the key given to `colorModeScript`. Default `theme`."
          },
          {
            "name": "systemLabel",
            "type": "string",
            "required": false,
            "description": "Label of the setting that follows the operating system.",
            "defaultValue": "'System'"
          },
          {
            "name": "lightLabel",
            "type": "string",
            "required": false,
            "description": "Label of the light setting.",
            "defaultValue": "'Light'"
          },
          {
            "name": "darkLabel",
            "type": "string",
            "required": false,
            "description": "Label of the dark setting.",
            "defaultValue": "'Dark'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ThreadHistory",
    "label": "Thread history",
    "slug": "thread-history",
    "category": "ai",
    "description": "A chat’s grouped thread rows with status dots, row menus and inline rename, for a history rail or an app sidebar section.",
    "client": false,
    "importPath": "rift-ds/components/ThreadHistory/ThreadHistory",
    "barrel": "main",
    "exports": [
      {
        "component": "ThreadHistory",
        "props": [
          {
            "name": "groups",
            "type": "ThreadPanelGroup[]",
            "required": true,
            "description": "The history, in display order. A flat list is one group with no label. Each thread takes ThreadPanel's thread shape.",
            "typeRefs": [
              "ThreadPanelGroup"
            ]
          },
          {
            "name": "activeThreadId",
            "type": "string",
            "required": false,
            "description": "Id of the thread on stage. Its row renders filled and carries `aria-current`."
          },
          {
            "name": "onThreadSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the clicked thread's id. Rows with an `href` navigate as well."
          },
          {
            "name": "threadActions",
            "type": "ThreadPanelThreadAction[]",
            "required": false,
            "description": "Shared menu actions for every thread row, behind a hover-revealed trailing trigger (always shown on a touch screen); a thread's own `actions` overrides the set. The menu renders only when `onThreadAction` is also given, and never on a `pending` row.",
            "typeRefs": [
              "ThreadPanelThreadAction"
            ]
          },
          {
            "name": "onThreadAction",
            "type": "((threadId: string, actionId: string) => void)",
            "required": false,
            "description": "Fires with the thread's id and the chosen action's id."
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<ThreadPanelThreadStatus, string>>",
            "required": false,
            "description": "Spoken text for each thread status, read after the row's title; the dot itself is decorative. Merged over the English defaults (Working, Unread, Needs input, Failed). `idle` is silent unless given a label here.",
            "typeRefs": [
              "ThreadPanelThreadStatus"
            ]
          },
          {
            "name": "pinnedLabel",
            "type": "string",
            "required": false,
            "description": "Spoken text for a `pinned` thread, read after the title and any status; the pin glyph itself is decorative.",
            "defaultValue": "'Pinned'"
          },
          {
            "name": "threadMenuLabel",
            "type": "string | ((title: string) => string)",
            "required": false,
            "description": "Accessible name for a row's menu trigger. A string is followed by a colon\nand the thread's title (\"Thread options: Q3 plan\"); a function is given\nthe title and returns the whole name, so a translation can put the title\nwhere its grammar needs it.",
            "defaultValue": "'Thread options'"
          },
          {
            "name": "renamingThreadId",
            "type": "string",
            "required": false,
            "description": "Id of the thread being renamed: its row swaps to an inline text field, prefilled with the title and selected. The host owns the state."
          },
          {
            "name": "onThreadRename",
            "type": "((threadId: string, title: string) => void)",
            "required": false,
            "description": "Fires with the thread's id and the trimmed new title when a rename commits (Enter, or focus leaving the field). An empty or unchanged value fires `onRenameCancel` instead."
          },
          {
            "name": "onRenameCancel",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when a rename ends without a change: Escape, an empty value, or an unchanged title."
          },
          {
            "name": "renameLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the inline rename field.",
            "defaultValue": "'Rename thread'"
          },
          {
            "name": "moreLabel",
            "type": "string",
            "required": false,
            "description": "Text for the quiet trailing row that reveals older threads, e.g. \"Show 20 more\". Renders only when given."
          },
          {
            "name": "onShowMore",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the more row is clicked."
          },
          {
            "name": "collapsibleSections",
            "type": "boolean",
            "required": false,
            "description": "Let the reader fold each labelled group under its heading: the heading\nbecomes a toggle with a chevron, and the rows glide shut beneath it.",
            "defaultValue": "false"
          },
          {
            "name": "collapsedSections",
            "type": "string[]",
            "required": false,
            "description": "The folded groups, by each group's `id` (its `label` when it has none). Controlled: pair it with `onCollapsedSectionsChange`. Needs `collapsibleSections`.",
            "defaultValue": "[]"
          },
          {
            "name": "onCollapsedSectionsChange",
            "type": "((collapsedSections: string[]) => void)",
            "required": false,
            "description": "Fires with the full new list of folded groups when a heading is pressed."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds five placeholder rows, a title line each, in place of the groups while the threads are being fetched.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ThreadPanel",
    "label": "Thread panel",
    "slug": "thread-panel",
    "category": "ai",
    "description": "The session-history rail for chat products: brand header, new-thread action, standing controls, projects, grouped detail-rich threads, and a profile footer.",
    "client": false,
    "importPath": "rift-ds/components/ThreadPanel/ThreadPanel",
    "barrel": "main",
    "exports": [
      {
        "component": "ThreadPanel",
        "props": [
          {
            "name": "groups",
            "type": "ThreadPanelGroup[]",
            "required": true,
            "description": "The history, in display order. A flat list is one group with no label.",
            "typeRefs": [
              "ThreadPanelGroup"
            ]
          },
          {
            "name": "activeThreadId",
            "type": "string",
            "required": false,
            "description": "Id of the thread on stage. Its row renders filled and carries `aria-current`."
          },
          {
            "name": "onThreadSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the clicked thread's id. Rows with an `href` navigate as well."
          },
          {
            "name": "threadActions",
            "type": "ThreadPanelThreadAction[]",
            "required": false,
            "description": "Shared menu actions for every thread row, behind a hover-revealed trailing trigger; a thread's own `actions` overrides the set. The menu renders only when `onThreadAction` is also given, and never on a `pending` row.",
            "typeRefs": [
              "ThreadPanelThreadAction"
            ]
          },
          {
            "name": "onThreadAction",
            "type": "((threadId: string, actionId: string) => void)",
            "required": false,
            "description": "Fires with the thread's id and the chosen action's id."
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<ThreadPanelThreadStatus, string>>",
            "required": false,
            "description": "Spoken text for each thread status, read after the row's title; the dot itself is decorative. Merged over the English defaults (Working, Unread, Needs input, Failed). `idle` is silent unless given a label here.",
            "typeRefs": [
              "ThreadPanelThreadStatus"
            ]
          },
          {
            "name": "pinnedLabel",
            "type": "string",
            "required": false,
            "description": "Spoken text for a `pinned` thread, read after the title and any status; the pin glyph itself is decorative. Not read on a `pending` row, whose name is its tooltip alone.",
            "defaultValue": "'Pinned'"
          },
          {
            "name": "threadMenuLabel",
            "type": "string | ((title: string) => string)",
            "required": false,
            "description": "Accessible name for a row's menu trigger. A string is followed by a colon\nand the thread's title (\"Thread options: Q3 plan\"); a function is given\nthe title and returns the whole name, so a translation can put the title\nwhere its grammar needs it.",
            "defaultValue": "'Thread options'"
          },
          {
            "name": "renamingThreadId",
            "type": "string",
            "required": false,
            "description": "Id of the thread being renamed: its row swaps to an inline text field, prefilled with the title and selected. The host owns the state, like everything else."
          },
          {
            "name": "onThreadRename",
            "type": "((threadId: string, title: string) => void)",
            "required": false,
            "description": "Fires with the thread's id and the trimmed new title when a rename commits (Enter, or focus leaving the field). An empty or unchanged value fires `onRenameCancel` instead."
          },
          {
            "name": "onRenameCancel",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when a rename ends without a change: Escape, an empty value, or an unchanged title."
          },
          {
            "name": "renameLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the inline rename field.",
            "defaultValue": "'Rename thread'"
          },
          {
            "name": "logo",
            "type": "ReactNode",
            "required": false,
            "description": "Brand mark slot at the top, e.g. a logo `<img>`. While collapsed it doubles as the expand button, AppSidebar's contract."
          },
          {
            "name": "logoText",
            "type": "string",
            "required": false,
            "description": "Brand name beside the logo. The header row renders only when `logo`, `logoText`, or `onExpandedChange` is given."
          },
          {
            "name": "newThreadLabel",
            "type": "string",
            "required": false,
            "description": "Text for the new-thread row. Defaults to \"New thread\". The row renders when this, `onNewThread`, or `newThreadHref` is given."
          },
          {
            "name": "newThreadIcon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Icon for the new-thread row — Material Symbol name (string) or custom element (ReactNode). Defaults to the pen-in-a-box `edit_square`, the same glyph chat headers use for New chat.",
            "defaultValue": "'edit_square'"
          },
          {
            "name": "newThreadShortcut",
            "type": "string[]",
            "required": false,
            "description": "Keyboard hint rendered as compact Kbds at the row's trailing edge, as literal keycaps, e.g. `[\"Ctrl\", \"N\"]`. Decorative — the host owns the actual binding."
          },
          {
            "name": "newThreadKeys",
            "type": "string",
            "required": false,
            "description": "Keyboard hint at the row's trailing edge in the shortcut grammar (`mod+shift+o`), drawn in the reader's platform legends. Decorative — bind the action with `useShortcut`. Wins over `newThreadShortcut`.",
            "typeRefs": [
              "Shortcut"
            ]
          },
          {
            "name": "keyLabels",
            "type": "Partial<Record<string, string>>",
            "required": false,
            "description": "Replaces any legend `newThreadKeys` is drawn with, such as `{ ctrl: 'Strg' }` for a German keyboard.",
            "typeRefs": [
              "ShortcutKeyLabels"
            ]
          },
          {
            "name": "onNewThread",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the new-thread row is clicked."
          },
          {
            "name": "newThreadHref",
            "type": "string",
            "required": false,
            "description": "Optional href — the new-thread row renders as an `<a>`."
          },
          {
            "name": "controls",
            "type": "ThreadPanelControl[]",
            "required": false,
            "description": "Standing rows between the new-thread action and the history, e.g. Automations or Settings.",
            "typeRefs": [
              "ThreadPanelControl"
            ]
          },
          {
            "name": "onControlSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the clicked control's id. Rows with an `href` navigate as well."
          },
          {
            "name": "projects",
            "type": "ThreadPanelProject[]",
            "required": false,
            "description": "Project rows between the standing controls and the history, under their own group heading. The section renders only when non-empty; collapsed, the rows fold to icon circles like the controls.",
            "typeRefs": [
              "ThreadPanelProject"
            ]
          },
          {
            "name": "projectsLabel",
            "type": "string",
            "required": false,
            "description": "The projects section's group heading text.",
            "defaultValue": "'Projects'"
          },
          {
            "name": "collapsibleSections",
            "type": "boolean",
            "required": false,
            "description": "Let the reader fold each titled section (the projects and every\nlabelled history group) under its heading: the heading becomes a toggle\nwith a chevron, and the rows glide shut beneath it. The collapsed rail\nshows no headings, so it folds nothing.",
            "defaultValue": "false"
          },
          {
            "name": "collapsedSections",
            "type": "string[]",
            "required": false,
            "description": "The folded sections: `projects` for the projects, and each group by its `id` (its `label` when it has none). Controlled: pair it with `onCollapsedSectionsChange`. Needs `collapsibleSections`.",
            "defaultValue": "[]"
          },
          {
            "name": "onCollapsedSectionsChange",
            "type": "((collapsedSections: string[]) => void)",
            "required": false,
            "description": "Fires with the full new list of folded sections when a heading is pressed."
          },
          {
            "name": "activeProjectId",
            "type": "string",
            "required": false,
            "description": "Id of the open project. Its row renders filled and carries `aria-current`."
          },
          {
            "name": "onProjectSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the clicked project's id. Rows with an `href` navigate as well."
          },
          {
            "name": "onProjectCreate",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the header's trailing new-project button is pressed. The button renders only when this is given."
          },
          {
            "name": "newProjectLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the new-project button.",
            "defaultValue": "'New project'"
          },
          {
            "name": "moreLabel",
            "type": "string",
            "required": false,
            "description": "Text for the quiet trailing row that reveals older threads, e.g. \"Show 20 more\". Renders only when given."
          },
          {
            "name": "onShowMore",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the more row is clicked."
          },
          {
            "name": "historyLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the scrollable history region.",
            "defaultValue": "'Thread history'"
          },
          {
            "name": "expanded",
            "type": "boolean",
            "required": false,
            "description": "Whether the panel is expanded (280px, labels and history showing). Collapsed it is AppSidebar's 64px icon rail: circular icon rows, the history faded out, the avatar alone in the footer.",
            "defaultValue": "true"
          },
          {
            "name": "onExpandedChange",
            "type": "((expanded: boolean) => void)",
            "required": false,
            "description": "Fires with the next state when the toggle (or, collapsed, the logo) is pressed. The toggle renders only when this is given; the panel is controlled, so the host owns the state."
          },
          {
            "name": "collapseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the header toggle while expanded.",
            "defaultValue": "'Collapse the panel'"
          },
          {
            "name": "expandLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the expand affordance while collapsed.",
            "defaultValue": "'Expand the panel'"
          },
          {
            "name": "profile",
            "type": "ThreadPanelProfile",
            "required": false,
            "description": "The signed-in person, rendered as the footer's Avatar row.",
            "typeRefs": [
              "ThreadPanelProfile"
            ]
          },
          {
            "name": "footerSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered in the footer above the profile row — a theme toggle, a storage meter. Fades out while collapsed, AppSidebar's contract."
          },
          {
            "name": "footerAction",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered below the profile row as the panel's last word, such as a full-width Button back to an index. AppSidebar's contract: it fills the panel's width, fades out with the labels while collapsed and is inert then."
          },
          {
            "name": "collapsedFooterSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered above the profile row while the panel is collapsed, in `footerSlot`'s place: the same controls at their smallest, such as a SegmentedControl's or ThemeToggle's `cycle` circle, stacked and centred on the rail's axis. AppSidebar's contract: the two forms share one cell and crossfade with the panel, and whichever is hidden is inert."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder rows in the history while the threads are being fetched. The header, search and footer stay.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ThreadTabs",
    "label": "Thread tabs",
    "slug": "thread-tabs",
    "category": "ai",
    "description": "The strip of open chat sessions: pill tabs with status dots and hover-revealed close buttons, a new-tab action, and animated enter and exit.",
    "client": true,
    "importPath": "rift-ds/components/ThreadTabs/ThreadTabs",
    "barrel": "main",
    "exports": [
      {
        "component": "ThreadTabs",
        "props": [
          {
            "name": "tabs",
            "type": "ThreadTab[]",
            "required": true,
            "description": "The open tabs, in display order. A tab added between renders glides open in place; a removed one folds away while its neighbours slide over.",
            "typeRefs": [
              "ThreadTab"
            ]
          },
          {
            "name": "activeId",
            "type": "string",
            "required": false,
            "description": "Id of the tab on stage. Its pill renders filled and carries `aria-current`."
          },
          {
            "name": "onTabSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the clicked tab's id."
          },
          {
            "name": "onTabClose",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the tab's id when its close button is pressed, or Delete lands on the focused tab. The close affordance renders only when this is given."
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<ThreadTabStatus, string>>",
            "required": false,
            "description": "Spoken text for each tab status, read after the tab's label; the dot itself is decorative. Merged over the English defaults (Working, Unread, Needs input, Failed).",
            "typeRefs": [
              "ThreadTabStatus"
            ]
          },
          {
            "name": "closeLabel",
            "type": "string | ((title: string) => string)",
            "required": false,
            "description": "Accessible name for a tab's close button. A string is followed by a colon\nand the tab's label (\"Close thread: Q3 plan\"); a function is given the\nlabel and returns the whole name, so a translation can put the label where\nits grammar needs it.",
            "defaultValue": "'Close thread'"
          },
          {
            "name": "onAdd",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the trailing new-tab button is pressed. The button renders only when this is given."
          },
          {
            "name": "addLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the new-tab button.",
            "defaultValue": "'New thread'"
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop for the tab strip. Defaults to \"Open threads\"; a native `aria-label` wins when both are passed, and names the strip rather than the wrapper.",
            "defaultValue": "'Open threads'",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "TimePicker",
    "label": "Time picker",
    "slug": "time-picker",
    "category": "forms",
    "description": "Time-of-day field with a dropdown list of selectable times.",
    "client": true,
    "importPath": "rift-ds/components/TimePicker/TimePicker",
    "barrel": "main",
    "exports": [
      {
        "component": "TimePicker",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text rendered above the trigger"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "Placeholder shown when no time is selected",
            "defaultValue": "'Select time'"
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "Currently selected time as a 24-hour \"HH:MM\" string (controlled)"
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "Initially selected time as a 24-hour \"HH:MM\" string (uncontrolled)"
          },
          {
            "name": "minTime",
            "type": "string",
            "required": false,
            "description": "Earliest generated option, as a 24-hour \"HH:MM\" string",
            "defaultValue": "'00:00'"
          },
          {
            "name": "maxTime",
            "type": "string",
            "required": false,
            "description": "Latest generated option, as a 24-hour \"HH:MM\" string",
            "defaultValue": "'23:30'"
          },
          {
            "name": "stepMinutes",
            "type": "number",
            "required": false,
            "description": "Minutes between generated options",
            "defaultValue": "30"
          },
          {
            "name": "hourFormat",
            "type": "\"12\" | \"24\"",
            "required": false,
            "description": "Display format for the trigger and options — the value stays a 24-hour\n\"HH:MM\" string either way. Defaults to the clock `locale` uses: `'12'` in\n`en-US`, `'24'` in `en-GB` and `de-DE`.",
            "values": [
              "12",
              "24"
            ]
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the times are written in, such as `de-DE`: the clock\n`hourFormat` defaults to, and the period words and their place when no\n`periodLabels` are given. Defaults to the nearest LocaleProvider's, else\n`en-US`."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the selected 24-hour \"HH:MM\" value submits with\nan enclosing form through a hidden input (nothing while no value is set,\nnothing while disabled), as Dropdown does."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the picker is disabled",
            "defaultValue": "false"
          },
          {
            "name": "required",
            "type": "boolean",
            "required": false,
            "description": "Whether the field is required",
            "defaultValue": "false"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message.",
            "defaultValue": "false"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message."
          },
          {
            "name": "errorText",
            "type": "ReactNode",
            "required": false,
            "description": "The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid; Field's spec owns the wiring."
          },
          {
            "name": "onValueChange",
            "type": "((value: string) => void)",
            "required": false,
            "description": "Called with the newly selected 24-hour \"HH:MM\" value"
          },
          {
            "name": "periodLabels",
            "type": "{ am?: string; pm?: string; }",
            "required": false,
            "description": "The period suffixes a 12-hour time is written with, as \"2:30 PM\".\nWithout them a 12-hour time is written the way `locale` writes it,\nperiod words included (\"2:30 PM\" in `en-US`). A partial set is merged\nover the English `{ am: 'AM', pm: 'PM' }`. Only read when `hourFormat`\nis `'12'`."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes, applied to the Field wrapper around the label,\ntrigger and helper text, not to the trigger button the ref and the other\nprops reach.",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Timeline",
    "label": "Timeline",
    "slug": "timeline",
    "category": "data-display",
    "description": "Ordered sequences: histories and steppers.",
    "client": false,
    "importPath": "rift-ds/components/Timeline/Timeline",
    "barrel": "main",
    "exports": [
      {
        "component": "Timeline",
        "props": [
          {
            "name": "variant",
            "type": "\"default\" | \"company\"",
            "required": false,
            "description": "Which layout the timeline draws. Omitted or `default`: a flat sequence of steps or events with dot, number or icon markers.\n`company`: roles grouped under a company logo, for résumé and pipeline histories.",
            "values": [
              "company",
              "default"
            ]
          },
          {
            "name": "items",
            "type": "TimelineItem[] | TimelineCompany[]",
            "required": true,
            "description": "The entries, in order. Their shape follows `variant`: in the default layout, steps or events (`TimelineItem`).\nIn the `company` layout, companies with their roles (`TimelineCompany`).",
            "typeRefs": [
              "TimelineCompany",
              "TimelineItem"
            ]
          },
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "`vertical` timeline (default) or `horizontal` stepper",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'vertical'"
          },
          {
            "name": "numbered",
            "type": "boolean",
            "required": false,
            "description": "Number the markers 1..n instead of dots",
            "defaultValue": "false"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the marker numbers are written in, such as `ar-EG`. Defaults to `en-US`. Timeline can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder entries, a marker beside two lines, while the entries are being fetched: as many as `items` holds, or three when it is empty.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "presentLabel",
            "type": "string",
            "required": false,
            "description": "Text shown in place of the end date for a role marked `present`",
            "defaultValue": "'Present'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Toast",
    "label": "Toast",
    "slug": "toast",
    "category": "feedback",
    "description": "Temporary notification with status variants, auto-dismiss, and stacking via ToastProvider.",
    "client": true,
    "importPath": "rift-ds/components/Toast/Toast",
    "barrel": "main",
    "exports": [
      {
        "component": "Toast",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Toast title text.\nNote: this shadows the native `title` tooltip attribute, which Toast does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "Toast description / body text"
          },
          {
            "name": "variant",
            "type": "\"error\" | \"info\" | \"positive\" | \"warning\" | \"neutral\"",
            "required": false,
            "description": "Toast variant",
            "values": [
              "error",
              "info",
              "neutral",
              "positive",
              "warning"
            ],
            "defaultValue": "'info'"
          },
          {
            "name": "dismissible",
            "type": "boolean",
            "required": false,
            "description": "Whether the toast can be manually dismissed. The dismiss button renders only when `onDismiss` is also given",
            "defaultValue": "true"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "Custom icon override — Material Symbol name (string) or custom element (ReactNode)"
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "A control under the text, such as an Undo."
          },
          {
            "name": "onDismiss",
            "type": "(() => void)",
            "required": false,
            "description": "Fires when the dismiss button is pressed. The button renders only when this is given (and `dismissible` is not false); the host owns removing the toast"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the dismiss button",
            "defaultValue": "'Dismiss notification'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "ToastProvider",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "Children that can access the toast context"
          },
          {
            "name": "position",
            "type": "\"top-right\" | \"top-left\" | \"bottom-right\" | \"bottom-left\" | \"top-center\" | \"bottom-center\"",
            "required": false,
            "description": "Position of the toast stack",
            "values": [
              "bottom-center",
              "bottom-left",
              "bottom-right",
              "top-center",
              "top-left",
              "top-right"
            ],
            "defaultValue": "'bottom-right'"
          },
          {
            "name": "maxToasts",
            "type": "number",
            "required": false,
            "description": "Maximum number of visible toasts",
            "defaultValue": "5"
          },
          {
            "name": "regionLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the toast stack's region landmark",
            "defaultValue": "'Notifications'"
          },
          {
            "name": "dismissLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of every toast's dismiss button",
            "defaultValue": "'Dismiss notification'"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ToggleGroup",
    "label": "Toggle group",
    "slug": "toggle-group",
    "category": "actions",
    "description": "A set of two-state buttons that can be toggled on or off, supporting text and icon items.",
    "client": true,
    "importPath": "rift-ds/components/ToggleGroup/ToggleGroup",
    "barrel": "main",
    "exports": [
      {
        "component": "ToggleGroup",
        "props": [
          {
            "name": "items",
            "type": "ToggleGroupItem[]",
            "required": true,
            "description": "Available items",
            "typeRefs": [
              "ToggleGroupItem"
            ]
          },
          {
            "name": "value",
            "type": "string | string[]",
            "required": false,
            "description": "Currently active value(s), controlled. Leave undefined to let the group\nkeep its own selection, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string | string[]",
            "required": false,
            "description": "Active value(s) on first render when uncontrolled (`value` undefined).",
            "defaultValue": "[]"
          },
          {
            "name": "multiple",
            "type": "boolean",
            "required": false,
            "description": "Allow multiple selection, where each item toggles on or off. Without it\nexactly one item is active once chosen, and pressing it again keeps it.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"neutral\"",
            "required": false,
            "description": "Colour of active items: `default` takes the action colour, `neutral`\nfills them grey, for a set whose selection should not carry the action\ncolour's weight.",
            "values": [
              "default",
              "neutral"
            ]
          },
          {
            "name": "variant",
            "type": "\"neutral\" | \"primary\"",
            "required": false,
            "description": "Legacy name for `tone`, from before colour moved onto its own prop:\n`primary` is `tone=\"default\"`.",
            "values": [
              "neutral",
              "primary"
            ],
            "deprecated": "Use `tone` instead."
          },
          {
            "name": "disabled",
            "type": "boolean",
            "required": false,
            "description": "Whether the whole group is disabled",
            "defaultValue": "false"
          },
          {
            "name": "onValueChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Called with the next selection — a string when single, an array when `multiple`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((value: string | string[]) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ToggleSwitch",
    "label": "Toggle switch",
    "slug": "toggle-switch",
    "category": "forms",
    "description": "Binary on/off toggle control with sliding thumb and check indicator, for settings that take effect immediately.",
    "client": true,
    "importPath": "rift-ds/components/ToggleSwitch/ToggleSwitch",
    "barrel": "main",
    "exports": [
      {
        "component": "ToggleSwitch",
        "props": [
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether the toggle is on, controlled. Leave undefined to let the switch\nkeep its own state, seeded from `defaultChecked`."
          },
          {
            "name": "defaultChecked",
            "type": "boolean",
            "required": false,
            "description": "Whether the toggle starts on when uncontrolled (`checked` undefined). Defaults to false, as every checkable control does, so a switch left uncontrolled never turns a setting on by itself.",
            "defaultValue": "false"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Label text displayed next to the toggle",
            "defaultValue": "'Toggle'"
          },
          {
            "name": "showLabel",
            "type": "boolean",
            "required": false,
            "description": "Whether to show the label",
            "defaultValue": "true"
          },
          {
            "name": "helperText",
            "type": "string",
            "required": false,
            "description": "Helper or error message rendered under the label text"
          },
          {
            "name": "error",
            "type": "boolean",
            "required": false,
            "description": "Error state — recolours the helper text and marks the switch invalid",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Component size",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "onCheckedChange",
            "type": "((checked: boolean) => void)",
            "required": false,
            "description": "Called with the next checked state when toggled"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "onChange",
            "type": "((checked: boolean) => void)",
            "required": false,
            "description": "Legacy change handler, kept for backwards compatibility.",
            "deprecated": "Use `onCheckedChange` instead."
          },
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Legacy accessible-name prop.",
            "deprecated": "Pass the native `aria-label` attribute instead."
          },
          {
            "name": "name",
            "type": "string",
            "required": false,
            "description": "Form field name. When set, the switch submits with an enclosing form\nthrough a hidden input: `value` while on, nothing while off or disabled,\nas a native checkbox does."
          },
          {
            "name": "value",
            "type": "string | number | readonly string[]",
            "required": false,
            "description": "The value submitted under `name` while on. Defaults to \"on\", the native checkbox's.",
            "defaultValue": "'on'"
          }
        ]
      },
      {
        "component": "SwitchIndicator",
        "props": [
          {
            "name": "checked",
            "type": "boolean",
            "required": false,
            "description": "Whether the switch is on.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Track size: `default` is 42×24px, `compact` 34×20px.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "ToolCall",
    "label": "Tool call",
    "slug": "tool-call",
    "category": "ai",
    "description": "The record of one tool invocation, with its arguments and result behind a disclosure.",
    "client": true,
    "importPath": "rift-ds/components/ToolCall/ToolCall",
    "barrel": "main",
    "exports": [
      {
        "component": "ToolCall",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "The tool that was invoked, shown in monospace."
          },
          {
            "name": "status",
            "type": "ToolCallStatus",
            "required": false,
            "description": "Where the call has got to. Drives the colour, the indicator, and the default status text.",
            "values": [
              "error",
              "pending",
              "running",
              "success"
            ],
            "defaultValue": "'success'",
            "typeRefs": [
              "ToolCallStatus"
            ]
          },
          {
            "name": "summary",
            "type": "string",
            "required": false,
            "description": "One line describing this particular call, e.g. the target path or query."
          },
          {
            "name": "duration",
            "type": "string",
            "required": false,
            "description": "How long the call took, e.g. \"1.2s\". Free text, so callers keep their own formatting."
          },
          {
            "name": "statusLabel",
            "type": "string",
            "required": false,
            "description": "Override the status text shown beside the indicator."
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Open state for controlled use. Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Open state for uncontrolled use.",
            "defaultValue": "false"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Fires whenever the panel opens or closes."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Controls for a call awaiting a decision — allow, deny, always allow.\nRendered outside the collapsible panel, so approving never requires\nexpanding the call first."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The call's arguments and result."
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Toolbar",
    "label": "Toolbar",
    "slug": "toolbar",
    "category": "layout",
    "description": "A grouped strip of controls in one pill shell: clusters, separators, arrow-key focus, and a glass floating variant.",
    "client": true,
    "importPath": "rift-ds/components/Toolbar/Toolbar",
    "barrel": "main",
    "exports": [
      {
        "component": "Toolbar",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "Accessible name for the toolbar — what a screen reader calls the group."
          },
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "required": false,
            "description": "Which way the controls run.",
            "values": [
              "horizontal",
              "vertical"
            ],
            "defaultValue": "'horizontal'"
          },
          {
            "name": "variant",
            "type": "\"default\" | \"floating\"",
            "required": false,
            "description": "`default` is an attached bar on the container fill; `floating` is the\nglass pill for controls hovering over content — position it with your own\nlayout (the component never fixes itself to the viewport).",
            "values": [
              "default",
              "floating"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The toolbar's controls: group unrelated clusters with `ToolbarSeparator`.\nUsually tertiary `IconButton`s and compact tertiary `Button`s, as in\n`<Toolbar aria-label=\"Formatting\"><IconButton icon=\"format_bold\" label=\"Bold\" variant=\"tertiary\" /><ToolbarSeparator /><Button label=\"Share\" variant=\"tertiary\" size=\"compact\" /></Toolbar>`;\na short run of plain text (a count, a zoom reading) can sit among them."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "ToolbarSeparator",
        "props": []
      }
    ]
  },
  {
    "kind": "component",
    "name": "Tooltip",
    "label": "Tooltip",
    "slug": "tooltip",
    "category": "overlays",
    "description": "Contextual text label that appears on hover or focus with position and delay options.",
    "client": true,
    "importPath": "rift-ds/components/Tooltip/Tooltip",
    "barrel": "main",
    "exports": [
      {
        "component": "Tooltip",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Trigger element"
          },
          {
            "name": "content",
            "type": "string",
            "required": true,
            "description": "Tooltip text content. Replaces the native `content` attribute, which only\nmeans something on a `<meta>` element."
          },
          {
            "name": "position",
            "type": "\"top\" | \"bottom\" | \"left\" | \"right\" | \"start\" | \"end\"",
            "required": false,
            "description": "Preferred position. `left` and `right` are screen sides; `start` and `end` follow the reading direction, so `end` opens to the right in English and to the left in Arabic.",
            "values": [
              "bottom",
              "end",
              "left",
              "right",
              "start",
              "top"
            ],
            "defaultValue": "'top'"
          },
          {
            "name": "showDelay",
            "type": "number",
            "required": false,
            "description": "Delay before showing (in ms)",
            "defaultValue": "300"
          },
          {
            "name": "hideDelay",
            "type": "number",
            "required": false,
            "description": "Delay before hiding (in ms)",
            "defaultValue": "150"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "TopAppBar",
    "label": "Top app bar",
    "slug": "top-app-bar",
    "category": "navigation",
    "description": "Mobile screen header with a menu or back button, title, and actions, in Rift, iOS, or Android style, collapsing on scroll.",
    "client": true,
    "importPath": "rift-ds/components/TopAppBar/TopAppBar",
    "barrel": "main",
    "exports": [
      {
        "component": "TopAppBar",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The screen's title.\nNote: this shadows the native `title` tooltip attribute, which TopAppBar does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "A second line under the title, e.g. a count or a date range"
          },
          {
            "name": "platform",
            "type": "\"default\" | \"ios\" | \"android\"",
            "required": false,
            "description": "Which platform's bar to draw. `default` is the Rift bar; `ios` is the iOS\n26 navigation bar, with glass circle buttons over content and a soft\nblurred edge; `android` is the Material 3 Expressive top app bar.",
            "values": [
              "android",
              "default",
              "ios"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "size",
            "type": "\"small\" | \"large\" | \"medium\"",
            "required": false,
            "description": "`small` puts the title in the bar. `medium` and `large` add an expanded\ntitle under it that collapses into the bar as the page scrolls; on iOS\nboth are the large title.",
            "values": [
              "large",
              "medium",
              "small"
            ],
            "defaultValue": "'small'"
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\"",
            "required": false,
            "description": "Title alignment in the bar. Defaults to centred on iOS and to the start edge elsewhere",
            "values": [
              "center",
              "start"
            ]
          },
          {
            "name": "navigation",
            "type": "\"menu\" | \"close\" | \"back\"",
            "required": false,
            "description": "The leading control: a menu button, a back button, or a close button",
            "values": [
              "back",
              "close",
              "menu"
            ]
          },
          {
            "name": "onNavigate",
            "type": "(() => void)",
            "required": false,
            "description": "Called when the leading control is pressed"
          },
          {
            "name": "navigationLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label of the leading control; defaults to \"Open menu\", \"Back\" or \"Close\""
          },
          {
            "name": "actions",
            "type": "TopAppBarAction[]",
            "required": false,
            "description": "Trailing actions. The first three show as icon buttons; any more join the\noverflow menu, ahead of `overflowActions`, where they render as plain rows\n(a menu row draws no badge and routes from `onClick`, not `href`)",
            "defaultValue": "[]",
            "typeRefs": [
              "TopAppBarAction"
            ]
          },
          {
            "name": "overflowActions",
            "type": "TopAppBarOverflowAction[]",
            "required": false,
            "description": "Actions listed in a menu behind a trailing \"More\" button",
            "defaultValue": "[]",
            "typeRefs": [
              "TopAppBarOverflowAction"
            ]
          },
          {
            "name": "overflowLabel",
            "type": "string",
            "required": false,
            "description": "Accessible label of the button that opens the overflow menu",
            "defaultValue": "'More'"
          },
          {
            "name": "badgeLabel",
            "type": "((label: string) => string)",
            "required": false,
            "description": "The accessible name of an action that carries a `badge`, given the\naction's `label`. Defaults to \"<label>, new\", e.g. \"Notifications, new\".",
            "defaultValue": "(label: string) => `${label}, new`"
          },
          {
            "name": "scrolled",
            "type": "boolean",
            "required": false,
            "description": "Whether content has scrolled under the bar, which collapses an expanded\ntitle and switches the bar to its scrolled surface. Leave unset to have\nthe bar watch `scrollTarget` itself."
          },
          {
            "name": "scrollTarget",
            "type": "HTMLElement | null",
            "required": false,
            "description": "The element whose scroll the bar watches when `scrolled` is unset. Defaults to the window"
          },
          {
            "name": "headingLevel",
            "type": "1 | 2 | 4 | 3 | 5 | 6",
            "required": false,
            "description": "Level of the title's heading element",
            "values": [
              "1",
              "2",
              "3",
              "4",
              "5",
              "6"
            ],
            "defaultValue": "1"
          },
          {
            "name": "sticky",
            "type": "boolean",
            "required": false,
            "description": "Keeps the bar stuck to the top of its scroll container",
            "defaultValue": "true"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router. Wins over a LinkProvider's; a plain\n`<a>` when neither is set.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "TreeView",
    "label": "Tree view",
    "slug": "tree-view",
    "category": "data-display",
    "description": "Collapsible hierarchy for files, folders, and nested structures.",
    "client": true,
    "importPath": "rift-ds/components/TreeView/TreeView",
    "barrel": "main",
    "exports": [
      {
        "component": "TreeView",
        "props": [
          {
            "name": "nodes",
            "type": "TreeViewNode[]",
            "required": true,
            "description": "Tree data to render",
            "typeRefs": [
              "TreeViewNode"
            ]
          },
          {
            "name": "defaultExpandedIds",
            "type": "string[]",
            "required": false,
            "description": "IDs of initially expanded branches (uncontrolled)",
            "defaultValue": "[]"
          },
          {
            "name": "expandedIds",
            "type": "string[]",
            "required": false,
            "description": "Expanded branch IDs (controlled) — pair with `onExpandedChange`"
          },
          {
            "name": "onExpandedChange",
            "type": "((ids: string[]) => void)",
            "required": false,
            "description": "Called with the full list of expanded branch IDs whenever a branch toggles"
          },
          {
            "name": "selectedId",
            "type": "string",
            "required": false,
            "description": "Selected node ID (controlled) — pair with `onSelect`"
          },
          {
            "name": "defaultSelectedId",
            "type": "string",
            "required": false,
            "description": "ID of the initially selected node (uncontrolled)"
          },
          {
            "name": "onSelect",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Called with the node's ID when a row is selected via click, Enter, or\nSpace. Intentionally shadows the native `select` event handler, which\nhas no meaning on a tree widget."
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds placeholder rows, indented like a folder and its files, in place of the tree while its nodes are being fetched.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Treemap",
    "label": "Treemap",
    "slug": "treemap",
    "category": "charts",
    "description": "Nested rectangles sized by value for part-to-whole breakdowns.",
    "client": true,
    "importPath": "rift-ds/components/Chart/Treemap",
    "barrel": "charts",
    "exports": [
      {
        "component": "Treemap",
        "props": [
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "data",
            "type": "TreemapDataItem[]",
            "required": true,
            "description": "Hierarchical data — each item needs `name` and `size` (or `children`)",
            "typeRefs": [
              "TreemapDataItem"
            ]
          },
          {
            "name": "dataKey",
            "type": "string",
            "required": false,
            "description": "Key used for sizing rectangles",
            "defaultValue": "'size'"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Chart title, in the shared chart header; it also names the figure.\nNote: this replaces the native `title` tooltip attribute, which the chart does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Description text below the title"
          },
          {
            "name": "summaryItems",
            "type": "ChartSummaryItem[]",
            "required": false,
            "description": "Summary stats displayed in the header",
            "typeRefs": [
              "ChartSummaryItem"
            ]
          },
          {
            "name": "height",
            "type": "number",
            "required": false,
            "description": "Chart area height in pixels",
            "defaultValue": "350"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "sizeLabel",
            "type": "string",
            "required": false,
            "description": "The tooltip's name for a tile's value. Defaults to \"Size\".",
            "defaultValue": "'Size'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.\nBefore its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading chart'"
          },
          {
            "name": "error",
            "type": "string",
            "required": false,
            "description": "A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given."
          },
          {
            "name": "onRetry",
            "type": "(() => void)",
            "required": false,
            "description": "Called by the error state's Try again button. Without it the error shows with no button."
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "required": false,
            "description": "What to render when there is nothing to draw, in place of the built-in empty state."
          },
          {
            "name": "stateLabels",
            "type": "Partial<ChartStateLabels>",
            "required": false,
            "description": "The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button.",
            "typeRefs": [
              "ChartStateLabels"
            ]
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes on the wrapper",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "UsageCard",
    "label": "Usage card",
    "slug": "usage-card",
    "category": "ai",
    "description": "An agent's budgets at a glance: context window and plan limits as meter rows with reset captions.",
    "client": false,
    "importPath": "rift-ds/components/UsageCard/UsageCard",
    "barrel": "main",
    "exports": [
      {
        "component": "UsageCard",
        "props": [
          {
            "name": "items",
            "type": "UsageItem[]",
            "required": true,
            "description": "The budgets to show, one meter row each",
            "typeRefs": [
              "UsageItem"
            ]
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "Card title in the shared chart-chrome header.\nNote: this shadows the native `title` tooltip attribute, which UsageCard does not expose."
          },
          {
            "name": "subtitle",
            "type": "string",
            "required": false,
            "description": "Supporting line under the title"
          },
          {
            "name": "thresholds",
            "type": "{ warning?: number; error?: number; }",
            "required": false,
            "description": "Fractions of an item's max where its fill recolours to warning and then error"
          },
          {
            "name": "bare",
            "type": "boolean",
            "required": false,
            "description": "Chrome off (no border, padding, or fill) for use inside a panel that supplies the surface",
            "defaultValue": "false"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale each meter's readout is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds a placeholder row per budget, a label line over a bar, while the usage is being fetched: as many as `items` holds, or two when it is empty.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Waveform",
    "label": "Waveform",
    "slug": "waveform",
    "category": "ai",
    "description": "Voice made visible: a row of bars dancing on the shared twelve-slot cycle, or tracking a live analyser level by level.",
    "client": false,
    "importPath": "rift-ds/components/Waveform/Waveform",
    "barrel": "main",
    "exports": [
      {
        "component": "Waveform",
        "props": [
          {
            "name": "state",
            "type": "\"idle\" | \"listening\" | \"speaking\"",
            "required": false,
            "description": "What the audio channel is doing: `idle` parks the bars low and still,\n`listening` runs a gentle half-height wave, `speaking` runs the full one.\nIgnored while `levels` drives the bars.",
            "values": [
              "idle",
              "listening",
              "speaking"
            ],
            "defaultValue": "'idle'"
          },
          {
            "name": "bars",
            "type": "number",
            "required": false,
            "description": "How many bars the wave has.",
            "defaultValue": "5"
          },
          {
            "name": "levels",
            "type": "number[]",
            "required": false,
            "description": "Live amplitudes from a real audio analyser, one 0–1 value per bar.\nProviding them switches the component to controlled mode: the CSS wave\nstops and each bar tracks its level, easing between updates."
          },
          {
            "name": "size",
            "type": "\"default\" | \"compact\"",
            "required": false,
            "description": "Bar height scale — `default` sits on `--icon-size-600`, `compact` on `--icon-size-500`.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "What a screen reader hears the indicator say. Defaults per state\n(\"Listening\", \"Speaking\", \"Microphone idle\")."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Widget",
    "label": "Widget",
    "slug": "widget",
    "category": "data-display",
    "description": "A titled section for a dashboard or settings, with rows, groups, a footer, an optional fold, and a board that packs tiles of different heights into columns.",
    "client": false,
    "importPath": "rift-ds/components/Widget/Widget",
    "barrel": "main",
    "exports": [
      {
        "component": "Widget",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The tile's heading. Also the section's accessible name, unless an `aria-label` is passed. Note: this shadows the native `title` tooltip attribute, which Widget does not expose."
          },
          {
            "name": "count",
            "type": "number",
            "required": false,
            "description": "A quiet figure after the title: how many rows the tile holds, how many are open."
          },
          {
            "name": "action",
            "type": "ReactNode",
            "required": false,
            "description": "Trailing header slot, opposite the title — a compact button, a link, a period label."
          },
          {
            "name": "titleAs",
            "type": "\"h2\" | \"h3\" | \"h4\"",
            "required": false,
            "description": "Heading element for the title, so the tile takes its place in the page's outline.",
            "values": [
              "h2",
              "h3",
              "h4"
            ],
            "defaultValue": "'h3'"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A line of quieter text under the title, saying what the section holds. It also describes the section to a screen reader."
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "required": false,
            "description": "A slot under the body, behind a divider: the section's actions (Save, Cancel), a total, a link to everything."
          },
          {
            "name": "padding",
            "type": "\"none\" | \"default\" | \"compact\"",
            "required": false,
            "description": "The inset: `default` the tile's own, `compact` a step tighter for dense settings, `none` for a body that runs edge to edge (a table, a map) while the header and footer keep the default inset.",
            "values": [
              "compact",
              "default",
              "none"
            ],
            "defaultValue": "'default'"
          },
          {
            "name": "collapsible",
            "type": "boolean",
            "required": false,
            "description": "Let the reader fold the section away: the title becomes a button that shows and hides the body and footer, which leave the tab order and the accessibility tree while hidden.",
            "defaultValue": "false"
          },
          {
            "name": "open",
            "type": "boolean",
            "required": false,
            "description": "Whether a collapsible section is open (controlled). Pair with `onOpenChange`."
          },
          {
            "name": "defaultOpen",
            "type": "boolean",
            "required": false,
            "description": "Whether a collapsible section starts open (uncontrolled). Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "onOpenChange",
            "type": "((open: boolean) => void)",
            "required": false,
            "description": "Called with the new open state when the reader folds or unfolds a collapsible section."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The tile's body: WidgetRows, WidgetGroups, a chart, a figure, a form, anything."
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the count is written in, such as `ar-EG`. Defaults to `en-US`. This component can render from a Server Component, so it takes the prop alone and reads no LocaleProvider.",
            "defaultValue": "'en-US'"
          },
          {
            "name": "loading",
            "type": "boolean",
            "required": false,
            "description": "Holds three placeholder rows in the body, in place of `children`, while the tile's content is being fetched. The header and footer stay.",
            "defaultValue": "false"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name announced while `loading`.",
            "defaultValue": "'Loading'"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "WidgetGrid",
        "props": [
          {
            "name": "columns",
            "type": "1 | 2 | 3",
            "required": false,
            "description": "The most columns the board runs to. It folds to fewer as its own width narrows.",
            "values": [
              "1",
              "2",
              "3"
            ],
            "defaultValue": "2"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The Widgets on the board, in reading order: they fill the first column, then the next."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "WidgetGroup",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "The run's quiet label, e.g. \"Waiting on you\"."
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "The rows in this run."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      },
      {
        "component": "WidgetRow",
        "props": [
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "The row's main line. Note: this shadows the native `title` tooltip attribute, which WidgetRow does not expose."
          },
          {
            "name": "description",
            "type": "string",
            "required": false,
            "description": "A quiet second line under the title: who, where, or how much."
          },
          {
            "name": "leading",
            "type": "ReactNode",
            "required": false,
            "description": "Leading mark — a StatusDot, a PixelAvatar, an Avatar, a Spinner, an icon. Decorative unless the element names itself."
          },
          {
            "name": "meta",
            "type": "ReactNode",
            "required": false,
            "description": "Trailing fact in the caption face: a date, an amount, a state."
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "required": false,
            "description": "Controls at the row's end, after the meta: an Approve and a Decline button on a request, say. A row with actions is not itself a link or a button, since a control cannot hold others, so it takes no `href` or `onClick`."
          },
          {
            "name": "href",
            "type": "string",
            "required": false,
            "description": "Renders the row as a link to this URL."
          },
          {
            "name": "chevron",
            "type": "boolean",
            "required": false,
            "description": "A trailing chevron saying the row goes somewhere, mirrored in a right-to-left context. Defaults to on for a row with `href` and off otherwise; a row whose `onClick` opens a page of its own can turn it on."
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          },
          {
            "name": "linkComponent",
            "type": "LinkComponent",
            "required": false,
            "description": "The component its links render with, such as Next.js's `Link`, so they\nnavigate through the app's router; a plain `<a>` when unset. This\ncomponent can render on the server, so it never reads a LinkProvider:\npass the prop even under one.",
            "typeRefs": [
              "LinkComponent"
            ]
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "Wizard",
    "label": "Wizard",
    "slug": "wizard",
    "category": "navigation",
    "description": "A task in steps: the stepper, the step under its heading, and Back and Continue with a running summary.",
    "client": true,
    "importPath": "rift-ds/components/Wizard/Wizard",
    "barrel": "main",
    "exports": [
      {
        "component": "Wizard",
        "props": [
          {
            "name": "steps",
            "type": "WizardStep[]",
            "required": true,
            "description": "The steps, in order.",
            "typeRefs": [
              "WizardStep"
            ]
          },
          {
            "name": "step",
            "type": "number",
            "required": false,
            "description": "The index of the step shown, for a controlled wizard. Leave it undefined to let the wizard keep its own, seeded from `defaultStep`."
          },
          {
            "name": "defaultStep",
            "type": "number",
            "required": false,
            "description": "The step shown on first render when the wizard is uncontrolled. Defaults to 0.",
            "defaultValue": "0"
          },
          {
            "name": "onStepChange",
            "type": "((step: number) => void)",
            "required": false,
            "description": "Fires with the index of the step the reader moves to, by Back, Continue or a completed step in the stepper."
          },
          {
            "name": "onFinish",
            "type": "(() => void)",
            "required": false,
            "description": "Called when the reader presses the last step's finish button."
          },
          {
            "name": "canAdvance",
            "type": "boolean",
            "required": false,
            "description": "Whether the reader can move on from the step shown: false holds Continue and Finish, while the step's own fields say what is missing: the two are disabled, or with `onBlockedAdvance` stay pressable and report the press. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "onBlockedAdvance",
            "type": "((step: number) => void)",
            "required": false,
            "description": "Called with the step's index when the reader presses Continue or Finish while `canAdvance` is false. With it set, the two buttons stay pressable on a held step, so the press can show what is missing (validate the step, focus its first error) where a disabled button could say nothing."
          },
          {
            "name": "summary",
            "type": "ReactNode",
            "required": false,
            "description": "A running figure at the start of the footer, kept in view as the steps change: a total, a count of what is chosen."
          },
          {
            "name": "allowStepClick",
            "type": "boolean",
            "required": false,
            "description": "Lets the reader go back to a completed step from the stepper. Defaults to true.",
            "defaultValue": "true"
          },
          {
            "name": "backLabel",
            "type": "string",
            "required": false,
            "description": "The back button's text. Defaults to \"Back\".",
            "defaultValue": "'Back'"
          },
          {
            "name": "nextLabel",
            "type": "string",
            "required": false,
            "description": "The next button's text. Defaults to \"Continue\".",
            "defaultValue": "'Continue'"
          },
          {
            "name": "finishLabel",
            "type": "string",
            "required": false,
            "description": "The last step's button text. Defaults to \"Finish\".",
            "defaultValue": "'Finish'"
          },
          {
            "name": "locale",
            "type": "string",
            "required": false,
            "description": "The BCP 47 locale the stepper's step numbers are written in. Defaults to the nearest LocaleProvider's, else `en-US`."
          },
          {
            "name": "headingLevel",
            "type": "2 | 4 | 3",
            "required": false,
            "description": "The step heading's place in the outline. Defaults to 2, a section of a page.",
            "values": [
              "2",
              "3",
              "4"
            ],
            "defaultValue": "2"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "component",
    "name": "WorldMap",
    "label": "World map",
    "slug": "world-map",
    "category": "maps",
    "description": "A flat world map from Natural Earth land shapes: token-coloured continents, framed bounds, and colour-carrying markers.",
    "client": true,
    "importPath": "rift-ds/components/WorldMap/WorldMap",
    "barrel": "main",
    "exports": [
      {
        "component": "WorldMap",
        "props": [
          {
            "name": "points",
            "type": "WorldMapPoint[]",
            "required": false,
            "description": "The places to mark. A point outside the framed view is simply not drawn.",
            "defaultValue": "[]",
            "typeRefs": [
              "WorldMapPoint"
            ]
          },
          {
            "name": "bounds",
            "type": "WorldMapBounds",
            "required": false,
            "description": "The window the map frames: `[west, south, east, north]` in degrees.\nIt must not cross the antimeridian. Defaults to the whole world\n(Antarctica is not in the land data). Changing it resets any zoom.",
            "defaultValue": "[-180, -58, 180, 84]",
            "typeRefs": [
              "WorldMapBounds"
            ]
          },
          {
            "name": "fit",
            "type": "\"cover\" | \"contain\"",
            "required": false,
            "description": "How the framed window meets the container: `contain` letterboxes so the\nwhole window is visible, `cover` fills the container and crops the\nwindow's edges — the full-bleed stage look.",
            "values": [
              "contain",
              "cover"
            ],
            "defaultValue": "'contain'"
          },
          {
            "name": "showZoomControls",
            "type": "boolean",
            "required": false,
            "description": "Renders the zoom pill (zoom out, a percent readout that resets the\nview, zoom in). Zoom steps into `bounds` and out past them — down to\nthe whole world with air around it, the graticule carrying on into\nthe space. Ctrl or ⌘ with the scroll wheel (a trackpad pinch) zooms at\nthe pointer; a plain scroll keeps scrolling the page. Dragging, or the\narrow keys with the map focused, moves the view anywhere on the world\nat any zoom; a finger only drags while zoomed in, so the page keeps\nits touch scroll too. Needs `interactive`.",
            "defaultValue": "false"
          },
          {
            "name": "maxZoom",
            "type": "number",
            "required": false,
            "description": "How far the zoom controls can step in, as a multiple of `bounds`.",
            "defaultValue": "8"
          },
          {
            "name": "graticuleStep",
            "type": "number",
            "required": false,
            "description": "Degrees between graticule lines. `0` removes the graticule.",
            "defaultValue": "15"
          },
          {
            "name": "showLabels",
            "type": "boolean",
            "required": false,
            "description": "Draw each point's `label` beside its marker.",
            "defaultValue": "false"
          },
          {
            "name": "activePointId",
            "type": "string",
            "required": false,
            "description": "The point to single out: its marker enlarges and its callout renders."
          },
          {
            "name": "interactive",
            "type": "boolean",
            "required": false,
            "description": "Markers are real buttons: hoverable, focusable, clickable. Off, they become inert glyphs and the map is one image.",
            "defaultValue": "true"
          },
          {
            "name": "onPointHover",
            "type": "((point: WorldMapPoint | null) => void)",
            "required": false,
            "description": "Fires as the pointer enters a marker (or it takes focus), and with `null` as it leaves.",
            "typeRefs": [
              "WorldMapPoint"
            ]
          },
          {
            "name": "onPointClick",
            "type": "((point: WorldMapPoint) => void)",
            "required": false,
            "description": "Fires when a marker is clicked.",
            "typeRefs": [
              "WorldMapPoint"
            ]
          },
          {
            "name": "renderCallout",
            "type": "((point: WorldMapPoint) => ReactNode)",
            "required": false,
            "description": "Renders the annotation for the active (or hovered) point, placed beside\nits marker in an HTML overlay; MapCallout is the intended filling. The\noverlay carries `data-side=\"left\"|\"right\"` for which side of the marker\nit opens on — toward the map's centre, where the room is.",
            "typeRefs": [
              "WorldMapPoint"
            ]
          },
          {
            "name": "renderHoverCard",
            "type": "((point: WorldMapPoint) => ReactNode)",
            "required": false,
            "description": "Wraps each marker in the library's HoverCard, with this as the card's\ncontent — the floating-panel alternative to `renderCallout`'s bare\nreadout, opening on hover or focus with the system's delays and Escape\ndismissal. Content must be phrasing-level (spans), the panel's own\nrule. Opens toward the map's centre, where the room is: downward from the upper half, upward from the lower.\nNeeds `interactive`; when both renderers are given, this one wins.",
            "typeRefs": [
              "WorldMapPoint"
            ]
          },
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "Accessible name for the map, e.g. \"Offices across the network\". The\npoint count is appended for screen readers.",
            "defaultValue": "'World map'"
          },
          {
            "name": "pointsLabel",
            "type": "((count: number) => string)",
            "required": false,
            "description": "The point count appended to the map's accessible name, given the count. Defaults to \"<count> point\" or \"<count> points\".",
            "defaultValue": "(count) => `${count} ${count === 1 ? 'point' : 'points'}`"
          },
          {
            "name": "zoomHintLabel",
            "type": "string",
            "required": false,
            "description": "The keyboard and pointer instructions appended to the map's accessible name while zooming is on.",
            "defaultValue": "'Zoom with the controls or the plus and minus keys; drag or use the arrow keys to move the map.'"
          },
          {
            "name": "zoomControlsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the group of zoom controls. Defaults to \"Map zoom controls\".",
            "defaultValue": "'Map zoom controls'"
          },
          {
            "name": "zoomOutLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the zoom-out button. Defaults to \"Zoom out\".",
            "defaultValue": "'Zoom out'"
          },
          {
            "name": "zoomInLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the zoom-in button. Defaults to \"Zoom in\".",
            "defaultValue": "'Zoom in'"
          },
          {
            "name": "zoomResetLabel",
            "type": "((percent: number) => string)",
            "required": false,
            "description": "Accessible name of the zoom readout that resets the view, given the zoom as a whole percentage. Defaults to \"Zoom <percent>%. Reset the view\".",
            "defaultValue": "(percent) => `Zoom ${percent}%. Reset the view`"
          },
          {
            "name": "className",
            "type": "string",
            "required": false,
            "description": "Additional CSS classes",
            "defaultValue": "''"
          }
        ]
      }
    ]
  },
  {
    "kind": "widget",
    "name": "ChatWidget",
    "label": "AI chat",
    "slug": "ai-chat",
    "category": "widget",
    "description": "The whole AI chat: the panel, or the page itself in an app shell mode, the streaming replies, the history, the cards and questions a reply can carry and the server handlers, set up with props.",
    "client": true,
    "importPath": "rift-ds/chat",
    "barrel": "chat",
    "exports": [
      {
        "component": "ChatWidget",
        "props": [
          {
            "name": "fullscreenEnabled",
            "type": "boolean",
            "required": false,
            "description": "Show the expand toggle. A host whose stage is always a takeover hides it.",
            "defaultValue": "true"
          },
          {
            "name": "closeEnabled",
            "type": "boolean",
            "required": false,
            "description": "Show the header's close button. A host that seats the chat as the page\nitself rather than as a panel over one has nothing to close back to,\nso it turns this off.",
            "defaultValue": "true"
          },
          {
            "name": "placementEnabled",
            "type": "boolean",
            "required": false,
            "description": "Show the header's Chat position menu (dock right, dock left, floating). Off by default: a host turns it on only when it implements the seats the menu offers, as ChatLauncher does.",
            "defaultValue": "false"
          },
          {
            "name": "compact",
            "type": "boolean",
            "required": false,
            "description": "Narrow insets for phone-width hosts.",
            "defaultValue": "false"
          },
          {
            "name": "size",
            "type": "AppShellSize",
            "required": false,
            "description": "The app shell's density: `compact` draws the header's controls at\n32px, `default` at 40px. Left out, the nearest AppShellSizeProvider's\n(AppLayout mounts one). Unrelated to `compact`, the phone insets.",
            "values": [
              "compact",
              "default"
            ],
            "defaultValue": "'default'",
            "typeRefs": [
              "AppShellSize"
            ]
          },
          {
            "name": "layout",
            "type": "ChatLayout",
            "required": false,
            "description": "Seat the widget as a page in one of AppLayout's shell modes, for a host\nwhere the chat is the page: `flush` (the rail on the shell colour),\n`floating` (the rail in a card) or `inset` (the conversation and panels\nraised). Left out, it draws no shell, as a panel does. Narrow hosts fall\nback to flush, and phones to the plain full-screen chat.",
            "values": [
              "floating",
              "flush",
              "inset"
            ],
            "typeRefs": [
              "ChatLayout"
            ]
          },
          {
            "name": "backdrop",
            "type": "ChatBackdrop",
            "required": false,
            "description": "What the flush layout lies on: `blur` (the default) frosts whatever is\nbehind the widget, for a chat resting above something; `solid` sets the\nrail on the shell colour, for a chat that is its own page. Ignored\nwithout `layout`, and by the other modes.",
            "values": [
              "blur",
              "solid"
            ],
            "defaultValue": "'blur'",
            "typeRefs": [
              "ChatBackdrop"
            ]
          },
          {
            "name": "phone",
            "type": "boolean",
            "required": false,
            "description": "The host is a phone viewport, where the soft keyboard will claim the\nlower half of the screen the moment the composer is focused. The\nwelcome screen stacks instead of centring the composer: greeting in\nthe middle of the empty thread, starters directly above the composer,\ncomposer pinned to the bottom from the first paint.",
            "defaultValue": "false"
          },
          {
            "name": "title",
            "type": "string",
            "required": false,
            "description": "The header brand name, which also seeds the agent's PixelAvatar.\nNote: not the native `title` tooltip attribute; ChatWidget spreads no native attributes.",
            "defaultValue": "'Assistant'"
          },
          {
            "name": "flow",
            "type": "\"top-down\" | \"bottom-up\"",
            "required": false,
            "description": "Which way the conversation reads. `top-down` (the default) floats each\nnew turn to the top of the thread and streams the answer in below it.\n`bottom-up` is the classic message thread: turns stack from the bottom,\nthe newest just above the composer, and the view follows the answer.",
            "values": [
              "bottom-up",
              "top-down"
            ],
            "defaultValue": "'top-down'"
          },
          {
            "name": "placeholder",
            "type": "string",
            "required": false,
            "description": "The composer's placeholder text.",
            "defaultValue": "'Ask anything'"
          },
          {
            "name": "questionsPlaceholder",
            "type": "string",
            "required": false,
            "description": "The composer's placeholder while a set of questions holds it: the answer goes in the card, or the card is skipped.",
            "defaultValue": "'Answer the questions above, or skip them'"
          },
          {
            "name": "showStarters",
            "type": "boolean",
            "required": false,
            "description": "Show the conversation starters on the welcome screen.",
            "defaultValue": "true"
          },
          {
            "name": "logo",
            "type": "string | ReactNode | null",
            "required": false,
            "description": "The header mark: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows the name alone.",
            "defaultValue": "null"
          },
          {
            "name": "tagline",
            "type": "string | ((greeting: string) => string)",
            "required": false,
            "description": "The welcome screen's large line, ChatWelcome's `tagline`: a string (empty leaves it out) or a function of the greeting. Defaults to \"How can I help you today?\".",
            "defaultValue": "'How can I help you today?'"
          },
          {
            "name": "showGreeting",
            "type": "boolean",
            "required": false,
            "description": "Show the welcome screen's time-of-day greeting. On by default.",
            "defaultValue": "true"
          },
          {
            "name": "welcomeLogo",
            "type": "string | ReactNode | null",
            "required": false,
            "description": "A mark over the welcome heading, ChatWelcome's `logo`. None by default.",
            "defaultValue": "null"
          },
          {
            "name": "welcomeDescription",
            "type": "ReactNode",
            "required": false,
            "description": "A paragraph under the welcome tagline, ChatWelcome's `description`. None by default."
          },
          {
            "name": "welcomeAlign",
            "type": "\"center\" | \"start\"",
            "required": false,
            "description": "The welcome heading's alignment over the composer, ChatWelcome's `align`.",
            "values": [
              "center",
              "start"
            ],
            "defaultValue": "'start'"
          },
          {
            "name": "starters",
            "type": "Starter[]",
            "required": false,
            "description": "The conversation starters: a few pre-written questions. Each must fit the chip budget (SUGGESTION_MAX_CHARS); one that does not is dropped rather than clipped.",
            "typeRefs": [
              "Starter"
            ]
          },
          {
            "name": "startersLayout",
            "type": "\"list\" | \"stack\"",
            "required": false,
            "description": "The starters' PromptSuggestions layout: `stack` (the default) or `list`. Both stage the same reveal.",
            "values": [
              "list",
              "stack"
            ],
            "defaultValue": "'stack'"
          },
          {
            "name": "startersNumbered",
            "type": "boolean",
            "required": false,
            "description": "Number a `list` of starters, as PromptSuggestions' `numbered`. Off by default.",
            "defaultValue": "false"
          },
          {
            "name": "startersTitle",
            "type": "string",
            "required": false,
            "description": "A title over a `list` of starters, as PromptSuggestions' `title`; it names the list in place of `startersLabel`."
          },
          {
            "name": "startersKey",
            "type": "string",
            "required": false,
            "description": "Keys the starters' staged reveal: a new key replays the generation beat, the same key shows the set standing. A host whose starters follow the page passes the pathname.",
            "defaultValue": "''"
          },
          {
            "name": "startersPending",
            "type": "boolean",
            "required": false,
            "description": "Holds the starters' shimmer while the host is still writing them, for starters a model generates: the set reveals the moment this turns false, without the staged beat. Off by default.",
            "defaultValue": "false"
          },
          {
            "name": "composerActions",
            "type": "ReactNode",
            "required": false,
            "description": "Replaces the composer's leading actions (the model picker)."
          },
          {
            "name": "composerGlow",
            "type": "boolean | \"streaming\"",
            "required": false,
            "description": "The composer's gradient ring, Composer's `aiGlow`: `'streaming'` (the default) lights it only while a reply is in flight, `true` also on focus, `false` never.",
            "defaultValue": "'streaming'"
          },
          {
            "name": "composerGlass",
            "type": "boolean",
            "required": false,
            "description": "Composer's `glass`, for a chat on a picture or shader. Off by default.",
            "defaultValue": "false"
          },
          {
            "name": "models",
            "type": "ChatModelOption[]",
            "required": false,
            "description": "The models the picker offers. The pick rides on each send as a wire value; the server resolves it. Omit for no picker.",
            "typeRefs": [
              "ChatModelOption"
            ]
          },
          {
            "name": "defaultModel",
            "type": "string",
            "required": false,
            "description": "The picker's selection before the server has reported its default. Defaults to the first model."
          },
          {
            "name": "lockedModelDescription",
            "type": "string",
            "required": false,
            "description": "The one line a locked model shows in place of its description.",
            "defaultValue": "'Paused for today to stay in budget.'"
          },
          {
            "name": "fileAttachments",
            "type": "boolean",
            "required": false,
            "description": "Let the visitor attach files: an attach button, paste, drop anywhere\non the chat, and long pastes folded into a tile. Files are read in the\nbrowser for previews; what reaches the transport is names and kinds.",
            "defaultValue": "false"
          },
          {
            "name": "maxAttachments",
            "type": "number",
            "required": false,
            "description": "Most files the visitor may queue on one message.",
            "defaultValue": "10"
          },
          {
            "name": "maxAttachmentBytes",
            "type": "number",
            "required": false,
            "description": "Largest file the visitor may queue, in bytes.",
            "defaultValue": "50 * 1024 * 1024",
            "defaultResolved": 52428800
          },
          {
            "name": "mentions",
            "type": "MentionSource[]",
            "required": false,
            "description": "What the visitor can reference while typing: one source per trigger\ncharacter, drawn as tags in the composer and in the sent bubble.",
            "typeRefs": [
              "MentionSource"
            ]
          },
          {
            "name": "threads",
            "type": "RailSlot",
            "required": false,
            "description": "A session-history rail. `true` seats the built-in ChatThreads, an\nAppSidebar: inline when wide, its drawer from the header when narrow.\nA render prop seats your own, inline or as a slide-over sheet.",
            "typeRefs": [
              "RailSlot"
            ]
          },
          {
            "name": "threadsProps",
            "type": "Omit<ChatThreadsProps, \"close\" | \"overlay\">",
            "required": false,
            "description": "Props for the built-in threads rail when `threads` is `true`.",
            "typeRefs": [
              "ChatThreadsProps"
            ]
          },
          {
            "name": "tabs",
            "type": "boolean | ReactNode",
            "required": false,
            "description": "An open-sessions tab strip as its own row under the header. `true` seats the built-in ChatTabs; a node seats your own."
          },
          {
            "name": "tabsProps",
            "type": "ChatTabsProps",
            "required": false,
            "description": "Props for the built-in tab strip when `tabs` is `true`: its name, its close buttons' names and its spoken statuses.",
            "typeRefs": [
              "ChatTabsProps"
            ]
          },
          {
            "name": "aside",
            "type": "((ctx: { overlay: boolean; close: () => void; }) => ReactNode)",
            "required": false,
            "description": "A companion rail on the trailing edge, the mirror of `threads`: a render prop for your own pane, seated inline on a wide host and raised as a bottom sheet from a header button on a narrow one. For the built-in pane pass `agent` instead."
          },
          {
            "name": "agent",
            "type": "ChatAgentOptions",
            "required": false,
            "description": "The built-in agent pane: who the agent is and what it has been doing. Seated like `aside`.",
            "typeRefs": [
              "ChatAgentOptions"
            ]
          },
          {
            "name": "artifacts",
            "type": "boolean",
            "required": false,
            "description": "Seat the artifact panel: a reply's artifact draws a tile that opens it beside the conversation (a bottom sheet on a narrow host), in the trailing seat the agent pane shares. Off, there is no button, tile or panel.",
            "defaultValue": "false"
          },
          {
            "name": "context",
            "type": "ChatContext | null",
            "required": false,
            "description": "What the chat is looking at, named on the composer's context note: a page, a selection, a passage. Omit for none. A host whose context follows the reader (rows they ticked, text they highlighted) updates it as they go, and can offer a way back and repeat it on each message sent.",
            "typeRefs": [
              "ChatContext"
            ]
          },
          {
            "name": "contextClearLabel",
            "type": "string",
            "required": false,
            "description": "The accessible name of the context note's clear button, shown when `context.onClear` is set. Defaults to \"Clear context\".",
            "defaultValue": "'Clear context'"
          },
          {
            "name": "contextLabel",
            "type": "string | null",
            "required": false,
            "description": "The composer's context note, naming what the chat is looking at.",
            "deprecated": "Use `context` with its `label`."
          },
          {
            "name": "contextPlacement",
            "type": "\"inside\" | \"above\"",
            "required": false,
            "description": "Where the context note sits: `inside` the composer, at the top of the shell, or `above` it as a bar of its own. Defaults to `inside`, the Composer's own default. A note alone never brings the composer's footer: with nothing else to seat there, it sits over the one-row composer.",
            "values": [
              "above",
              "inside"
            ],
            "defaultValue": "'inside'"
          },
          {
            "name": "contextNote",
            "type": "((title: string) => string)",
            "required": false,
            "description": "The composer's context note, written from `contextLabel`, for a host still on the label prop; `context` takes its `note` as a line.",
            "defaultValue": "(title: string) => `Looking at “${title}”`",
            "deprecated": "Use `context` with its `note`."
          },
          {
            "name": "attachHint",
            "type": "((maxSize: string, maxFiles: number, maxBytes: number) => string)",
            "required": false,
            "description": "The second line of the drop overlay with attachments on, written from the limits: the largest file as text (\"50 MB\"), the most files per message, and the largest file in bytes for a host that formats sizes itself. Defaults to `Up to <maxSize> each · <maxFiles> files max`, which reads the first two and leaves `maxBytes` to a custom hint.",
            "defaultValue": "(maxSize: string, maxFiles: number) =>\n  `Up to ${maxSize} each · ${maxFiles} files max`"
          },
          {
            "name": "greetings",
            "type": "Partial<GreetingCopy>",
            "required": false,
            "description": "The welcome greeting for each part of the visitor's day; a key left out keeps its English. Defaults to \"Good morning\", \"Good afternoon\" and \"Good evening\".",
            "typeRefs": [
              "GreetingCopy"
            ]
          },
          {
            "name": "placementLabels",
            "type": "Partial<Record<ChatPlacement, string>>",
            "required": false,
            "description": "The Chat position menu's rows, one per seat; a key left out keeps its English. Defaults to \"Dock right\", \"Dock left\" and \"Floating\".",
            "typeRefs": [
              "ChatPlacement"
            ]
          },
          {
            "name": "agentStatus",
            "type": "string",
            "required": false,
            "description": "The status line under the agent's name in the agent pane, where `agent` brings no `profile` of its own. Defaults to \"Connected\".",
            "defaultValue": "'Connected'"
          },
          {
            "name": "artifactPanelTitle",
            "type": "string",
            "required": false,
            "description": "The artifact panel's title while nothing is on stage. Defaults to \"Artifacts\".",
            "defaultValue": "'Artifacts'"
          },
          {
            "name": "artifactEmptyTitle",
            "type": "string",
            "required": false,
            "description": "The artifact panel's empty-state heading. Defaults to \"Nothing here yet\".",
            "defaultValue": "'Nothing here yet'"
          },
          {
            "name": "artifactEmptyDescription",
            "type": "string",
            "required": false,
            "description": "The artifact panel's empty-state description. Defaults to \"What the chat makes for you, like a dashboard or a page, opens in this panel.\"",
            "defaultValue": "'What the chat makes for you, like a dashboard or a page, opens in this panel.'"
          },
          {
            "name": "widgets",
            "type": "ReactNode",
            "required": false,
            "description": "A widget slot on the welcome screen, under the composer and its\nstarters. It takes any content and keeps its natural height, laid out\nby `widgetsLayout`, so the empty chat reads as a home page rather than\na blank prompt. It leaves\nwith the first message, like the rest of the welcome dressing."
          },
          {
            "name": "widgetsLayout",
            "type": "\"scroll\" | \"fit\"",
            "required": false,
            "description": "How the widget slot takes its room: `fit` keeps the welcome to one\nviewport, the composer centred and the widgets below it (scrolling if\ntaller than the widget); `scroll` makes the welcome a page whose\nwidgets run on below the fold.",
            "values": [
              "fit",
              "scroll"
            ],
            "defaultValue": "'fit'"
          },
          {
            "name": "widgetsWidth",
            "type": "\"wide\" | \"column\"",
            "required": false,
            "description": "How wide the widget slot runs. `column` holds it to the composer's\nbounding box; `wide` lets it run past them, for a dashboard.",
            "values": [
              "column",
              "wide"
            ],
            "defaultValue": "'column'"
          },
          {
            "name": "disclaimer",
            "type": "ReactNode",
            "required": false,
            "description": "The quiet line pinned to the widget's floor: what the chat is and where its policy lives.",
            "defaultValue": "'Answers may be wrong.'"
          },
          {
            "name": "startersLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the welcome screen's conversation starters. Defaults to \"Conversation starters\".",
            "defaultValue": "'Conversation starters'"
          },
          {
            "name": "newChatLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the header's new-chat button. Defaults to \"New chat\".",
            "defaultValue": "'New chat'"
          },
          {
            "name": "showAgentLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the agent-pane toggle while the pane is closed. Defaults to \"Show the agent panel\".",
            "defaultValue": "'Show the agent panel'"
          },
          {
            "name": "hideAgentLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the agent-pane toggle while the pane is open. Defaults to \"Hide the agent panel\".",
            "defaultValue": "'Hide the agent panel'"
          },
          {
            "name": "closeAgentLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the agent pane's own close button, and of the scrim that closes the pane's bottom sheet. Defaults to \"Close the agent panel\".",
            "defaultValue": "'Close the agent panel'"
          },
          {
            "name": "showArtifactLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the artifact-panel toggle while the panel is closed. Defaults to \"Show the artifact panel\".",
            "defaultValue": "'Show the artifact panel'"
          },
          {
            "name": "hideArtifactLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the artifact-panel toggle while the panel is open. Defaults to \"Hide the artifact panel\".",
            "defaultValue": "'Hide the artifact panel'"
          },
          {
            "name": "closeArtifactLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the scrim that closes the artifact panel's bottom sheet. Defaults to \"Close the artifact panel\".",
            "defaultValue": "'Close the artifact panel'"
          },
          {
            "name": "placementLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the Chat position menu's button, and the heading of its group. Defaults to \"Chat position\".",
            "defaultValue": "'Chat position'"
          },
          {
            "name": "enterFullscreenLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the expand toggle in panel view. Defaults to \"Enter full screen\".",
            "defaultValue": "'Enter full screen'"
          },
          {
            "name": "exitFullscreenLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the expand toggle in full-screen view. Defaults to \"Exit full screen\".",
            "defaultValue": "'Exit full screen'"
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the header's close button. Defaults to \"Close chat\".",
            "defaultValue": "'Close chat'"
          },
          {
            "name": "openThreadsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the header button that opens the chat-history sheet on a narrow host. Defaults to \"Open the chat history\".",
            "defaultValue": "'Open the chat history'"
          },
          {
            "name": "closeThreadsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the scrim that closes the chat-history sheet. Defaults to \"Close the chat history\".",
            "defaultValue": "'Close the chat history'"
          },
          {
            "name": "modelPickerLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the composer's model picker. Defaults to \"Choose a model\".",
            "defaultValue": "'Choose a model'"
          },
          {
            "name": "sendLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the composer's send button. Defaults to \"Send\".",
            "defaultValue": "'Send'"
          },
          {
            "name": "copyResponseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of a reply's copy button. Defaults to \"Copy response\".",
            "defaultValue": "'Copy response'"
          },
          {
            "name": "copiedResponseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of a reply's copy button once the copy has landed. Defaults to \"Copied\".",
            "defaultValue": "'Copied'"
          },
          {
            "name": "copiedAnnouncementLabel",
            "type": "string",
            "required": false,
            "description": "What screen readers hear once a reply has been copied. Defaults to \"Copied to clipboard\".",
            "defaultValue": "'Copied to clipboard'"
          },
          {
            "name": "goodResponseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of a reply's thumbs-up button. Defaults to \"Good response\".",
            "defaultValue": "'Good response'"
          },
          {
            "name": "badResponseLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of a reply's thumbs-down button. Defaults to \"Bad response\".",
            "defaultValue": "'Bad response'"
          },
          {
            "name": "followupsLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the follow-up question row under a finished answer. Defaults to \"Follow-up questions\".",
            "defaultValue": "'Follow-up questions'"
          },
          {
            "name": "pastedTextLabel",
            "type": "string",
            "required": false,
            "description": "The name a long paste's tile wears in the composer and the sent message. Defaults to \"Pasted text\"."
          },
          {
            "name": "reasoningLabel",
            "type": "((durationSeconds: number) => string)",
            "required": false,
            "description": "The reasoning disclosure's summary once the thinking is over, given the seconds it took when known. Defaults to \"Thought for <n>s\", or \"Thought process\" with no duration."
          },
          {
            "name": "awaitingApprovalLabel",
            "type": "string",
            "required": false,
            "description": "A reply's status line while a card in it waits on the reader's Confirm. Defaults to \"Waiting for approval\"."
          },
          {
            "name": "composerLabels",
            "type": "Pick<ComposerProps, \"aria-label\" | \"attachmentTileLabels\" | \"attachLabel\" | \"dropLabel\" | \"filesLabel\" | \"formatFileAnnouncement\" | \"formatMentionAnnouncement\" | \"stopLabel\">",
            "required": false,
            "description": "The composer's words, over Composer's English defaults (its `*Label` props, `attachmentTileLabels` included). The send button's name is `sendLabel`.",
            "typeRefs": [
              "ComposerProps"
            ]
          },
          {
            "name": "attachmentDropZoneLabels",
            "type": "Pick<AttachmentDropZoneProps, \"label\">",
            "required": false,
            "description": "The drop overlay's headline when a file is dragged over the chat with attachments on, over AttachmentDropZone's \"Drop files to attach\". Its second line is `attachHint`.",
            "typeRefs": [
              "AttachmentDropZoneProps"
            ]
          },
          {
            "name": "renderAttachmentPreview",
            "type": "((item: AttachmentItem) => ReactNode)",
            "required": false,
            "description": "Draws a sent file in the viewer its tile opens, in place of the built-in view: a document renderer of the host's own, a spreadsheet. Return nothing to keep the built-in view, which shows pictures, pasted text, and a PDF or a text file that carries a `fileUrl`.",
            "typeRefs": [
              "AttachmentGroupProps",
              "AttachmentItem"
            ]
          },
          {
            "name": "onAttachmentDownload",
            "type": "((item: AttachmentItem) => void)",
            "required": false,
            "description": "Called with a sent file when the viewer's Download is pressed. Its presence renders the button.",
            "typeRefs": [
              "AttachmentGroupProps",
              "AttachmentItem"
            ]
          },
          {
            "name": "attachmentGroupLabels",
            "type": "Pick<AttachmentGroupProps, \"label\" | \"showMoreLabel\" | \"showLessLabel\" | \"attachmentTileLabels\" | \"attachmentViewerLabels\">",
            "required": false,
            "description": "The words of the files on a sent message, over AttachmentGroup's English defaults: the list's name (\"Attachments\"), the overflow buttons (\"Show 3 more\", \"Show fewer\"), the tiles' status lines (`attachmentTileLabels`) and the viewer a pressed file opens in (`attachmentViewerLabels`).",
            "typeRefs": [
              "AttachmentGroupProps"
            ]
          },
          {
            "name": "chatThreadLabels",
            "type": "Pick<ChatThreadProps, \"aria-label\" | \"ariaLabel\" | \"jumpLabel\">",
            "required": false,
            "description": "The conversation's names, over ChatThread's English defaults: the scrolling region (\"Conversation\", as `aria-label`; the deprecated `ariaLabel` still works) and the scroll-to-latest control (\"Scroll to the latest message\").",
            "typeRefs": [
              "ChatThreadProps"
            ]
          },
          {
            "name": "modelPickerLabels",
            "type": "Pick<ModelPickerProps, \"placeholder\" | \"listLabel\">",
            "required": false,
            "description": "The model picker's words, over ModelPicker's English defaults: the open list's name (\"Model\") and the trigger's text when nothing is selected (\"Choose a model\"). The trigger's own name is `modelPickerLabel`.",
            "typeRefs": [
              "ModelPickerProps"
            ]
          },
          {
            "name": "artifactPanelLabels",
            "type": "Pick<ArtifactPanelProps, \"collapseLabel\" | \"closeLabel\" | \"expandLabel\" | \"previewLabel\" | \"codeLabel\" | \"viewLabel\" | \"codeBlockLabels\">",
            "required": false,
            "description": "The artifact panel's words, over ArtifactPanel's English defaults: the view switch (\"Preview\", \"Code\", \"Artifact view\"), the expand and close buttons (\"Expand the artifact\", \"Collapse the artifact\", \"Close the artifact\") and the code view's CodeBlock (`codeBlockLabels`).",
            "typeRefs": [
              "ArtifactPanelProps"
            ]
          },
          {
            "name": "agentRailLabels",
            "type": "Pick<AgentRailProps, \"tabsLabel\">",
            "required": false,
            "description": "The agent pane's words, over AgentRail's English defaults: the tab strip's name (\"Agent views\"). The pane's close is `closeAgentLabel`.",
            "typeRefs": [
              "AgentRailProps"
            ]
          },
          {
            "name": "questionCardLabels",
            "type": "Partial<QuestionCardLabels>",
            "required": false,
            "description": "The words of a question card a reply ends in, over QuestionCard's English defaults: the step count (\"1 of 3\"), the buttons (\"Back\", \"Next\", \"Send\", \"Skip\"), the records (\"Skipped\", \"Not answered\", \"(chosen)\"), the pick lines (\"Choose one\") and the \"Something else\" row.",
            "typeRefs": [
              "QuestionCardLabels"
            ]
          },
          {
            "name": "questionSummaryLabels",
            "type": "Pick<QuestionSummaryProps, \"missingLabel\">",
            "required": false,
            "description": "The words of a sent set of answers, over QuestionSummary's English default: what stands in for a question left without an answer (\"No answer\").",
            "typeRefs": [
              "QuestionSummaryProps"
            ]
          },
          {
            "name": "codeBlockLabels",
            "type": "(Pick<CodeBlockProps, \"copyLabel\" | \"copyText\" | \"copiedLabel\"> & { codeLabel?: ((language: string) => string); })",
            "required": false,
            "description": "The words of a reply's fenced code, over CodeBlock's English defaults: the copy button (\"Copy code\", \"Copy\", \"Copied\"), and the code region's name, given the fence's language (\"Code: bash\", or \"Code\" with none).",
            "typeRefs": [
              "CodeBlockProps"
            ]
          },
          {
            "name": "promptSuggestionsLabels",
            "type": "Pick<PromptSuggestionsProps, \"chosenLabel\">",
            "required": false,
            "description": "The follow-up row's words, over PromptSuggestions' English default: the hidden text read after the sent suggestion (\"(chosen)\"). The row's name is `followupsLabel`.",
            "typeRefs": [
              "PromptSuggestionsProps"
            ]
          }
        ]
      },
      {
        "component": "ChatProvider",
        "props": [
          {
            "name": "transport",
            "type": "ChatTransport",
            "required": false,
            "description": "Where the conversation goes. Defaults to the fetch transport against\n`endpoint`, carrying the visitor's model pick. A script from\n`scriptChat()` runs the widget with no backend at all.",
            "typeRefs": [
              "ChatTransport"
            ]
          },
          {
            "name": "wrapTransport",
            "type": "((base: ChatTransport) => ChatTransport)",
            "required": false,
            "description": "Wraps the default transport instead of replacing it: handed the fetch\ntransport, which carries the reader's model pick and `getContext`, it\nreturns the transport the chat uses, so a host can add to the stream (a\ncard the reply opens with, a log) and keep that wiring. Pass a stable\nfunction, declared outside the component or memoised, that reads what it\nneeds when it runs rather than from render. Ignored with a `transport`.",
            "typeRefs": [
              "ChatTransport"
            ]
          },
          {
            "name": "pageActions",
            "type": "Record<string, (input: unknown, action: ChatPageAction) => void>",
            "required": false,
            "description": "What the page does when a reply sends an `action` event, by the action's\n`name`: go to a page, set a table's view, open a tab. Each runs once, as\nthe event arrives, never again on a redraw. The input came from the model,\nso a handler checks it before acting on it. A name with no handler is\nignored, with a warning in development.",
            "typeRefs": [
              "ChatPageAction"
            ]
          },
          {
            "name": "endpoint",
            "type": "string",
            "required": false,
            "description": "The endpoint the default transport posts to.",
            "defaultValue": "'/api/chat'"
          },
          {
            "name": "getContext",
            "type": "(() => string | null)",
            "required": false,
            "description": "What the default transport sends as the request's context, read at each\nsend: the page by default (`window.location.pathname`). A host whose chat\nfollows more than the page (a highlight, a selection) returns its own\nstring, which its handler's `sanitiseContext` checks. Pass a stable\nfunction (one that reads the latest state itself), since a new one makes\na new transport. A `transport` carries its own; the follow-ups still\nread this one. While the widget's `context` is set, each message keeps\nthe value read at its send, for the handler's `messageContext`."
          },
          {
            "name": "defaultPlacement",
            "type": "ChatPlacement",
            "required": false,
            "description": "The seat the panel opens in.",
            "values": [
              "floating",
              "left",
              "right"
            ],
            "defaultValue": "'right'",
            "typeRefs": [
              "ChatPlacement"
            ]
          },
          {
            "name": "followups",
            "type": "string | false | FollowupsSource",
            "required": false,
            "description": "Where follow-up questions come from after an answer commits: a source\nfunction, an endpoint for the built-in fetcher, or `false` for none:\nwith `false` no chips show under an answer at all, not even the written\n`fallbackFollowups`. Defaults to the fetcher against `/api/chat/followups`.",
            "defaultValue": "'/api/chat/followups'",
            "typeRefs": [
              "FollowupsSource"
            ]
          },
          {
            "name": "fallbackFollowups",
            "type": "readonly string[]",
            "required": false,
            "description": "The written questions offered when the source returns none or fails. Unused when `followups` is `false`.",
            "defaultValue": "[\n  'Can you say more about that?',\n  'What should I do next?',\n  'Where can I read more?',\n  'Can you give an example?',\n  'What are the alternatives?',\n]"
          },
          {
            "name": "feedback",
            "type": "string | false | FeedbackSink",
            "required": false,
            "description": "Where a thumbs verdict goes: a sink function, an endpoint for the\nbuilt-in poster, or `false` to hide the thumbs. Defaults to the poster\nagainst `/api/chat/feedback`. Thumbs only ever show on a turn the\nserver logged (one with an exchange id).",
            "defaultValue": "'/api/chat/feedback'",
            "typeRefs": [
              "FeedbackSink"
            ]
          },
          {
            "name": "renderers",
            "type": "ChatCardRenderers",
            "required": false,
            "description": "Draws `card` events by kind.",
            "typeRefs": [
              "ChatCardRenderers"
            ]
          },
          {
            "name": "artifactRenderers",
            "type": "ChatArtifactRenderers",
            "required": false,
            "description": "Draws an artifact's preview by kind, for artifacts that are live React content rather than a document or a URL.",
            "typeRefs": [
              "ChatArtifactRenderers"
            ]
          },
          {
            "name": "renderLink",
            "type": "ChatLinkRenderer",
            "required": false,
            "description": "Renders a same-site link in an answer. The default renders through the\nnearest LinkProvider's link component, else a plain anchor; passing\nthis wins over both.",
            "defaultValue": "(props) => <DefaultChatLink {...props} />",
            "typeRefs": [
              "ChatLinkRenderer"
            ]
          },
          {
            "name": "isInternalHref",
            "type": "((href: string) => boolean)",
            "required": false,
            "description": "Which hrefs in an answer become links. Everything else renders as text.",
            "defaultValue": "(href: string) => INTERNAL_PATH.test(href)"
          },
          {
            "name": "threads",
            "type": "ThreadsOptions",
            "required": false,
            "description": "Seeds the thread lifecycle behind the `threads` and `tabs` slots.",
            "typeRefs": [
              "ThreadsOptions"
            ]
          },
          {
            "name": "placeholders",
            "type": "Partial<ChatPlaceholderCopy>",
            "required": false,
            "description": "Replacement copy for the words the hook writes itself, merged over the English defaults: the status line of a reply that has not started (\"Thinking\") and the placeholder replies for an empty, stopped or failed turn.",
            "typeRefs": [
              "ChatPlaceholderCopy"
            ]
          }
        ]
      },
      {
        "component": "ChatLauncher",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": false,
            "description": "The floating button's text.",
            "defaultValue": "'Ask'"
          },
          {
            "name": "icon",
            "type": "string | ReactNode",
            "required": false,
            "description": "The button's icon: a Material Symbol name, or a custom element (a brand mark) drawn in the icon slot.",
            "defaultValue": "'forum'"
          },
          {
            "name": "summary",
            "type": "(AiButtonSummary & { chips?: { id: string; label: string; prompt: string; }[]; })",
            "required": false,
            "description": "A TLDR panel the button summons on hover: a pre-written summary and\nprompt chips. A tapped chip opens the chat and sends the chip's\n`prompt`. The launcher hands it to the closed button's AiButton, which\nopens the panel on pointer hover; it does no device or hydration gating\nof its own, so a host that wants the panel on hover-capable devices only,\nor kept out of server HTML, passes `summary` only there.",
            "typeRefs": [
              "AiButtonSummary"
            ]
          },
          {
            "name": "hidden",
            "type": "boolean",
            "required": false,
            "description": "Render nothing at all: for routes that carry no chrome.\nNote: not the native `hidden` attribute, which keeps an element mounted and only hides it; the launcher unmounts its button and panel, and spreads no native attributes.",
            "defaultValue": "false"
          },
          {
            "name": "fab",
            "type": "boolean",
            "required": false,
            "description": "Whether the closed launcher shows its floating button. Defaults to true.\n`false` keeps the panel and drops only the button, for a host that opens\nthe chat from a control of its own, such as an AiButton in its top bar:\nthat control calls `setOpen(true)` from `useChatWidget()` and sets\n`returnFocusRef.current` to itself, so closing the panel hands focus back.\nIt also calls `preloadChatWidget` on hover and focus, as the floating\nbutton does.",
            "defaultValue": "true"
          },
          {
            "name": "panelId",
            "type": "string",
            "required": false,
            "description": "The panel's DOM id, for a host control's `aria-controls`.",
            "defaultValue": "'ds-chat-panel'"
          },
          {
            "name": "hostAttribute",
            "type": "string | false",
            "required": false,
            "description": "The attribute the launcher writes on `<html>` to say how the panel sits\n(`docked`, `docked-left`, `takeover`), so the host's stylesheet can pad\nthe page or hide it. `false` writes none.",
            "defaultValue": "'data-chat'"
          },
          {
            "name": "panelLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the panel.",
            "defaultValue": "'Chat'"
          },
          {
            "name": "aiButtonLabels",
            "type": "Pick<AiButtonProps, \"dismissLabel\" | \"summaryRegionLabel\" | \"suggestionsLabel\">",
            "required": false,
            "description": "The words of the floating button's summary panel, over AiButton's English defaults: the panel's name, given the summary's title (\"Summary: <title>\"), its dismiss button (\"Dismiss summary\") and its chips' group (\"Suggested prompts\").",
            "typeRefs": [
              "AiButtonProps"
            ]
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the spinner the panel shows while the chat's code is\nstill arriving: the panel was opened before the preload finished, or the\nvisitor asked to save data and nothing was preloaded.",
            "defaultValue": "'Loading chat'"
          },
          {
            "name": "widget",
            "type": "Omit<ChatWidgetProps, \"compact\" | \"fullscreenEnabled\" | \"placementEnabled\" | \"phone\">",
            "required": false,
            "description": "Everything the widget takes. The launcher sets the responsive ones itself.",
            "typeRefs": [
              "ChatWidgetProps"
            ]
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered inside the panel after the widget: for a host's extra chrome."
          },
          {
            "name": "surface",
            "type": "\"flush\" | \"inset\" | \"raised\"",
            "required": false,
            "description": "How the docked panel sits on the page. `raised` (the default) is a glass\ncard with the floating shadow, inset by `--ds-chat-inset`. `inset` is\nAppLayout's `inset` content surface beside it, solid on the app surface\ncolour with the same raised edge (the hairline and the floating\nshadow), no blur, and the `--ds-shell-inset` gap. The overlay below the dock threshold takes the same\ngap but keeps its shadow, since it still covers the page; the floating\ncard and the takeover keep their own look. `flush` is the flush shell's\ndock: full height and edge to edge on the content's crisp surface, a\nhairline on its inner edge and nothing raised, with the page's room\nthe panel's width alone (no gap); beside AppLayout's flush app bar its\nheader row sits on the bar's line. Only the dock is flush: the overlay,\nthe floating card and the takeover keep the raised card.",
            "values": [
              "flush",
              "inset",
              "raised"
            ],
            "defaultValue": "'raised'"
          }
        ]
      },
      {
        "component": "ChatThreads",
        "props": [
          {
            "name": "overlay",
            "type": "boolean",
            "required": true,
            "description": "Set when a custom `threads` slot seats this rail in the widget's slide-over sheet, where it draws itself expanded; the built-in rail takes its form from the widget."
          },
          {
            "name": "close",
            "type": "() => void",
            "required": true,
            "description": "Closes that sheet; a no-op elsewhere."
          },
          {
            "name": "logo",
            "type": "ReactNode",
            "required": false,
            "description": "The brand row's mark. Defaults to a generated pixel avatar seeded by `logoText`."
          },
          {
            "name": "logoText",
            "type": "string",
            "required": false,
            "description": "The brand row's text, beside the mark while the rail is expanded."
          },
          {
            "name": "profile",
            "type": "ThreadPanelProfile",
            "required": false,
            "description": "The signed-in person, shown at the rail's foot.",
            "typeRefs": [
              "ThreadPanelProfile"
            ]
          },
          {
            "name": "footerSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered in the rail's footer above the profile row: a theme toggle, a link out. Fades out while the rail is collapsed."
          },
          {
            "name": "collapsibleSections",
            "type": "boolean",
            "required": false,
            "description": "Let the reader fold the projects, each labelled history group and the\nhost's `sections` under their headings. Every section starts open.",
            "defaultValue": "false"
          },
          {
            "name": "collapsedSections",
            "type": "string[]",
            "required": false,
            "description": "Controlled list of folded sections: `projects`, then each group or section by `id` (else its heading)."
          },
          {
            "name": "defaultCollapsedSections",
            "type": "string[]",
            "required": false,
            "description": "Sections folded at first (uncontrolled), keyed as `collapsedSections` is."
          },
          {
            "name": "onCollapsedSectionsChange",
            "type": "((collapsedSections: string[]) => void)",
            "required": false,
            "description": "Fires with the new list of folded sections."
          },
          {
            "name": "footerAction",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered below the profile row, such as a full-width Button back to an index. It fades out while the rail is collapsed."
          },
          {
            "name": "collapsedFooterSlot",
            "type": "ReactNode",
            "required": false,
            "description": "Rendered in the rail's footer while it is collapsed, in `footerSlot`'s place: the same controls at their smallest, stacked on the rail's axis, crossfading with the full form."
          },
          {
            "name": "sections",
            "type": "AppSidebarSection[]",
            "required": false,
            "description": "The host's own sections after the history, in AppSidebar's shape: a\nsection of setting rows (Appearance) whose choices open in the side\npanel beside the rail and drill in on the drawer, as the app rail's do.",
            "typeRefs": [
              "AppSidebarSection"
            ]
          },
          {
            "name": "drawerTopEntries",
            "type": "DrillMenuEntry[]",
            "required": false,
            "description": "Rows above the sections in the drawer, in DrillMenu's shape, such as a workspace switcher that drills into its choices.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "drawerBottomEntries",
            "type": "DrillMenuEntry[]",
            "required": false,
            "description": "Rows after the sections in the drawer, in DrillMenu's shape.",
            "typeRefs": [
              "DrillMenuEntry"
            ]
          },
          {
            "name": "collapsible",
            "type": "boolean",
            "required": false,
            "description": "Whether the rail can collapse to its icon strip.",
            "defaultValue": "true"
          },
          {
            "name": "defaultExpanded",
            "type": "boolean",
            "required": false,
            "description": "Whether the rail starts expanded. Defaults to `false`: it starts\ncollapsed to its icon strip. The drawer, and a rail that is not\n`collapsible`, always show expanded.",
            "defaultValue": "false"
          },
          {
            "name": "historyLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the history inside the rail.",
            "defaultValue": "'Chat history'"
          },
          {
            "name": "railLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the rail's navigation landmark.",
            "defaultValue": "'Chats'"
          },
          {
            "name": "threadPanelLabels",
            "type": "Pick<ThreadPanelProps, \"statusLabels\" | \"collapseLabel\" | \"expandLabel\" | \"pinnedLabel\" | \"threadMenuLabel\" | \"renameLabel\" | \"projectsLabel\" | \"newProjectLabel\">",
            "required": false,
            "description": "The words the rail writes, merged over their English defaults: the\nspoken pin and status text (\"Pinned\", \"Working\"…), each row's menu\ntrigger (\"Thread options\"), the rename field (\"Rename thread\"), the\nprojects heading and its add button (\"Projects\", \"New project\"), and the\ncollapse toggle (\"Collapse the panel\", \"Expand the panel\", which reach\nthe rail; `railLabels` wins over them). The history's own name is\n`historyLabel`.",
            "typeRefs": [
              "ThreadPanelProps"
            ]
          },
          {
            "name": "railLabels",
            "type": "Pick<AppSidebarProps, \"collapseLabel\" | \"closeLabel\" | \"expandLabel\" | \"profileMoreLabel\" | \"menuLabel\" | \"drawerBackLabel\" | \"drawerOverviewLabel\">",
            "required": false,
            "description": "The words the rail's shell writes, merged over AppSidebar's English\ndefaults: the collapse toggle, the drawer's close button (\"Close\nnavigation\"), its menu and back rows (\"Menu\", \"Back to …\", \"… overview\")\nand the profile's more button (\"Profile options\").",
            "typeRefs": [
              "AppSidebarProps"
            ]
          },
          {
            "name": "actionLabels",
            "type": "Partial<Record<\"pin\" | \"unpin\" | \"rename\" | \"delete\", string>>",
            "required": false,
            "description": "The rows of each thread's menu, by action; a key left out keeps its English. Defaults to \"Pin\", \"Unpin\", \"Rename\" and \"Delete\"."
          }
        ]
      },
      {
        "component": "ChatTabs",
        "props": [
          {
            "name": "ariaLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name for the tab strip.",
            "defaultValue": "'Open chats'"
          },
          {
            "name": "closeLabel",
            "type": "string | ((title: string) => string)",
            "required": false,
            "description": "Accessible name of each tab's close button. A string is followed by a colon and the tab's title; a function is given the title and returns the whole name. Defaults to \"Close chat\".",
            "defaultValue": "'Close chat'",
            "typeRefs": [
              "ThreadTabsProps"
            ]
          },
          {
            "name": "statusLabels",
            "type": "Partial<Record<ThreadTabStatus, string>>",
            "required": false,
            "description": "Spoken text for each tab's status, merged over ThreadTabs' English defaults (Working, Unread, Needs input, Failed).",
            "typeRefs": [
              "ThreadTabStatus",
              "ThreadTabsProps"
            ]
          }
        ]
      },
      {
        "component": "ChatWelcome",
        "props": [
          {
            "name": "logo",
            "type": "string | ReactNode | null",
            "required": false,
            "description": "A mark over the greeting: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows none.",
            "defaultValue": "null"
          },
          {
            "name": "showGreeting",
            "type": "boolean",
            "required": false,
            "description": "Show the time-of-day greeting over the tagline. On by default.",
            "defaultValue": "true"
          },
          {
            "name": "greetings",
            "type": "Partial<GreetingCopy>",
            "required": false,
            "description": "The greeting for each part of the visitor's day; a key left out keeps its English. Defaults to \"Good morning\", \"Good afternoon\" and \"Good evening\".",
            "typeRefs": [
              "GreetingCopy"
            ]
          },
          {
            "name": "tagline",
            "type": "string | ((greeting: string) => string)",
            "required": false,
            "description": "The large line under the greeting. An empty string leaves the line out. A function is handed the time-of-day greeting and returns the line, so the greeting can be the large line (`(greeting) => greeting`) or part of it; pair it with `showGreeting={false}` so the greeting is not said twice. Defaults to \"How can I help you today?\".",
            "defaultValue": "'How can I help you today?'"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "required": false,
            "description": "A paragraph under the tagline, in the body face: what the assistant can do, in a sentence or two. None by default."
          },
          {
            "name": "align",
            "type": "\"center\" | \"start\"",
            "required": false,
            "description": "How the mark, greeting, tagline and paragraph align: `start` (the default) holds them to the leading edge, `center` centres them.",
            "values": [
              "center",
              "start"
            ],
            "defaultValue": "'start'"
          }
        ]
      },
      {
        "component": "ChatAgentPane",
        "props": [
          {
            "name": "profile",
            "type": "AgentRailProfile",
            "required": true,
            "description": "The agent this pane belongs to: the portrait block at the top.",
            "typeRefs": [
              "AgentRailProfile"
            ]
          },
          {
            "name": "tabs",
            "type": "AgentRailTab[]",
            "required": true,
            "description": "The panes, in display order: activity, approvals, automations, personalisation, or whatever the agent has.",
            "typeRefs": [
              "AgentRailTab"
            ]
          },
          {
            "name": "value",
            "type": "string",
            "required": false,
            "description": "The tab on stage, when the host owns the state; otherwise the pane keeps its own, seeded from `defaultValue`."
          },
          {
            "name": "defaultValue",
            "type": "string",
            "required": false,
            "description": "The tab on stage first when the pane keeps its own state. Defaults to the first tab."
          },
          {
            "name": "onValueChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Fires with the chosen tab's id."
          },
          {
            "name": "activeTab",
            "type": "string",
            "required": false,
            "description": "Legacy name for `value`.",
            "deprecated": "Use `value` instead."
          },
          {
            "name": "onTabChange",
            "type": "((id: string) => void)",
            "required": false,
            "description": "Legacy change callback; fires alongside `onValueChange`.",
            "deprecated": "Use `onValueChange` instead."
          },
          {
            "name": "overlay",
            "type": "boolean",
            "required": true,
            "description": "The widget seated the pane as a bottom sheet, where it fills the width instead of holding its own column."
          },
          {
            "name": "onClose",
            "type": "(() => void)",
            "required": false,
            "description": "Fires from the pane's own close button, a cross in its top trailing corner. Omit for a pane with no close of its own."
          },
          {
            "name": "closeLabel",
            "type": "string",
            "required": false,
            "description": "Accessible name of the pane's own close button. Defaults to \"Close the agent panel\".",
            "defaultValue": "'Close the agent panel'"
          },
          {
            "name": "agentRailLabels",
            "type": "Pick<AgentRailProps, \"tabsLabel\">",
            "required": false,
            "description": "The words the AgentRail writes, merged over its English defaults: the tab strip's name (\"Agent views\").",
            "typeRefs": [
              "AgentRailProps"
            ]
          }
        ]
      },
      {
        "component": "ChatArtifactPane",
        "props": [
          {
            "name": "artifact",
            "type": "ChatArtifact | null",
            "required": true,
            "description": "The artifact on stage, or null for the empty state: the panel opened before the conversation has made anything.",
            "typeRefs": [
              "ChatArtifact"
            ]
          },
          {
            "name": "expanded",
            "type": "boolean",
            "required": false,
            "description": "Whether the widget is showing the pane at its expanded size."
          },
          {
            "name": "onExpandedChange",
            "type": "((expanded: boolean) => void)",
            "required": false,
            "description": "Fires with the next state from the expand toggle; omit where the seat has one size."
          },
          {
            "name": "onClose",
            "type": "(() => void)",
            "required": false,
            "description": "Fires from the pane's close button; omit where another control closes the seat."
          },
          {
            "name": "emptyPanelTitle",
            "type": "string",
            "required": false,
            "description": "The panel's title while nothing is on stage. Defaults to \"Artifacts\".",
            "defaultValue": "'Artifacts'"
          },
          {
            "name": "emptyTitle",
            "type": "string",
            "required": false,
            "description": "The empty state's heading. Defaults to \"Nothing here yet\".",
            "defaultValue": "'Nothing here yet'"
          },
          {
            "name": "emptyDescription",
            "type": "string",
            "required": false,
            "description": "The empty state's description. Defaults to \"What the chat makes for you, like a dashboard or a page, opens in this panel.\"",
            "defaultValue": "'What the chat makes for you, like a dashboard or a page, opens in this panel.'"
          },
          {
            "name": "artifactPanelLabels",
            "type": "Pick<ArtifactPanelProps, \"collapseLabel\" | \"closeLabel\" | \"expandLabel\" | \"previewLabel\" | \"codeLabel\" | \"viewLabel\" | \"codeBlockLabels\">",
            "required": false,
            "description": "The words the ArtifactPanel writes, merged over its English defaults:\nthe view switch's segments and name (\"Preview\", \"Code\", \"Artifact\nview\"), the expand toggle and close button's names (\"Expand the\nartifact\", \"Collapse the artifact\", \"Close the artifact\"), and the code\nview's copy button and region (`codeBlockLabels`).",
            "typeRefs": [
              "ArtifactPanelProps"
            ]
          }
        ]
      },
      {
        "component": "ChatArtifactCard",
        "props": [
          {
            "name": "artifact",
            "type": "ChatArtifact",
            "required": true,
            "description": "The artifact this tile stands for.",
            "typeRefs": [
              "ChatArtifact"
            ]
          }
        ]
      }
    ]
  }
];
