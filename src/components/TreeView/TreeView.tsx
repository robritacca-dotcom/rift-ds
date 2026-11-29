'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import './TreeView.css';
import { Skeleton } from '../Skeleton/Skeleton';
import '../../fonts/material-symbols.css';
import { logicalArrowKey, mirrorClass } from '../../behaviors/direction';
import { useTypeahead } from '../../behaviors/typeahead';

export interface TreeViewNode {
  /** Unique identifier for the node */
  id: string;
  /** Text shown on the row */
  label: string;
  /** Icon on the row — Material Symbol name (string) or custom element (ReactNode); defaults to `folder` for branches and `draft` for leaves */
  icon?: string | React.ReactNode;
  /** Child nodes; a non-empty list makes the node an expandable branch */
  children?: TreeViewNode[];
}

/** Props owned by TreeView itself — everything else falls through to the root <ul>. */
type TreeViewOwnProps = {
  /** Tree data to render */
  nodes: TreeViewNode[];
  /** IDs of initially expanded branches (uncontrolled) */
  defaultExpandedIds?: string[];
  /** Expanded branch IDs (controlled) — pair with `onExpandedChange` */
  expandedIds?: string[];
  /** Called with the full list of expanded branch IDs whenever a branch toggles */
  onExpandedChange?: (ids: string[]) => void;
  /** Selected node ID (controlled) — pair with `onSelect` */
  selectedId?: string;
  /** ID of the initially selected node (uncontrolled) */
  defaultSelectedId?: string;
  /**
   * Called with the node's ID when a row is selected via click, Enter, or
   * Space. Intentionally shadows the native `select` event handler, which
   * has no meaning on a tree widget.
   */
  onSelect?: (id: string) => void;
  /** Holds placeholder rows, indented like a folder and its files, in place of the tree while its nodes are being fetched. */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** Additional CSS classes */
  className?: string;
};

export interface TreeViewProps
  extends TreeViewOwnProps,
    Omit<React.ComponentPropsWithoutRef<'ul'>, keyof TreeViewOwnProps> {}

/** The depth and line width of each row a loading tree holds. */
const LOADING_ROWS: [number, string][] = [
  [0, '40%'],
  [1, '56%'],
  [1, '44%'],
  [0, '36%'],
  [1, '52%'],
];

/** A node counts as a branch only when it actually has children to show. */
const isBranchNode = (node: TreeViewNode): boolean =>
  Array.isArray(node.children) && node.children.length > 0;

/**
 * TreeView renders a collapsible hierarchy — files, folders, and other
 * nested structures — as a WAI-ARIA tree. Branches expand and collapse,
 * one node can be selected, and a roving tabindex gives the whole tree a
 * single tab stop with full arrow-key navigation. Expansion and selection
 * each work controlled or uncontrolled.
 */
