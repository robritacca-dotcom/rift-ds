import { useCallback, useState } from 'react';

/**
 * A node held in state from a callback ref, for a component that has to
 * render again once the node is there (a portal's target, a table to measure).
 *
 * It keeps the node when React hands the ref `null`. React detaches every ref
 * under a Suspense boundary when the boundary hides what it holds, and attaches
 * them again when it shows it: a bare state setter as the ref turns each of
 * those into a state update inside the hidden tree. Under a boundary that
 * suspends again before the update settles (a page segment that streams in
 * late, with Next's cacheComponents) that is a round trip per attempt, and
 * React stops the page at its nested-update limit. The node is the same one
 * when the tree is shown again, so there is nothing to forget; a new node
 * replaces it when one is attached.
 *
 * Use it wherever a ref would be a `useState` setter. Not a published subpath.
 */
export function useKeptNode<T extends Element>(): [T | null, (node: T | null) => void] {
  const [node, setNode] = useState<T | null>(null);
  const keep = useCallback((next: T | null) => {
    if (next) setNode(next);
  }, []);
  return [node, keep];
}
