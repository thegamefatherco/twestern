import { isGameCallUrl } from "@western/proxy/game-call";
import { onCapture } from "@western/proxy/proxy";
import type { Shop } from "@western/types/parent/window.d";

import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import { htmlToText } from "../../core/html-text.ts";
import { onPanelCommand } from "../../core/panel-command.ts";
import type { PageCollector, PostPageMessage } from "../types.ts";
import { readShopCommand } from "./command.ts";
import type { ShopOrder } from "./order.ts";
import type { Pacing } from "./pacing.ts";
import { endRun, readAnswer, runOrder, startRun } from "./purchase.ts";
import type { PurchaseAnswer, ShopRun } from "./purchase.ts";
import { currencyIdOf, isForSale, priceOf, readShop } from "./read-shop.ts";

const SHOP_WINDOW = "shop_trader";
/** The game reads the shop's items just after the answer that has them. */
const ITEMS_DELAY_MS = 100;
const ANSWER_TIMEOUT_MS = 30_000;

/** Resolves after a while, or as soon as the signal is aborted. */
const wait = async (delayMs: number, signal: AbortSignal): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- There is no other way to wait.
  await new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const end = (): void => {
      clearTimeout(timer);
      signal.removeEventListener("abort", end);
      resolve();
    };
    const timer = setTimeout(end, delayMs);
    signal.addEventListener("abort", end);
  });
};

const isAnswerFor = (
  url: URL,
  request: string | undefined,
  itemId: string
): boolean =>
  isGameCallUrl(url) &&
  url.searchParams.get("window") === SHOP_WINDOW &&
  url.searchParams.get("action") === "buy" &&
  new URLSearchParams(request).get("item_id") === itemId;

/**
 * Buys one item the way the shop's own dialog does. The game only shows the player how that went,
 * so the answer is read from its request.
 */
const buyOne = async (
  shop: Shop,
  currencyId: number,
  itemId: string
): Promise<PurchaseAnswer> =>
  // oxlint-disable-next-line promise/avoid-new -- Waits for a callback.
  await new Promise((resolve) => {
    const end = (answer: PurchaseAnswer): void => {
      clearTimeout(timer);
      unsubscribe();
      resolve(answer);
    };
    const timer = setTimeout(() => {
      end({ type: "no-answer" });
    }, ANSWER_TIMEOUT_MS);
    const unsubscribe = onCapture(({ request, response, status, url }) => {
      if (isAnswerFor(url, request, itemId)) {
        end(readAnswer({ response, status }, htmlToText));
      }
    });
    try {
      shop.requestBuy(currencyId, itemId);
    } catch (error) {
      console.error("[western] Could not buy an item", error);
      end({ type: "failed" });
    }
  });

/** How to buy one item of an order, or null when the shop doesn't sell it that way. */
const buyerOf = (
  shop: Shop | undefined,
  { currency, itemId }: ShopOrder
): (() => Promise<PurchaseAnswer>) | null => {
  const model = shop?.getModel();
  const item = model?.getItem(itemId);
  if (shop === undefined || model === undefined || item === undefined) {
    return null;
  }
  const currencyId = currencyIdOf(model, currency);
  if (
    currencyId === null ||
    !isForSale(item) ||
    priceOf(model, item, currency) === null
  ) {
    return null;
  }
  return async () => await buyOne(shop, currencyId, String(itemId));
};

/** Does the panel's orders, one at a time. */
const watchOrders = (
  getShop: () => Shop | undefined,
  post: PostPageMessage
): void => {
  let current: AbortController | null = null;
  const report = (run: ShopRun): void => {
    post({ run, type: "shop-run" });
  };
  const start = async (order: ShopOrder, pacing: Pacing): Promise<void> => {
    const buy = buyerOf(getShop(), order);
    if (buy === null) {
      report(endRun(startRun(order, pacing), "unavailable"));
      return;
    }
    const controller = new AbortController();
    current = controller;
    try {
      await runOrder(order, pacing, {
        buy,
        now: Date.now,
        random: Math.random,
        report,
        signal: controller.signal,
        wait,
      });
    } catch (error) {
      console.error("[western] Could not finish an order", error);
    } finally {
      current = null;
    }
  };
  onPanelCommand((data) => {
    const command = readShopCommand(data);
    if (command === null) {
      return;
    }
    if (command.type === "shop-stop") {
      current?.abort();
      return;
    }
    // Two at once would halve the time between the requests.
    if (current === null) {
      const { amount, currency, itemId, pacing } = command;
      void start({ amount, currency, itemId }, pacing);
    }
  });
};

/** Sends the shop's items once it is opened, and buys what the panel asks for. */
export const collectShop: PageCollector = (post) => {
  onGameLoaded((game) => {
    if (game.west === undefined) {
      return;
    }
    const getShop = (): Shop | undefined => game.west?.window?.shop;
    const sendItems = createDelayedSend(() => {
      const model = getShop()?.getModel();
      if (model !== undefined) {
        post({ items: readShop(model), type: "shop-items" });
      }
    }, ITEMS_DELAY_MS);
    onCapture(({ url }) => {
      if (
        isGameCallUrl(url) &&
        url.searchParams.get("window") === SHOP_WINDOW &&
        url.searchParams.get("mode") === "index"
      ) {
        sendItems();
      }
    });
    watchOrders(getShop, post);
    // A page that was just loaded has forgotten the shop's items, and any order.
    post({ items: null, type: "shop-items" });
    post({ run: null, type: "shop-run" });
  });
};
