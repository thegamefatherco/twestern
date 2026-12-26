import { expect, test } from "bun:test";

import { createServerUpdater } from "./queued-update.ts";

const YIELD_MS = 1;

test("updates of two worlds at once keep both, and each gets its own value", async () => {
  let stored: Record<string, number> = { "a.example": 1 };
  const seen: (number | undefined)[] = [];
  const update = createServerUpdater<number>(
    {
      getValue: async () => {
        await Bun.sleep(YIELD_MS);
        return stored;
      },
      setValue: async (next) => {
        await Bun.sleep(YIELD_MS);
        stored = next;
      },
    },
    "test values"
  );
  const add = (current: number | undefined): number => {
    seen.push(current);
    return (current ?? 0) + 1;
  };
  const results = await Promise.all([
    update("a.example", add),
    update("b.example", add),
    update("a.example", add),
  ]);
  expect(results).toEqual([true, true, true]);
  expect(seen).toEqual([1, undefined, 2]);
  expect(stored).toEqual({ "a.example": 3, "b.example": 1 });
});
