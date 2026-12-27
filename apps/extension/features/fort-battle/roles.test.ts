import { expect, test } from "bun:test";

import { toReplay } from "./replay.ts";
import type { BattleReplay } from "./replay.ts";
import { fightersOf, rankOf, scoresOf } from "./roles.ts";
import type { ScoredFighter } from "./roles.ts";
import { sampleRounds } from "./sample-battle.ts";

const fighter = (
  id: number,
  values: Partial<ScoredFighter> = {}
): ScoredFighter => ({
  damageDealt: 0,
  damageTaken: 0,
  id,
  maxHealth: 1000,
  ...values,
});

const rolesOf = (fighters: readonly ScoredFighter[]) =>
  [...scoresOf(fighters).values()].map(({ role }) => role);

/** The sample battle with only some of its rounds. */
const recordingOf = (...numbers: number[]): BattleReplay => {
  const [first, ...rest] = sampleRounds()
    .filter(({ round }) => numbers.includes(round))
    .map((round) => toReplay(round));
  if (first === undefined) {
    throw new Error("No such round");
  }
  return {
    ...first,
    rounds: [first.rounds[0], ...rest.map(({ rounds: [round] }) => round)],
  };
};

test("ranks a value among all others", () => {
  const values = [10, 20, 30, 40, 50];
  expect(rankOf(values, 10)).toBe(0);
  expect(rankOf(values, 30)).toBe(0.5);
  expect(rankOf(values, 50)).toBe(1);
});

test("gives equal values the same rank, in the middle of their places", () => {
  expect(rankOf([1, 5, 5, 9], 5)).toBe(0.5);
  expect(rankOf([7, 7, 7], 7)).toBe(0.5);
});

test("labels the top third for damage, and for health and damage taken", () => {
  const fighters = [
    fighter(1, { damageDealt: 10, damageTaken: 900, maxHealth: 9000 }),
    fighter(2, { damageDealt: 20, damageTaken: 800, maxHealth: 8000 }),
    fighter(3, { damageDealt: 30, damageTaken: 300, maxHealth: 3000 }),
    fighter(4, { damageDealt: 40, damageTaken: 200, maxHealth: 2000 }),
    fighter(5, { damageDealt: 500, damageTaken: 100, maxHealth: 1500 }),
    fighter(6, { damageDealt: 600, damageTaken: 50, maxHealth: 1000 }),
  ];
  expect(rolesOf(fighters)).toEqual([
    "tank",
    "tank",
    null,
    null,
    "damage",
    "damage",
  ]);
  expect(scoresOf(fighters).get(6)).toEqual({
    damageScore: 100,
    role: "damage",
    tankScore: 0,
  });
});

test("health alone doesn't make a tank", () => {
  expect(
    rolesOf([
      fighter(1, { maxHealth: 9000 }),
      fighter(2, { damageTaken: 10 }),
      fighter(3, { damageTaken: 20 }),
    ])
  ).toEqual([null, null, null]);
  // Nobody was hit yet.
  expect(rolesOf([fighter(1, { maxHealth: 9000 }), fighter(2)])).toEqual([
    null,
    null,
  ]);
});

test("whoever is on top in both gets one label for it", () => {
  expect(
    rolesOf([
      fighter(1, { damageDealt: 9, damageTaken: 9, maxHealth: 9000 }),
      fighter(2, { damageDealt: 1, damageTaken: 1 }),
      fighter(3),
    ])
  ).toEqual(["both", null, null]);
});

test("nobody stands out alone or in an empty battle", () => {
  expect(scoresOf([]).size).toBe(0);
  expect(rolesOf([fighter(1, { damageDealt: 9, damageTaken: 9 })])).toEqual([
    null,
  ]);
});

test("the damage taken doesn't need every round", () => {
  const complete = fightersOf(recordingOf(0, 1, 2, 3, 4, 5, 6, 7, 8));
  expect(complete.some(({ damageTaken }) => damageTaken > 0)).toBe(true);
  expect(fightersOf(recordingOf(0, 8))).toEqual(complete);
});

test("counts from full health when the recording began late", () => {
  const replay = recordingOf(7, 8);
  for (const { damageTaken, id, maxHealth } of fightersOf(replay)) {
    const place = replay.fighters.findIndex((entry) => entry.id === id);
    const health = replay.rounds.at(-1)?.states[place]?.[1] ?? 0;
    expect(damageTaken).toBe(maxHealth - health);
  }
});

test("goes by the last round a player was in", () => {
  const replay = recordingOf(0, 7, 8);
  const [first, seventh, last] = replay.rounds;
  if (seventh === undefined || last === undefined) {
    throw new Error("No such round");
  }
  const gone: BattleReplay = {
    ...replay,
    rounds: [
      first,
      seventh,
      { ...last, states: [null, ...last.states.slice(1)] },
    ],
  };
  expect(fightersOf(gone)[0]).toEqual(fightersOf(recordingOf(0, 7))[0]);
});
