/**
 * The Shop's server half on the framework: the one path a change takes,
 * whoever asks. Its records are the Shop's seed with what one visitor has
 * changed laid over it as a patch (createOverlayData), kept for a day after
 * their last change and apart from every other visitor's and every other
 * demo's.
 *
 * It is served at /api/demos/shop/app (`shopServer`), where each visitor is
 * named by a cookie (visitor.ts). The page and the chat still run the Shop's
 * own engine and move onto it in the order plans/master-plan.md gives: the
 * page's records first, then the chat. It is built and tested first, so that
 * move is a change of who is asked and not of what is true.
 */

import { createAppServer, createMemoryStore, createOverlayData, type AppPerson, type AppServer, type AppStore } from "rift-ds/app/server";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { demoAppStore } from "@/lib/demos/app-store";
import { shopApp, shopSeed } from "./features";
import { visitorOf } from "./visitor";

const DAY = 60 * 60 * 24;

export interface ShopServerOptions {
  /** Where a visitor's changes, permissions and log are kept. Memory when left out, for a test. */
  store?: AppStore;
  /** Who a request with no person named is for. Nobody when left out: every caller that acts for a visitor names them (`shopPerson`). */
  person?: AppPerson;
  /** Who a request is for, read from the request itself: the served Shop's reads its visitor's cookie. */
  whoIs?: (request: Request) => AppPerson | null;
}

/** The person a visitor is to the Shop: its owner, with records of their own. */
export const shopPerson = (visitor: string): AppPerson => ({ id: `owner~${visitor}`, name: "the owner" });

/** The Shop's server. One serves every visitor: each call names the person it is for, and their records are theirs alone. */
export function createShopServer({ store = createMemoryStore(), person, whoIs }: ShopServerOptions = {}): AppServer {
  return createAppServer({
    app: shopApp,
    data: createOverlayData(shopApp, store, { seed: shopSeed, name: "shop", ttlSeconds: DAY }),
    store,
    person: (request: Request) => whoIs?.(request) ?? person ?? null,
    /* The Shop's records keep a today of their own, the ledger's, so nobody's zone is read or kept. */
    timeZone: "UTC",
    now: () => Date.parse(`${LEDGER_TODAY}T12:00:00Z`),
  });
}

/** The Shop every visitor of the site shares: Redis on the live site, each visitor's records under their own keys, for a day after their last change. */
export const shopServer = createShopServer({
  store: demoAppStore("shop", "shop-demo"),
  whoIs: (request) => {
    const visitor = visitorOf(request);
    return visitor ? shopPerson(visitor) : null;
  },
});
