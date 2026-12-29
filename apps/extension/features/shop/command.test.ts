import { expect, test } from "bun:test";

import { readShopCommand } from "./command.ts";
import { DEFAULT_PACING } from "./pacing.ts";

const BUY = {
  amount: 40,
  currency: "bonds",
  itemId: 7,
  pacing: DEFAULT_PACING,
  type: "shop-buy",
};

test("reads the panel's commands, without anything else in them", () => {
  expect(readShopCommand({ ...BUY, source: "western-panel" })).toEqual({
    ...BUY,
    currency: "bonds",
    type: "shop-buy",
  });
  expect(readShopCommand({ itemId: 7, type: "shop-stop" })).toEqual({
    type: "shop-stop",
  });
});

test("never buys with nuggets", () => {
  for (const currency of ["nuggets", 2, "2", undefined]) {
    expect(readShopCommand({ ...BUY, currency })).toBeNull();
  }
});

test("rejects amounts and items that aren't whole numbers in range", () => {
  for (const amount of [0, -1, 1.5, 501, "40", Number.NaN, undefined]) {
    expect(readShopCommand({ ...BUY, amount })).toBeNull();
  }
  for (const itemId of [0, 1.5, "7", undefined]) {
    expect(readShopCommand({ ...BUY, itemId })).toBeNull();
  }
  expect(readShopCommand({ ...BUY, type: "shop-sell" })).toBeNull();
});

test("rejects an order without pauses, or with some that aren't allowed", () => {
  const { itemPause } = DEFAULT_PACING;
  for (const pacing of [
    undefined,
    null,
    {},
    { ...DEFAULT_PACING, batchSize: 0 },
    { ...DEFAULT_PACING, itemPause: { ...itemPause, min: 0 } },
    { ...DEFAULT_PACING, itemPause: { ...itemPause, min: "1200" } },
    { ...DEFAULT_PACING, batchPause: itemPause },
  ]) {
    expect(readShopCommand({ ...BUY, pacing })).toBeNull();
  }
});

test("rejects an order that would go on for hours", () => {
  const batchPause = { max: 600_000, min: 600_000 };
  const pacing = { ...DEFAULT_PACING, batchPause, batchSize: 1 };
  expect(readShopCommand({ ...BUY, amount: 7, pacing })).not.toBeNull();
  expect(readShopCommand({ ...BUY, amount: 8, pacing })).toBeNull();
});
