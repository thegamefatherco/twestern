import { expect, test } from "bun:test";

import { readLiveBattle } from "./read-live-battle.ts";
import { GAME_CHARACTER, LIVE_PLAYER } from "./sample.ts";

const SPECTATOR = 4095;
const CLOCK = { flagRounds: 0, nextRoundAt: 1000, round: 3 };
const SOURCE = {
  characters: [GAME_CHARACTER],
  clock: CLOCK,
  fortId: 12,
  maxFlagRounds: 5,
  ownPlayerId: GAME_CHARACTER.playerid,
};

test("reads the round and the players", () => {
  expect(readLiveBattle(SOURCE)).toEqual({
    ...CLOCK,
    fortId: 12,
    maxFlagRounds: 5,
    ownSide: "attack",
    players: [{ ...LIVE_PLAYER, damageDealt: 120 }],
  });
});

test("a spectator has no side", () => {
  expect(
    readLiveBattle({ ...SOURCE, ownPlayerId: SPECTATOR }).ownSide
  ).toBeNull();
});

test("copes with players the game hasn't filled in completely", () => {
  const { online: _, ...character } = GAME_CHARACTER;
  const [player] = readLiveBattle({
    ...SOURCE,
    characters: [
      { ...character, characterclass: 9, health: -40, team: 0, town: "" },
    ],
  }).players;
  expect(player).toMatchObject({
    characterClass: "unknown",
    health: 0,
    isOnline: false,
    side: "defense",
    town: null,
  });
});
