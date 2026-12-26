import { expect, test } from "bun:test";

import { replayOf, toSavedBattle } from "./past-battle.ts";
import { readPastBattle } from "./read-past-battle.ts";
import { battleAt, movesAt } from "./replay.ts";
import { actionsOf, playerIdsOf } from "./round-actions.ts";
import { PAST_RESULT_JSON } from "./sample-past-battle.ts";
import { summaryOf } from "./saved-battle.ts";

const ENDED_AT = 1_000_000;
const PAST = readPastBattle(PAST_RESULT_JSON, {
  endedAt: ENDED_AT,
  fortId: 12,
  server: "ro16.the-west.ro",
});
const REPLAY = replayOf(PAST);

/** The players after a round, by their id. */
const playersAt = (index: number) =>
  new Map(battleAt(REPLAY, index).players.map((player) => [player.id, player]));

test("begins with how everyone stood before the first round", () => {
  expect(REPLAY.rounds.map(({ round }) => round)).toEqual([1, 2, 3]);
  const players = playersAt(0);
  expect([...players.values()].map(({ cell }) => cell)).toEqual([0, 1, 10, 11]);
  expect(players.get(22)).toMatchObject({
    characterClass: "soldier",
    damageDealt: 0,
    health: 200,
    side: "attack",
    town: null,
  });
  expect(players.get(12)?.isOnline).toBe(false);
  expect(players.get(11)?.isOnline).toBe(true);
});

test("tells what happened in the order of the turns in the log", () => {
  const actions = actionsOf(battleAt(REPLAY, 1), movesAt(REPLAY, 1));
  expect(actions.map((action) => [action.type, playerIdsOf(action)])).toEqual([
    ["shot", [11, 21]],
    ["move", [11]],
    ["shot", [12, 21]],
    ["move", [12]],
    ["shot", [21, 11]],
    ["move", [22]],
  ]);
});

test("adds up the hits, misses and damage of each round", () => {
  expect(battleAt(REPLAY, 1).shots).toEqual([
    { damage: 300, shooterId: 11, targetId: 21 },
    { damage: null, shooterId: 12, targetId: 21 },
    { damage: 50, shooterId: 21, targetId: 11 },
  ]);
  const players = playersAt(2);
  expect(players.get(11)).toMatchObject({
    biggestHit: 300,
    damageDealt: 550,
    health: 950,
    hits: 2,
    lastHit: 250,
    misses: 0,
  });
  expect(players.get(12)).toMatchObject({
    damageDealt: 100,
    hits: 1,
    misses: 1,
  });
  expect(players.get(21)).toMatchObject({ damageDealt: 50, health: 600 });
});

test("a knockout never leaves less than no health", () => {
  expect(playersAt(2).get(22)?.health).toBe(0);
});

test("two players trade places when one moves to the other's cell", () => {
  const players = playersAt(1);
  expect(players.get(11)?.cell).toBe(1);
  expect(players.get(12)?.cell).toBe(0);
  expect(movesAt(REPLAY, 1).map(({ playerId }) => playerId)).toEqual([
    11, 12, 22,
  ]);
});

test("the cell of someone who is out is free", () => {
  const players = playersAt(2);
  expect(players.get(12)?.cell).toBe(6);
  expect(players.get(22)?.cell).toBe(6);
});

test("is complete, and says what the log doesn't know", () => {
  expect(REPLAY).toMatchObject({ maxFlagRounds: null, ownSide: null });
  expect(REPLAY.rounds.every(({ flagRounds }) => flagRounds === null)).toBe(
    true
  );
  expect(playersAt(2).get(11)?.leadership).toBeNull();
  expect(summaryOf(toSavedBattle(PAST, null))).toMatchObject({
    id: "ro16.the-west.ro/723",
    isFinished: true,
    lastAt: ENDED_AT,
    lastRound: 3,
    missingRounds: 0,
    playerCounts: { attack: 2, defense: 2 },
    roundsWithoutShots: 0,
    startedAt: ENDED_AT,
  });
});
