import { expect, test } from "bun:test";

import type { LivePlayer } from "./messages.ts";
import type { BattleReplay, FighterState, ReplayRound } from "./replay.ts";
import { LIVE_PLAYER } from "./sample.ts";
import { trackLog, trailOf } from "./track.ts";

const fighter = (id: number, side: LivePlayer["side"]) => ({
  ...LIVE_PLAYER,
  id,
  side,
});

const state = (cell: number, health = 900): FighterState => [
  cell,
  health,
  0,
  0,
  0,
  null,
  null,
  null,
  true,
];

const round = (
  number: number,
  states: (FighterState | null)[],
  shots: ReplayRound["shots"] = []
): ReplayRound => ({
  countedFromRound: 1,
  flagRounds: 0,
  round: number,
  shots,
  states,
});

const replayWith = (rounds: BattleReplay["rounds"]): BattleReplay => ({
  fighters: [fighter(1, "attack"), fighter(2, "defense")],
  fortId: 12,
  maxFlagRounds: 5,
  ownSide: "attack",
  rounds,
});

/** Round 3 is missing; player 1 passes out in round 6. */
const REPLAY = replayWith([
  round(0, [state(0), state(9)]),
  round(1, [state(1), state(9)], [[0, 1, 80]]),
  round(2, [state(1), state(9)]),
  round(4, [state(5), state(9)], [[1, 0, null]]),
  round(5, [state(6), state(9)]),
  round(6, [state(6, 0), state(9)], [[1, 0, 900]]),
]);

test("follows a player from cell to cell, without the rounds they stood still", () => {
  expect(trailOf(REPLAY, 1, 2)).toEqual([[0, 1]]);
  expect(trailOf(REPLAY, 1, 0)).toEqual([[0]]);
});

test("breaks the trail where rounds are missing, and ends it where they passed out", () => {
  expect(trailOf(REPLAY, 1, 5)).toEqual([
    [0, 1],
    [5, 6],
  ]);
});

test("goes on to where they fell, and no further", () => {
  const replay = replayWith([
    round(0, [state(0), null]),
    round(1, [state(1, 0), null]),
    round(2, [state(2, 0), null]),
  ]);
  expect(trailOf(replay, 1, 2)).toEqual([[0, 1]]);
});

test("knows no trail of a player who isn't in the battle", () => {
  expect(trailOf(REPLAY, 7, 5)).toEqual([]);
});

test("lists what happened to a player, round by round", () => {
  const log = trackLog(REPLAY, 1);
  expect(
    log.map(({ actions, round: number }) => [
      number,
      actions.map(({ type }) => type),
    ])
  ).toEqual([
    [1, ["shot", "move"]],
    [4, ["shot"]],
    [5, ["move"]],
    [6, ["shot"]],
  ]);
  expect(log.at(-1)?.actions[0]).toMatchObject({ isKnockout: true });
  expect(trackLog(REPLAY, 2).map(({ round: number }) => number)).toEqual([
    1, 4, 6,
  ]);
});
