import { expect, test } from "bun:test";

import { GAME_CHARACTER } from "./sample.ts";
import {
  NO_SHOTS,
  countRound,
  hitRate,
  resumeCount,
  startCount,
  statsOf,
} from "./shot-stats.ts";

const NOBODY = 65_535;
const KNOCKOUT = 65_535;
const { bonusinfo } = GAME_CHARACTER;

const ADA = { ...GAME_CHARACTER, characterid: 0, westPlayerId: 101 };
const BO = { ...GAME_CHARACTER, characterid: 1, team: 0, westPlayerId: 102 };
const CY = { ...GAME_CHARACTER, characterid: 2, team: 0, westPlayerId: 103 };
const EVERYONE = [ADA, BO, CY];

const shot = (shotat: number, shotdmg: number) => ({
  bonusinfo,
  shotat,
  shotdmg,
});
const IDLE = shot(NOBODY, 0);

test("counts hits and misses, but not rounds without a shot", () => {
  let count = startCount(EVERYONE, 0);
  for (const damage of [300, 120, 0]) {
    count = countRound(count, [shot(1, damage), IDLE, IDLE]);
  }
  expect(count.fromRound).toBe(1);
  expect(statsOf(count, 101)).toEqual({
    biggestHit: 300,
    hits: 2,
    lastHit: 120,
    misses: 1,
  });
  expect(statsOf(count, 102)).toEqual(NO_SHOTS);
});

test("a knockout takes off the health that was left", () => {
  let count = startCount(EVERYONE, 0);
  count = countRound(count, [shot(1, 700), IDLE, IDLE]);
  count = countRound(count, [shot(1, KNOCKOUT), IDLE, IDLE]);
  expect(statsOf(count, 101)).toEqual({
    biggestHit: 700,
    hits: 2,
    lastHit: 200,
    misses: 0,
  });
});

test("whoever passed out doesn't shoot any more, not even in the same round", () => {
  const count = countRound(startCount(EVERYONE, 0), [
    shot(1, KNOCKOUT),
    shot(0, 50),
    shot(0, 60),
  ]);
  expect(statsOf(count, 102)).toEqual(NO_SHOTS);
  expect(statsOf(count, 103).lastHit).toBe(60);
});

test("a shot at someone who just passed out keeps the last hit", () => {
  const count = countRound(startCount([BO, CY, ADA], 0), [
    shot(0, KNOCKOUT),
    shot(0, KNOCKOUT),
    IDLE,
  ]);
  // Bo's shot took all that Ada had left; Cy's had nothing left to take off.
  expect(statsOf(count, 103)).toEqual({ ...NO_SHOTS, hits: 1 });
  expect(count.shots).toEqual([
    { damage: 900, shooterId: 102, targetId: 101 },
    { damage: 0, shooterId: 103, targetId: 101 },
  ]);
});

test("keeps the shots of the last round only", () => {
  let count = startCount(EVERYONE, 0);
  count = countRound(count, [shot(1, 9), IDLE, IDLE]);
  count = countRound(count, [IDLE, shot(0, 0), shot(0, 50)]);
  expect(count.shots).toEqual([
    { damage: null, shooterId: 102, targetId: 101 },
    { damage: 50, shooterId: 103, targetId: 101 },
  ]);
});

test("ignores shots at and by players the game never told about", () => {
  const count = countRound(startCount([ADA], 0), [shot(9, 40), shot(0, 40)]);
  expect(statsOf(count, 101)).toEqual(NO_SHOTS);
  expect(statsOf(count, 999)).toEqual(NO_SHOTS);
});

test("leaves the counts it was given alone", () => {
  const before = startCount(EVERYONE, 0);
  countRound(before, [shot(1, 300), IDLE, IDLE]);
  expect(before).toEqual(startCount(EVERYONE, 0));
});

test("goes on after connecting again, unless it missed a round", () => {
  const count = countRound(startCount(EVERYONE, 0), [shot(1, 9), IDLE, IDLE]);
  const earlier = { count, round: 1 };
  // The order can be another one.
  const resumed = resumeCount(earlier, [BO, ADA], 1);
  expect(resumed.fromRound).toBe(1);
  expect(statsOf(resumed, 101).hits).toBe(1);
  expect(resumed.shots).toEqual(count.shots);

  const restarted = resumeCount(earlier, EVERYONE, 3);
  expect(restarted).toEqual(startCount(EVERYONE, 3));
  expect(restarted.fromRound).toBe(4);
  expect(resumeCount(undefined, EVERYONE, 0)).toEqual(startCount(EVERYONE, 0));
});

test("has no hit rate without shots", () => {
  expect(hitRate(NO_SHOTS)).toBeNull();
  expect(hitRate({ hits: 12, misses: 4 })).toBe(0.75);
  expect(hitRate({ hits: 0, misses: 4 })).toBe(0);
});
