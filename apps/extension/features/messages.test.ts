import { expect, test } from "bun:test";

import { SAMPLE_PLAYER } from "@western/player/sample";

import { pageMessageSchema } from "./messages.ts";

const TASK = {
  endsAt: 1,
  iconUrl: "https://example.com/walk.png",
  queueId: 1,
  startsAt: 0,
  title: "Walk",
  travelTime: 0,
  type: "walk",
};

test("accepts the extension's own messages", () => {
  const call = { method: "POST", response: "{}", status: 200, window: "task" };
  for (const message of [
    { player: SAMPLE_PLAYER, source: "western", type: "player" },
    { call, source: "western", type: "game-call" },
    { source: "western", tasks: [TASK], type: "tasks" },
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
    {
      source: "western",
      tasks: [{ ...TASK, iconUrl: "http://example.com/walk.png" }],
      type: "tasks",
    },
    { source: "western", type: "unknown" },
  ]) {
    expect(pageMessageSchema.safeParse(message).success).toBe(false);
  }
});
