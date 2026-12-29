import { createServerUpdater } from "../../core/queued-update.ts";
import type { ShopRun } from "./purchase.ts";
import type { ShopOffer } from "./read-shop.ts";
import { shopItem } from "./storage.ts";
import type { ShopState } from "./storage.ts";

const updateShop = createServerUpdater(shopItem, "the shop");

const EMPTY_SHOP: ShopState = { items: null, run: null };

/** Keeps what a game server's shop sells. Runs in the background. */
export const saveShopItems = async (
  server: string,
  items: ShopOffer[] | null
): Promise<void> => {
  await updateShop(server, (state = EMPTY_SHOP) => ({ ...state, items }));
};

/** Keeps how far an order is. Runs in the background. */
export const saveShopRun = async (
  server: string,
  run: ShopRun | null
): Promise<void> => {
  await updateShop(server, (state = EMPTY_SHOP) => ({
    ...state,
    run: run === null ? null : { ...run, updatedAt: Date.now() },
  }));
};
