/**
 * What the panel, the background and the game's page all know about buying. No zod here: the
 * game's page loads it.
 */

/** The game's names. Nuggets are left out on purpose: they cost real money. */
export const SHOP_CURRENCIES = ["bonds", "dollar", "veteran"] as const;

export type ShopCurrency = (typeof SHOP_CURRENCIES)[number];

export const MAX_AMOUNT = 500;

export interface ShopOrder {
  amount: number;
  currency: ShopCurrency;
  itemId: number;
}

export const isAmount = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_AMOUNT;

export const isShopCurrency = (value: unknown): value is ShopCurrency =>
  (SHOP_CURRENCIES as readonly unknown[]).includes(value);
