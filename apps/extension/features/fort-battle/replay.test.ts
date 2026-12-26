import { expect, test } from "bun:test";

import type { LivePlayer } from "./messages.ts";
import { battleAt, movesAt, recordRound } from "./replay.ts";
import type { BattleReplay, BattleRound } from "./replay.ts";
import { LIVE_PLAYER } from "./sample.ts";

const ADA: LivePlayer = { ...LIVE_PLAYER, cell: 1, id: 1, name: "Ada" };
const BO: LivePlayer = {
  ...LIVE_PLAYER,
  cell: 2,
  id: 2,
  leadership: null,
  name: "Bo",
  side: "defense",
  town: null,
};

const roundOf = (
  round: number,
  players: LivePlayer[],
  changes: Partial<BattleRound> = {}
): BattleRound => ({
  countedFromRound: 1,
  flagRounds: 0,
  fortId: 12,
  maxFlagRounds: 5,
  ownSide: "attack",
  players,
  round,
  shots: [],
  ...changes,
});

const record = (first: BattleRound, ...others: BattleRound[]): BattleReplay => {
  let replay = recordRound(undefined, first);
  for (const battle of others) {
    replay = recordRound(replay, battle);
  }
  return replay;
};

const roundsOf = ({ rounds }: BattleReplay): number[] =>
  rounds.map(({ round }) => round);

test("gives back every round as it was", () => {
  const rounds = [
    roundOf(0, [ADA, BO]),
    roundOf(
      1,
      [
        { ...ADA, biggestHit: 80, damageDealt: 80, hits: 1, lastHit: 80 },
        { ...BO, cell: 5, health: 820, isOnline: false, misses: 1 },
      ],
      {
        flagRounds: 1,
        shots: [
          { damage: 80, shooterId: 1, targetId: 2 },
          { damage: null, shooterId: 2, targetId: 1 },
        ],
      }
    ),
  ] as const;
  const replay = record(...rounds);
  expect(battleAt(replay, 0)).toEqual(rounds[0]);
  expect(battleAt(replay, 1)).toEqual(rounds[1]);
});

test("brings the last round up to date, such as when someone goes online", () => {
  const offline = { ...ADA, isOnline: false };
  const start = record(roundOf(0, [offline]), roundOf(0, [ADA]));
  expect(roundsOf(start)).toEqual([0]);
  expect(battleAt(start, 0).players).toEqual([ADA]);

  const later = record(
    roundOf(0, [ADA]),
    roundOf(1, [ADA]),
    roundOf(1, [offline])
  );
  expect(roundsOf(later)).toEqual([0, 1]);
  expect(battleAt(later, 1).players).toEqual([offline]);
});

test("a later count of the same round doesn't replace a better one", () => {
  const shots = [{ damage: 80, shooterId: 1, targetId: 2 }];
  const replay = record(
    roundOf(1, [ADA, BO], { shots }),
    roundOf(1, [ADA, BO], { countedFromRound: 2 })
  );
  expect(battleAt(replay, 0).shots).toEqual(shots);
});

test("starts over with another battle", () => {
  const replay = record(roundOf(7, [ADA, BO]), roundOf(0, [BO]));
  expect(replay).toEqual(recordRound(undefined, roundOf(0, [BO])));
});

test("keeps players in place when the game changes their order or leaves some out", () => {
  const cy = { ...ADA, id: 3, name: "Cy" };
  const replay = record(
    roundOf(0, [ADA, BO]),
    roundOf(1, [cy, BO], {
      shots: [{ damage: 5, shooterId: 3, targetId: 2 }],
    })
  );
  expect(battleAt(replay, 0).players).toEqual([ADA, BO]);
  expect(battleAt(replay, 1).players).toEqual([BO, cy]);
  expect(battleAt(replay, 1).shots).toEqual([
    { damage: 5, shooterId: 3, targetId: 2 },
  ]);
  expect(movesAt(replay, 1)).toEqual([]);
});

test("finds who moved, also when two players swap", () => {
  const replay = record(
    roundOf(0, [ADA, BO]),
    roundOf(1, [
      { ...ADA, cell: 2 },
      { ...BO, cell: 1 },
    ]),
    roundOf(2, [
      { ...ADA, cell: 2 },
      { ...BO, cell: 4, health: 0 },
    ])
  );
  expect(movesAt(replay, 0)).toEqual([]);
  expect(movesAt(replay, 1)).toEqual([
    { from: 1, playerId: 1, side: "attack", to: 2 },
    { from: 2, playerId: 2, side: "defense", to: 1 },
  ]);
  // Bo passed out, so there is nobody to show at the end of the line.
  expect(movesAt(replay, 2)).toEqual([]);
});

test("doesn't guess moves over rounds it missed", () => {
  const replay = record(roundOf(1, [ADA]), roundOf(4, [{ ...ADA, cell: 9 }]));
  expect(roundsOf(replay)).toEqual([1, 4]);
  expect(movesAt(replay, 1)).toEqual([]);
});
