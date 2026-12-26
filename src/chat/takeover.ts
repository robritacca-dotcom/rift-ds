/**
 * The page around the phone takeover. On a phone the open panel is the document:
 * it sits in normal flow (ChatWidget.css), so everything else in the document has
 * to leave the flow while it is open, or the panel lands below the page.
 *
 * `hidePageAround` does that wherever the panel is mounted, beside the pages or
 * deep inside an app shell: the elements that hold the panel give up their own
 * boxes, and what stands beside the panel in them is hidden. Only attributes are
 * written, on elements React goes on owning, and the rules for them are in
 * ChatWidget.css.
 *
 * What floats over a page is not the page: a live region (the notices) and an open
 * dialog stay, and so does anything put into the body after the panel later on,
 * which is where a dialog opened from the chat arrives.
 *
 * A host whose own stylesheet already hides its page from the launcher's attribute
 * is left exactly as it is.
 */

/** On an element that holds the panel. */
const AROUND = 'data-ds-chat-around';
/** On a part of the page in the body beside the panel. */
const BEHIND = 'data-ds-chat-behind';

/** A notice's live region, an open dialog, or the fixed layer around one. A page with a dialog somewhere in it is still a page. */
const floats = (element: Element) =>
  element.matches('[aria-live], [aria-modal="true"]') || (element.querySelector('[aria-modal="true"]') !== null && getComputedStyle(element).position === 'fixed');

/** Whether an element takes up room in the document. What is fixed or absolute does not push the panel down. */
const takesRoom = (element: Element) => element instanceof HTMLElement && element.offsetHeight > 0 && !/fixed|absolute/.test(getComputedStyle(element).position);

/**
 * Whether the panel already has the document to itself, by the host's own rules:
 * it starts at the top and nothing beside it takes up room. Read from layout,
 * never from where the panel is drawn, since it arrives moving.
 */
const hasTheDocument = (panel: HTMLElement) => {
  let top = 0;
  for (let element: Element | null = panel; element instanceof HTMLElement; element = element.offsetParent) top += element.offsetTop;
  if (top > 0) return false;
  for (let element: HTMLElement = panel; element !== document.body && element.parentElement; element = element.parentElement) {
    for (const sibling of element.parentElement.children) if (sibling !== element && takesRoom(sibling)) return false;
  }
  return true;
};

/** Every scroller away from its start. A box that goes loses its place in some browsers. */
const scrolledWithin = (panel: HTMLElement) => {
  const places: { element: Element; top: number; left: number }[] = [];
  for (const element of document.body.querySelectorAll('*')) {
    if ((element.scrollTop || element.scrollLeft) && !panel.contains(element)) places.push({ element, top: element.scrollTop, left: element.scrollLeft });
  }
  return places;
};

/** Hides the page around the panel, and returns what brings it back, each scroller where it was. */
export function hidePageAround(panel: HTMLElement): () => void {
  if (hasTheDocument(panel)) return () => {};
  const { body } = document;
  const places = scrolledWithin(panel);
  const marked: [Element, string][] = [];
  const mark = (element: Element, attribute: string) => {
    element.setAttribute(attribute, '');
    marked.push([element, attribute]);
  };

  for (let element = panel.parentElement; element && element !== body; element = element.parentElement) mark(element, AROUND);
  mark(body, AROUND);
  const hide = (element: Element) => {
    if (!element.contains(panel) && !floats(element)) mark(element, BEHIND);
  };
  for (const child of body.children) hide(child);

  /* A page the reader is taken to from the chat arrives before the panel, and stays hidden too. */
  const arrivals = new MutationObserver((changes) => {
    for (const { addedNodes } of changes) {
      for (const node of addedNodes) {
        if (node instanceof Element && node.parentElement === body && node.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING) hide(node);
      }
    }
  });
  arrivals.observe(body, { childList: true });

  return () => {
    arrivals.disconnect();
    for (const [element, attribute] of marked) element.removeAttribute(attribute);
    for (const { element, top, left } of places) element.scrollTo({ top, left, behavior: 'instant' });
  };
}
