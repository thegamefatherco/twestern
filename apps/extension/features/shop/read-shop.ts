import type { Shop, ShopItem } from "@western/types/parent/window.d";

import { SHOP_CURRENCIES } from "./order.ts";
import type { ShopCurrency } from "./order.ts";

/** An item the shop sells. */
export interface ShopOffer {
  iconUrl: string | null;
  id: number;
  /** How many the shop has left; `null` without a limit. */
  left: number | null;
  name: string;
  /** The price of one, in each currency it can be paid with. */
  prices: Partial<Record<ShopCurrency, number>>;
}

type ShopModel = ReturnType<Shop["getModel"]>;

/** The game's id of a currency, or null when the shop doesn't take it. */
export const currencyIdOf = (
  model: ShopModel,
  currency: ShopCurrency
): number | null => {
  const id = Number(model.getCurrenciesByName()?.[currency]);
  return Number.isInteger(id) && id > 0 ? id : null;
};

/** The price of one, or null when the item can't be paid that way. */
export const priceOf = (
  model: ShopModel,
  item: ShopItem,
  currency: ShopCurrency
): number | null => {
  const id = currencyIdOf(model, currency);
  // Currency ids are powers of two; an item has the sum of those it takes.
  // oxlint-disable-next-line no-bitwise
  if (id === null || (item.getCurrency() & id) === 0) {
    return null;
  }
  const price = Number(item.getPriceForCurrency(id));
  return Number.isFinite(price) && price > 0 ? price : null;
};

/** Whether more than one can be bought. Premium features and the trader's offers can't. */
export const isForSale = (item: ShopItem): boolean =>
  item.getType() === "item" && !item.isOneTimer() && !item.isSoldOut();

const readOffer = (model: ShopModel, item: ShopItem): ShopOffer[] => {
  const data = item.getItemData();
  if (!isForSale(item) || data?.name === undefined) {
    return [];
  }
  const prices: ShopOffer["prices"] = {};
  for (const currency of SHOP_CURRENCIES) {
    const price = priceOf(model, item, currency);
    if (price !== null) {
      prices[currency] = price;
    }
  }
  return Object.keys(prices).length === 0
    ? []
    : [
        {
          iconUrl: data.image ?? null,
          id: Number(item.getId()),
          left: Number(item.getCountLimit()) || null,
          name: data.name,
          prices,
        },
      ];
};

/** The items of the shop that can be bought without nuggets. */
export const readShop = (model: ShopModel): ShopOffer[] =>
  Object.values(model.getItems()).flatMap((item) => readOffer(model, item));
