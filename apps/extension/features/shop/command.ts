import { isAmount, isShopCurrency } from "./order.ts";
import type { ShopOrder } from "./order.ts";
import { isPacing, isTooLong } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";

/** What the panel can ask the game's page for. */
export type ShopCommand =
  | ({ pacing: Pacing; type: "shop-buy" } & ShopOrder)
  | { type: "shop-stop" };

/** Checks a command in the game's page, or gives null for any other. */
export const readShopCommand = (command: object): ShopCommand | null => {
  const { amount, currency, itemId, pacing, type } = command as Record<
    string,
    unknown
  >;
  if (type === "shop-stop") {
    return { type };
  }
  return type === "shop-buy" &&
    isAmount(amount) &&
    isShopCurrency(currency) &&
    typeof itemId === "number" &&
    Number.isInteger(itemId) &&
    itemId > 0 &&
    isPacing(pacing) &&
    !isTooLong(amount, pacing)
    ? { amount, currency, itemId, pacing, type }
    : null;
};
