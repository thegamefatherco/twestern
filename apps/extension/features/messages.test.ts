import { expect, test } from "bun:test";

import { SAMPLE_PLAYER } from "@western/player/sample";

import { pageMessageSchema } from "./messages.ts";

test("accepts the extension's own messages", () => {
  const call = { method: "POST", response: "{}", status: 200, window: "task" };
  for (const message of [
    { player: SAMPLE_PLAYER, source: "western", type: "player" },
    { call, source: "western", type: "game-call" },
  ]) {
    expect(pageMessageSchema.safeParse(message).success).toBe(true);
  }
});

test("rejects forged or malformed messages", () => {
  for (const message of [
    null,
    "player",
    { player: SAMPLE_PLAYER, source: "someone-else", type: "player" },
    { player: { name: "Half a player" }, source: "western", type: "player" },
    { source: "western", type: "unknown" },
  ]) {
    expect(pageMessageSchema.safeParse(message).success).toBe(false);
  }
});
