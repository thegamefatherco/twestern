import { expect, test } from "bun:test";

import type { ShopOrder } from "./order.ts";
import { DEFAULT_PACING } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";
import { readAnswer, runOrder } from "./purchase.ts";
import type { PurchaseAnswer, ShopRun } from "./purchase.ts";

const ORDER: ShopOrder = { amount: 12, currency: "bonds", itemId: 7 };
const BOUGHT: PurchaseAnswer = { message: "Bought!", type: "bought" };

/** Runs an order without waiting, and keeps what happened. */
const play = async (
  answers: (count: number, stop: () => void) => PurchaseAnswer,
  {
    onWait,
    order = ORDER,
    pacing = DEFAULT_PACING,
  }: {
    onWait?: (stop: () => void) => void;
    order?: ShopOrder;
    pacing?: Pacing;
  } = {}
) => {
  const controller = new AbortController();
  const stop = (): void => {
    controller.abort();
  };
  const delays: number[] = [];
  const reports: ShopRun[] = [];
  let requests = 0;
  const run = await runOrder(order, pacing, {
    buy: async () => {
      requests++;
      return answers(requests, stop);
    },
    now: () => 0,
    random: () => 0,
    report: (report) => {
      reports.push(report);
    },
    signal: controller.signal,
    wait: async (delay) => {
      delays.push(delay);
      onWait?.(stop);
    },
  });
  return { delays, reports, requests, run };
};

test("buys the exact amount, with a longer pause after each ten", async () => {
  const { delays, reports, requests, run } = await play(() => BOUGHT);
  expect(requests).toBe(12);
  expect(run).toMatchObject({ bought: 12, nextAt: null, outcome: "done" });
  expect(delays).toEqual([
    ...Array.from({ length: 9 }, () => 1200),
    15_000,
    1200,
  ]);
  expect(reports.at(0)).toMatchObject({ bought: 0, outcome: null });
  expect(reports.at(-1)).toEqual(run);
});

test("buys one without any pause", async () => {
  const order = { ...ORDER, amount: 1 };
  const { delays, run } = await play(() => BOUGHT, { order });
  expect(delays).toEqual([]);
  expect(run.outcome).toBe("done");
});

test("stops at the first answer that isn't a purchase, and never tries again", async () => {
  const cases: [PurchaseAnswer, Partial<ShopRun>][] = [
    [
      { message: "Not enough bonds", type: "refused" },
      { message: "Not enough bonds", outcome: "refused" },
    ],
    [{ type: "failed" }, { message: null, outcome: "failed" }],
    [{ type: "no-answer" }, { message: null, outcome: "no-answer" }],
  ];
  for (const [answer, end] of cases) {
    const { requests, run } = await play((count) =>
      count === 3 ? answer : BOUGHT
    );
    expect(requests).toBe(3);
    expect(run).toMatchObject({ ...end, bought: 2 });
  }
});

test("Stop between two items ends the order at once", async () => {
  const { requests, run } = await play(() => BOUGHT, {
    onWait: (stop) => {
      stop();
    },
  });
  expect(requests).toBe(1);
  expect(run).toMatchObject({ bought: 1, nextAt: null, outcome: "stopped" });
});

test("Stop during a request still counts the item that was bought", async () => {
  const { delays, requests, run } = await play((_count, stop) => {
    stop();
    return BOUGHT;
  });
  expect(requests).toBe(1);
  expect(delays).toEqual([]);
  expect(run).toMatchObject({ bought: 1, outcome: "stopped" });
});

test("uses the pauses and the batches of the order", async () => {
  const pacing: Pacing = {
    batchPause: { max: 9000, min: 8000 },
    batchSize: 2,
    itemPause: { max: 700, min: 600 },
  };
  const order = { ...ORDER, amount: 5 };
  const { delays } = await play(() => BOUGHT, { order, pacing });
  expect(delays).toEqual([600, 8000, 600, 8000]);
});

const read = (answer: unknown, status = 200): PurchaseAnswer =>
  readAnswer({ response: JSON.stringify(answer), status }, (html) =>
    html.replaceAll(/<[^>]+>/gu, "")
  );

test("reads what the game says about a purchase", () => {
  expect(read({ bonds: 5, error: false, msg: "<b>Bought</b>" })).toEqual({
    message: "Bought",
    type: "bought",
  });
  expect(read({ error: true, msg: "No bonds" })).toEqual({
    message: "No bonds",
    type: "refused",
  });
  expect(read({ error: "No bonds" })).toEqual({
    message: "No bonds",
    type: "refused",
  });
  expect(read({ error: true })).toEqual({ message: "", type: "refused" });
});

test("never takes an unclear answer for a purchase", () => {
  const failed = { type: "failed" } as const;
  for (const answer of [null, [], {}, "ok", { error: "fatal" }]) {
    expect(read(answer)).toEqual(failed);
  }
  expect(read({ logout: true, msg: "Bye" })).toEqual(failed);
  expect(read({ msg: "Too many requests" }, 429)).toEqual(failed);
  expect(
    readAnswer({ response: "<html>", status: 200 }, (html) => html)
  ).toEqual(failed);
});
