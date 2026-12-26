import { expect, test } from "bun:test";

import type { BattleRound } from "./replay.ts";
import { sampleRounds, timeOfRound } from "./sample-battle.ts";
import {
  continueBattle,
  mayContinue,
  startBattle,
  summaryOf,
} from "./saved-battle.ts";
import type { IncomingRound, SavedBattle } from "./saved-battle.ts";

const SERVER = "ro16.the-west.ro";
const ROUNDS = sampleRounds();
const HOUR = 60 * 60_000;

const incoming = (
  round: number,
  changes: Partial<BattleRound> = {}
): IncomingRound => {
  const battle = ROUNDS[round];
  if (battle === undefined) {
    throw new Error(`The battle has no round ${round}`);
  }
  return {
    at: timeOfRound(round),
    battle: { ...battle, ...changes },
    map: null,
    server: SERVER,
  };
};

const saveRounds = (first: number, last: number): SavedBattle => {
  let saved = startBattle("saved-1", incoming(first));
  for (let round = first + 1; round <= last; round += 1) {
    saved = continueBattle(saved, incoming(round)) ?? saved;
  }
  return saved;
};

test("goes on with the same battle after the game was loaded again", () => {
  const summary = summaryOf(saveRounds(0, 3));
  expect(summary).toMatchObject({
    fortId: 12,
    lastRound: 3,
    missingRounds: 0,
    playerCounts: { attack: 3, defense: 3 },
    startedAt: 0,
  });
  expect(mayContinue(summary, incoming(3))).toBe(true);
  expect(mayContinue(summary, incoming(6))).toBe(true);

  const later = continueBattle(
    saveRounds(0, 3),
    incoming(6, { countedFromRound: 7, shots: [] })
  );
  expect(later).not.toBeNull();
  expect(later === null ? null : summaryOf(later)).toMatchObject({
    lastRound: 6,
    missingRounds: 2,
    roundsWithoutShots: 1,
  });
});

test("begins a new recording for another battle", () => {
  const saved = saveRounds(0, 3);
  const summary = summaryOf(saved);
  // Another world or fort, the next battle at this one, and one much later.
  expect(
    mayContinue(summary, { ...incoming(4), server: "ro15.the-west.ro" })
  ).toBe(false);
  expect(mayContinue(summary, incoming(4, { fortId: 3 }))).toBe(false);
  expect(mayContinue(summary, incoming(0))).toBe(false);
  expect(mayContinue(summary, { ...incoming(4), at: 24 * HOUR })).toBe(false);

  const strangers = ROUNDS[4]?.players.map((player) => ({
    ...player,
    id: player.id + 100,
  }));
  expect(
    continueBattle(saved, incoming(4, { players: strangers, shots: [] }))
  ).toBeNull();
});

test("a battle that is over only takes news about its last round", () => {
  const summary = { ...summaryOf(saveRounds(0, 3)), isFinished: true };
  expect(mayContinue(summary, incoming(3))).toBe(true);
  expect(mayContinue(summary, incoming(4))).toBe(false);
});

test("keeps the map once it has one", () => {
  const map = { cells: ["a"], height: 1, labels: {}, width: 1 };
  const saved = startBattle("saved-1", { ...incoming(0), map });
  expect(continueBattle(saved, incoming(1))?.map).toEqual(map);
});
