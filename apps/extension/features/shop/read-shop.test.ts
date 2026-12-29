import { expect, test } from "bun:test";

import type { ShopItem } from "@western/types/parent/window.d";

import { readShop } from "./read-shop.ts";

const DOLLAR = 1;
const NUGGETS = 2;
const BONDS = 4;
const VETERAN = 8;

const item = (change: Partial<ShopItem> = {}): ShopItem => ({
  getCountLimit: () => null,
  getCurrency: () => BONDS,
  getId: () => "7",
  getItemData: () => ({ image: "https://example.com/a.png", name: "Tonic" }),
  getPriceForCurrency: (id) => id * 10,
  getType: () => "item",
  isOneTimer: () => false,
  isSoldOut: () => false,
  ...change,
});

const read = (...items: ShopItem[]) =>
  readShop({
    getCurrenciesByName: () => ({
      bonds: String(BONDS),
      dollar: String(DOLLAR),
      nuggets: String(NUGGETS),
      veteran: String(VETERAN),
    }),
    getItem: () => {},
    getItems: () => Object.fromEntries(items.entries()),
  });

test("reads an item with a price for each currency, but never nuggets", () => {
  const [offer] = read(
    item({
      getCountLimit: () => 3,
      getCurrency: () => DOLLAR + NUGGETS + BONDS + VETERAN,
    })
  );
  expect(offer).toEqual({
    iconUrl: "https://example.com/a.png",
    id: 7,
    left: 3,
    name: "Tonic",
    prices: { bonds: 40, dollar: 10, veteran: 80 },
  });
});

test("leaves out what can't be bought in number or without nuggets", () => {
  expect(
    read(
      item({ getCurrency: () => NUGGETS }),
      item({ getType: () => "longtimer" }),
      item({ isOneTimer: () => true }),
      item({ isSoldOut: () => true }),
      item({ getItemData: () => {} }),
      item({ getPriceForCurrency: () => {} })
    )
  ).toEqual([]);
});
