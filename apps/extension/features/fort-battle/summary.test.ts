import { expect, test } from "bun:test";

import { LIVE_PLAYER, WAITING_PLAYER } from "./sample.ts";
import {
  livePlayerWarnings,
  liveWarnings,
  summarize,
  waitingPlayerWarnings,
  waitingWarnings,
} from "./summary.ts";

test("adds up a side, with the most common class first", () => {
  expect(
    summarize([
      { ...WAITING_PLAYER, characterClass: "worker", level: 51 },
      WAITING_PLAYER,
      { ...WAITING_PLAYER, health: 100 },
    ])
  ).toEqual({
    averageLevel: 84,
    classes: [
      { characterClass: "soldier", count: 2, health: 1000 },
      { characterClass: "worker", count: 1, health: 900 },
    ],
    count: 3,
    health: 1900,
    maxHealth: 3000,
  });
});

test("an empty side has an average level of zero", () => {
  expect(summarize([]).averageLevel).toBe(0);
});

test("names who isn't ready", () => {
  const fort = WAITING_PLAYER.coords;
  const players = [
    WAITING_PLAYER,
    { ...WAITING_PLAYER, coords: { x: 101, y: 200 }, name: "Bo" },
    { ...WAITING_PLAYER, cell: null, health: 499, name: "Cy" },
  ];
  expect(waitingWarnings(players, fort)).toEqual([
    { id: "away", names: ["Bo"] },
    { id: "low-health", names: ["Cy"] },
    { id: "no-position", names: ["Cy"] },
  ]);
  expect(waitingWarnings([WAITING_PLAYER], fort)).toEqual([]);
});

test("names who is offline on the player's own side only", () => {
  const offline = { ...LIVE_PLAYER, isOnline: false };
  const battle = {
    countedFromRound: 1,
    flagRounds: 0,
    fortId: 12,
    maxFlagRounds: 5,
    nextRoundAt: 1000,
    players: [
      LIVE_PLAYER,
      { ...offline, name: "Bo" },
      { ...offline, health: 0, name: "Cy" },
      { ...offline, name: "Di", side: "defense" as const },
    ],
    round: 1,
  };
  expect(liveWarnings({ ...battle, ownSide: "attack" })).toEqual([
    { id: "offline", names: ["Bo"] },
  ]);
  expect(liveWarnings({ ...battle, ownSide: null })).toEqual([]);
});

test("gives every reason a waiting player isn't ready", () => {
  const fort = WAITING_PLAYER.coords;
  const near = { x: fort.x + 1, y: fort.y };
  expect(waitingPlayerWarnings(WAITING_PLAYER, fort)).toEqual([]);
  expect(waitingPlayerWarnings(WAITING_PLAYER, near)).toEqual(["away"]);
  expect(
    waitingPlayerWarnings({ ...WAITING_PLAYER, health: 499 }, near)
  ).toEqual(["away", "low-health"]);
  // Exactly half is still fine.
  expect(
    waitingPlayerWarnings({ ...WAITING_PLAYER, health: 500 }, fort)
  ).toEqual([]);
});

test("marks weak players on both sides, but not those already out", () => {
  const weak = { ...LIVE_PLAYER, health: 499 };
  expect(livePlayerWarnings(LIVE_PLAYER)).toEqual([]);
  expect(livePlayerWarnings(weak)).toEqual(["low-health"]);
  expect(livePlayerWarnings({ ...weak, side: "defense" })).toEqual([
    "low-health",
  ]);
  expect(livePlayerWarnings({ ...weak, health: 0 })).toEqual([]);
});
