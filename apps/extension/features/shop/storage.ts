import type { ShopCurrency } from "./order.ts";
import { DEFAULT_PACING } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";
import type { ShopRun } from "./purchase.ts";
import type { ShopOffer } from "./read-shop.ts";

export interface StoredRun extends ShopRun {
  /** When the game's page last sent it. */
  updatedAt: number;
}

export interface ShopState {
  /** `null` until the shop is opened in the game. */
  items: ShopOffer[] | null;
  run: StoredRun | null;
}

/**
 * The Union Pacific shop of each game server, by host, and the last order there. In memory only:
 * the game's page forgets both, too. Only the background writes it.
 */
export const shopItem = storage.defineItem<Record<string, ShopState>>(
  "session:shop",
  { fallback: {} }
);

/** How long orders wait between items and batches. The same for all worlds. Only the panel writes it. */
export const shopPacingItem = storage.defineItem<Pacing>("local:shop-pacing", {
  fallback: DEFAULT_PACING,
});

/** What the user has set up to buy. */
export interface ShopChoice {
  amount: number;
  /** `null` until the user picks one: the first the item can be paid with is used. */
  currency: ShopCurrency | null;
  itemId: number;
}

/** The last choice on each game server, by host. Only the panel writes it. */
export const shopChoiceItem = storage.defineItem<Record<string, ShopChoice>>(
  "local:shop-choice",
  { fallback: {} }
);
