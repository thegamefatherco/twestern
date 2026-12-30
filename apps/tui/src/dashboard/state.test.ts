import { expect, test } from "bun:test";

import {
  HISTORY_LENGTH,
  formatUptime,
  startUsage,
  updateUsage,
} from "./state.ts";

const totalsWith = (messages: number) => ({ members: 2, messages, rooms: 1 });

test("counts messages per second, however long it took", () => {
  let usage = startUsage(totalsWith(10), 0);
  usage = updateUsage(usage, totalsWith(14), 1000);
  usage = updateUsage(usage, totalsWith(20), 3000);
  expect(usage.rates.slice(-2)).toEqual([4, 3]);
  expect(usage.rates).toHaveLength(HISTORY_LENGTH);
  expect(usage).toMatchObject({ at: 3000, startedAt: 0 });
});

test("formats how long it has been running", () => {
  expect(formatUptime(0)).toBe("00:00:00");
  expect(formatUptime(3_723_999)).toBe("01:02:03");
  expect(formatUptime(90_061_000)).toBe("1 d 01:01:01");
});
