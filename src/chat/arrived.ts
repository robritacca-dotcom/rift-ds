import { MOTION_PAGE_ARRIVAL_POLL_MS, MOTION_PAGE_ARRIVAL_WAIT_MS } from '../tokens/motion';

/** Waits for the page at this path to be the one in front, so a message sent after a card's press took the person there is sent from that page. */
export async function arrivedAt(path: string) {
  const to = path.split(/[?#]/)[0];
  const wait = () => new Promise((resolve) => setTimeout(resolve, MOTION_PAGE_ARRIVAL_POLL_MS));
  for (let waited = 0; window.location.pathname !== to && waited < MOTION_PAGE_ARRIVAL_WAIT_MS; waited += MOTION_PAGE_ARRIVAL_POLL_MS) await wait();
  /* Its parts report themselves as they mount. */
  await wait();
}
