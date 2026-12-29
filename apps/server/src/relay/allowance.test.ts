import { expect, test } from "bun:test";

import { MESSAGE_BURST, MESSAGES_PER_SECOND } from "@western/relay/limits";

import { newAllowance, spendMessage } from "./allowance";
import type { Allowance } from "./allowance";

const spendAll = (): Allowance | null => {
  let allowance: Allowance | null = newAllowance(0);
  for (let sent = 0; sent < MESSAGE_BURST; sent += 1) {
    allowance &&= spendMessage(allowance, 0);
  }
  return allowance;
};

test("a burst is fine, and one more isn't", () => {
  const spent = spendAll();
  expect(spent).toEqual({ at: 0, left: 0 });
  expect(spent && spendMessage(spent, 0)).toBeNull();
});

test("it fills up again with time, but not beyond a burst", () => {
  const spent = spendAll() ?? newAllowance(0);
  expect(spendMessage(spent, 1000)?.left).toBe(MESSAGES_PER_SECOND - 1);
  expect(spendMessage(spent, 1_000_000)?.left).toBe(MESSAGE_BURST - 1);
});
