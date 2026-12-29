import { expect, test } from "bun:test";

import { SAMPLE_PLAYER } from "@western/player/sample";

import { DEFAULT_PACING } from "./pacing.ts";
import { startRun } from "./purchase.ts";
import {
  balanceOf,
  durationText,
  findOffers,
  formatPrice,
  isRunning,
  parseAmount,
} from "./shop-text.ts";

test("writes prices in their currency", () => {
  expect(formatPrice("dollar", 1200)).toBe("$1,200");
  expect(formatPrice("bonds", 1200)).toBe("1,200 bonds");
  expect(formatPrice("veteran", 5)).toBe("5 veteran points");
});

test("cash in the bank counts", () => {
  const player = { ...SAMPLE_PLAYER, cash: 5, deposit: 10 };
  expect(balanceOf(player, "dollar")).toBe(15);
});

test("reads amounts from 1 to 500", () => {
  expect(parseAmount("500")).toBe(500);
  for (const text of ["", " ", "0", "501", "1.5", "abc"]) {
    expect(parseAmount(text)).toBeNull();
  }
});

test("says about how long an order takes", () => {
  expect(durationText(5, DEFAULT_PACING)).toBe("less than a minute");
  expect(durationText(40, DEFAULT_PACING)).toBe("about 2 min");
  const slow = {
    ...DEFAULT_PACING,
    batchPause: { max: 600_000, min: 600_000 },
    batchSize: 1,
  };
  expect(durationText(7, slow)).toBe("about 1 h");
  expect(durationText(14, slow)).toBe("about 2 h 10 min");
});

test("finds items by a part of their name, in any case", () => {
  const offers = ["Strong Tonic", "Rope"].map((name, id) => ({
    iconUrl: null,
    id,
    left: null,
    name,
    prices: {},
  }));
  expect(findOffers(offers, " tonic ")).toHaveLength(1);
  expect(findOffers(offers, "")).toHaveLength(2);
});

test("an order without news for two minutes isn't running", () => {
  const order = { amount: 2, currency: "bonds", itemId: 7 } as const;
  const run = { ...startRun(order, DEFAULT_PACING), updatedAt: 0 };
  expect(isRunning(run, 119_999)).toBe(true);
  expect(isRunning(run, 120_000)).toBe(false);
  expect(isRunning({ ...run, outcome: "done" }, 0)).toBe(false);
  expect(isRunning(null, 0)).toBe(false);
  // Nothing comes in during a pause, however long it is.
  const paused = { ...run, nextAt: 600_000 };
  expect(isRunning(paused, 719_999)).toBe(true);
  expect(isRunning(paused, 720_000)).toBe(false);
});
