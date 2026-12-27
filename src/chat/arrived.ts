/* Long enough for a page already fetched; past it the message goes anyway, and says where they were taken. */
const ARRIVES_WITHIN_MS = 1500;
const LOOK_AGAIN_MS = 40;

/** Waits for the page at this path to be the one in front, so a message sent after a card's press took the person there is sent from that page. */
export async function arrivedAt(path: string) {
  const to = path.split(/[?#]/)[0];
  const wait = () => new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS));
  for (let waited = 0; window.location.pathname !== to && waited < ARRIVES_WITHIN_MS; waited += LOOK_AGAIN_MS) await wait();
  /* Its parts report themselves as they mount. */
  await wait();
}
