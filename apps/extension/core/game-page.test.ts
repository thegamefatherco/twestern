import { expect, test } from "bun:test";

import { createDelayedSend } from "./game-page.ts";

const DELAY_MS = 20;

test("sends once for a burst, and again for the next one", async () => {
  let sent = 0;
  const sendSoon = createDelayedSend(() => {
    sent += 1;
  }, DELAY_MS);
  sendSoon();
  sendSoon();
  sendSoon();
  expect(sent).toBe(0);
  await Bun.sleep(DELAY_MS * 3);
  expect(sent).toBe(1);
  sendSoon();
  await Bun.sleep(DELAY_MS * 3);
  expect(sent).toBe(2);
});