export const TreeView = React.forwardRef<HTMLUListElement, TreeViewProps>(
  (
    {
      nodes,
      defaultExpandedIds = [],
      expandedIds,
      onExpandedChange,
      selectedId,
      defaultSelectedId,
      onSelect,
      loading = false,
      loadingLabel = 'Loading',
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-treeview';
    const baseId = React.useId();

    const [internalExpanded, setInternalExpanded] = useState<Set<string>>(
      () => new Set(defaultExpandedIds),
    );
    const [internalSelected, setInternalSelected] = useState<string | undefined>(
      defaultSelectedId,
    );
    const [focusedId, setFocusedId] = useState<string | undefined>(undefined);

    const expandedSet = useMemo(
      () => (expandedIds !== undefined ? new Set(expandedIds) : internalExpanded),
      [expandedIds, internalExpanded],
    );
    const selected = selectedId !== undefined ? selectedId : internalSelected;

    const itemRefs = useRef(new Map<string, HTMLLIElement>());

    // Stable per-node index for generated label ids (node ids are consumer
    // strings and may not be valid inside an id attribute).
    const indexById = useMemo(() => {
      const map = new Map<string, number>();
      let i = 0;
      const walk = (list: TreeViewNode[]) => {
        for (const node of list) {
          map.set(node.id, i);
          i += 1;
          if (node.children) walk(node.children);
        }
      };
      walk(nodes);
      return map;
    }, [nodes]);

    const parentById = useMemo(() => {
      const map = new Map<string, string | undefined>();
      const walk = (list: TreeViewNode[], parent?: string) => {
        for (const node of list) {
          map.set(node.id, parent);
          if (node.children) walk(node.children, node.id);
        }
      };
      walk(nodes);
      return map;
    }, [nodes]);

    // The flattened list of nodes currently visible (collapsed subtrees are
    // not rendered), in document order — the path Arrow keys walk.
    const visibleNodes = useMemo(() => {
      const out: TreeViewNode[] = [];
      const walk = (list: TreeViewNode[]) => {
        for (const node of list) {
          out.push(node);
          if (isBranchNode(node) && expandedSet.has(node.id)) walk(node.children!);
        }
      };
      walk(nodes);
      return out;
    }, [nodes, expandedSet]);

    // Roving tabindex: exactly one visible item is tabbable.
    const visibleIds = useMemo(
      () => new Set(visibleNodes.map((node) => node.id)),
      [visibleNodes],
    );
    const tabbableId =
      focusedId !== undefined && visibleIds.has(focusedId)
        ? focusedId
        : selected !== undefined && visibleIds.has(selected)
          ? selected
          : visibleNodes[0]?.id;

    const commitExpanded = useCallback(
      (next: Set<string>) => {
        if (expandedIds === undefined) setInternalExpanded(next);
        onExpandedChange?.(Array.from(next));
      },
      [expandedIds, onExpandedChange],
    );

    const toggleBranch = useCallback(
      (id: string) => {
        const next = new Set(expandedSet);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        commitExpanded(next);
      },
      [expandedSet, commitExpanded],
    );

    const selectNode = useCallback(
      (id: string) => {
        if (selectedId === undefined) setInternalSelected(id);
        onSelect?.(id);
      },
      [selectedId, onSelect],
    );

    const focusNode = useCallback((id: string | undefined) => {
      if (id === undefined) return;
      setFocusedId(id);
      itemRefs.current.get(id)?.focus();
    }, []);

    const typeahead = useTypeahead();

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLLIElement>,
      node: TreeViewNode,
    ) => {
      const branch = isBranchNode(node);
      const expanded = expandedSet.has(node.id);
      const index = visibleNodes.findIndex((n) => n.id === node.id);
      // Type-to-find: a letter moves to the next visible row named with it.
      // Only for the row the key was pressed on: the event also bubbles
      // through every ancestor row's handler.
      const own = (event.target as Element).closest('[role="treeitem"]') === event.currentTarget;
      const hit = own ? typeahead(event, visibleNodes.map((n) => n.label), index) : null;
      if (hit !== null) {
        event.preventDefault();
        event.stopPropagation();
        focusNode(visibleNodes[hit].id);
        return;
      }
      let handled = true;

      switch (logicalArrowKey(event.key, event.currentTarget)) {
        case 'ArrowDown':
          focusNode(visibleNodes[index + 1]?.id);
          break;
        case 'ArrowUp':
          focusNode(visibleNodes[index - 1]?.id);
          break;
        case 'ArrowRight':
          if (branch && !expanded) {
            toggleBranch(node.id);
          } else if (branch && expanded) {
            focusNode(node.children![0]?.id);
          }
          break;
        case 'ArrowLeft':
          if (branch && expanded) {
            toggleBranch(node.id);
          } else {
            focusNode(parentById.get(node.id));
          }
          break;
        case 'Home':
          focusNode(visibleNodes[0]?.id);
          break;
        case 'End':
          focusNode(visibleNodes[visibleNodes.length - 1]?.id);
          break;
        case 'Enter':
        case ' ':
          selectNode(node.id);
          break;
        default:
          handled = false;
      }

      if (handled) {
        // Stop here so ancestor tree items never re-process the same key.
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const renderNode = (node: TreeViewNode, depth: number): React.ReactNode => {
      const branch = isBranchNode(node);
      const expanded = branch && expandedSet.has(node.id);
      const isSelected = selected === node.id;
      const labelId = `${baseId}-label-${indexById.get(node.id)}`;
      const icon = node.icon ?? (branch ? 'folder' : 'draft');

      const rowClasses = [
        `${baseClass}__row`,
        isSelected && `${baseClass}__row--selected`,
      ]
        .filter(Boolean)
        .join(' ');

      return (
        <li
          key={node.id}
          role="treeitem"
          aria-expanded={branch ? expanded : undefined}
          aria-selected={isSelected}
          aria-labelledby={labelId}
          tabIndex={node.id === tabbableId ? 0 : -1}
          className={`${baseClass}__item`}
          ref={(el) => {
            if (el) {
              itemRefs.current.set(node.id, el);
            } else {
              itemRefs.current.delete(node.id);
            }
          }}
          onKeyDown={(event) => handleKeyDown(event, node)}
          onFocus={(event) => {
            event.stopPropagation();
            setFocusedId(node.id);
          }}
          onClick={(event) => {
            event.stopPropagation();
            if (branch) toggleBranch(node.id);
            selectNode(node.id);
            focusNode(node.id);
          }}
        >
          <div
            className={rowClasses}
            style={{ '--ds-treeview-depth': depth } as React.CSSProperties}
          >
            {branch ? (
              <span
                className={`${baseClass}__chevron material-symbols-rounded ds-mirror-rtl`}
                aria-hidden="true"
              >
                chevron_right
              </span>
            ) : (
              <span
                className={`${baseClass}__chevron ${baseClass}__chevron--spacer`}
                aria-hidden="true"
              />
            )}
            <span
              className={`${baseClass}__icon${typeof icon === 'string' ? ` material-symbols-rounded ${mirrorClass(icon)}` : ''}`}
              aria-hidden="true"
            >
              {icon}
            </span>
            <span id={labelId} className={`${baseClass}__label`}>
              {node.label}
            </span>
          </div>
          {expanded && (
            <ul role="group" className={`${baseClass}__group`}>
              {node.children!.map((child) => renderNode(child, depth + 1))}
            </ul>
          )}
        </li>
      );
    };

    const classes = [baseClass, className].filter(Boolean).join(' ');

    // While loading there are no nodes to move between, so the list drops the
    // tree role and its rows are plain placeholders.
    if (loading) {
      return (
        <ul {...rest} ref={ref} className={classes} aria-busy="true">
          {LOADING_ROWS.map(([depth, width], index) => (
            <li key={index} className={`${baseClass}__item`}>
              <div
                className={`${baseClass}__row ${baseClass}__row--loading`}
                style={{ '--ds-treeview-depth': depth } as React.CSSProperties}
              >
                {/* One placeholder carries the name; the rest are decoration. */}
                <Skeleton variant="text" width={width} {...(index === 0 ? { loadingLabel } : { 'aria-hidden': true })} />
              </div>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <ul {...rest} ref={ref} role="tree" className={classes}>
        {nodes.map((node) => renderNode(node, 0))}
      </ul>
    );
  },
);

TreeView.displayName = 'TreeView';
