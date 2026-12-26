import { expect, test } from "bun:test";

import { readLiveBattle } from "./read-live-battle.ts";
import { GAME_CHARACTER, LIVE_PLAYER } from "./sample.ts";
import { countRound, startCount } from "./shot-stats.ts";

const SPECTATOR = 4095;
const CLOCK = { flagRounds: 0, nextRoundAt: 1000, round: 3 };
const SOURCE = {
  characters: [GAME_CHARACTER],
  clock: CLOCK,
  fortId: 12,
  maxFlagRounds: 5,
  ownPlayerId: GAME_CHARACTER.playerid,
  shots: startCount([GAME_CHARACTER], 2),
};

test("reads the round and the players", () => {
  expect(readLiveBattle(SOURCE)).toEqual({
    ...CLOCK,
    countedFromRound: 3,
    fortId: 12,
    maxFlagRounds: 5,
    ownSide: "attack",
    players: [{ ...LIVE_PLAYER, damageDealt: 120 }],
    shots: [],
  });
});

test("adds the counted shots", () => {
  const enemy = { ...GAME_CHARACTER, characterid: 1, westPlayerId: 2 };
  const { bonusinfo } = GAME_CHARACTER;
  const characters = [GAME_CHARACTER, enemy];
  const shots = countRound(startCount(characters, 0), [
    { bonusinfo, shotat: 1, shotdmg: 80 },
    { bonusinfo, shotat: 0, shotdmg: 0 },
  ]);
  const battle = readLiveBattle({ ...SOURCE, characters, shots });
  const { players } = battle;
  expect(players[0]).toMatchObject({ biggestHit: 80, hits: 1, misses: 0 });
  expect(players[1]).toMatchObject({ biggestHit: null, hits: 0, misses: 1 });
  expect(battle.shots).toEqual([
    { damage: 80, shooterId: 1, targetId: 2 },
    { damage: null, shooterId: 2, targetId: 1 },
  ]);
});

test("the other side's leadership is unknown, not zero", () => {
  const { bonusinfo } = GAME_CHARACTER;
  const none = { ...bonusinfo, defense: 0, leadbonus: 0, offense: 0 };
  const { players } = readLiveBattle({
    ...SOURCE,
    characters: [
      GAME_CHARACTER,
      { ...GAME_CHARACTER, bonusinfo: { ...bonusinfo, leadbonus: 0 } },
      { ...GAME_CHARACTER, bonusinfo: none },
    ],
  });
  expect(players.map(({ leadership }) => leadership)).toEqual([12.5, 0, null]);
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
