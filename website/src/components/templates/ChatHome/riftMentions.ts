import type { MentionSource } from "rift-ds/components/Mention/Mention";
import { componentMetadata } from "rift-ds/components/registry";
import { templatesSidebarLinks } from "@/config/navigation";
import { blocks } from "@/data/blocks";

/**
 * What the live chat home's composer offers after `@`: every component,
 * template and block, from their registries. A mention is text, "@Data
 * table" in the message, so the chat stays text-only and the model reads
 * the name as it would a typed one; the docked site chat offers none.
 */
export const RIFT_MENTIONS: MentionSource[] = [
  {
    trigger: "@",
    label: "Components, templates and blocks",
    items: [
      ...componentMetadata.map((component) => ({
        id: `component-${component.slug}`,
        label: component.label,
        description: "Component",
        icon: "widgets",
        keywords: [component.name],
      })),
      ...templatesSidebarLinks
        .filter((link) => link.href !== "/templates")
        .map((link) => ({
          id: `template-${link.href}`,
          label: link.label,
          description: "Template",
          icon: "dashboard",
        })),
      ...blocks.map((block) => ({
        id: `block-${block.name}`,
        label: block.label,
        description: "Block",
        icon: "view_quilt",
        keywords: [block.name],
      })),
    ],
  },
];
