/**
 * The Shop's server half on the framework: the one path a change takes,
 * whoever asks. Its records are the Shop's seed with what one visitor has
 * changed laid over it as a patch (createOverlayData), kept for a day after
 * their last change and apart from every other visitor's and every other
 * demo's.
 *
 * It is served at /api/demos/shop/app (`shopServer`), where each visitor is
 * named by a cookie (visitor.ts), and it is the server Rift AI's chat is
 * given (app/api/merchant-chat), so the page, the chat and a connected agent
 * read and change the same records.
 */

import { createAppServer, createMemoryStore, createOverlayData, type AppData, type AppPerson, type AppServer, type AppStore } from "rift-ds/app/server";
import { demoAppStore } from "@/lib/demos/app-store";
import { shopApp, shopSeed } from "./features";
import { shopNow } from "./clock";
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

/** The Shop's server with the records behind it. The records are handed out for the one caller that writes with no action: a visitor's page-held changes, taken up when the server first meets them (./adopt.ts). */
export function createShop({ store = createMemoryStore(), person, whoIs }: ShopServerOptions = {}): { server: AppServer; data: AppData } {
  const data = createOverlayData(shopApp, store, { seed: shopSeed, name: "shop", ttlSeconds: DAY });
  const server = createAppServer({
    app: shopApp,
    data,
    store,
    person: (request: Request) => whoIs?.(request) ?? person ?? null,
    /* The Shop's records keep a today of their own, the ledger's, so nobody's zone is read or kept. */
    timeZone: "UTC",
    now: shopNow,
  });
  return { server, data };
}

/** The Shop's server. One serves every visitor: each call names the person it is for, and their records are theirs alone. */
export const createShopServer = (options: ShopServerOptions = {}): AppServer => createShop(options).server;

/** The Shop every visitor of the site shares: Redis on the live site, each visitor's records under their own keys, for a day after their last change. */
export const shopKept = demoAppStore("shop", "shop-demo");
const shop = createShop({
  store: shopKept,
  whoIs: (request) => {
    const visitor = visitorOf(request);
    return visitor ? shopPerson(visitor) : null;
  },
});
export const shopServer = shop.server;
/** The records behind `shopServer`, for ./adopt.ts alone. */
export const shopData = shop.data;
