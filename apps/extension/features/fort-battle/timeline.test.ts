import { expect, test } from "bun:test";

import { toReplay } from "./replay.ts";
import type { BattleReplay } from "./replay.ts";
import { sampleRounds } from "./sample-battle.ts";
import { countRounds, gapsText, nearestIndex, timelineOf } from "./timeline.ts";

/** With `false` for the rounds whose shots are unknown. */
const replayOf = (rounds: Record<number, boolean>): BattleReplay => {
  const [battle] = sampleRounds();
  if (battle === undefined) {
    throw new Error("The battle has no rounds");
  }
  const [first, ...others] = Object.entries(rounds).map(([key, hasShots]) => {
    const round = Number(key);
    return {
      ...toReplay(battle).rounds[0],
      countedFromRound: hasShots ? 1 : round + 1,
      round,
    };
  });
  if (first === undefined) {
    throw new Error("At least one round is needed");
  }
  return { ...toReplay(battle), rounds: [first, ...others] };
};

test("marks the rounds before, in between and without shots", () => {
  const replay = replayOf({ 2: false, 3: true, 4: true, 7: false, 8: true });
  const spans = timelineOf(replay);
  expect(spans).toEqual([
    { coverage: "missing", first: 0, last: 1 },
    { coverage: "no-shots", first: 2, last: 2 },
    { coverage: "complete", first: 3, last: 4 },
    { coverage: "missing", first: 5, last: 6 },
    { coverage: "no-shots", first: 7, last: 7 },
    { coverage: "complete", first: 8, last: 8 },
  ]);
  expect(countRounds(spans, "missing")).toBe(4);
  expect(gapsText(replay, true)).toBe(
    "Missing: rounds 0–1, 5–6. No shots in rounds 2, 7."
  );
});

test("a whole battle has nothing to say about", () => {
  const replay = replayOf({ 0: true, 1: true, 2: true });
  expect(gapsText(replay, true)).toBe("");
  expect(gapsText(replay, false)).toBe("The end may be missing.");
  expect(gapsText({ ...replay, isFinished: true }, false)).toBe("");
});

test("rounds before the battle's first one aren't missing", () => {
  const replay = replayOf({ 1: true, 2: true });
  expect(gapsText(replay, true)).toBe("Missing: round 0.");
  expect(gapsText({ ...replay, firstRound: 1 }, true)).toBe("");
});

test("says so when only one round is missing", () => {
  expect(gapsText(replayOf({ 0: true, 2: true }), true)).toBe(
    "Missing: round 1."
  );
});

test("finds the closest round there is, the earlier one of two", () => {
  const replay = replayOf({ 0: true, 1: true, 5: true, 6: true });
  expect(
    [0, 1, 2, 3, 4, 5, 9].map((round) => nearestIndex(replay, round))
  ).toEqual([0, 1, 1, 1, 2, 2, 3]);
});
