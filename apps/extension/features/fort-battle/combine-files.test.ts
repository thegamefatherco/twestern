import { expect, test } from "bun:test";

import { addedText, combineFiles } from "./combine-files.ts";
import type { NamedBattle, RecordedBattle } from "./combine-files.ts";
import { combineReplays } from "./combine-replays.ts";
import { toReplay } from "./replay.ts";
import type { BattleReplay } from "./replay.ts";
import { sampleRounds, timeOfRound } from "./sample-battle.ts";

const ROUNDS = sampleRounds();
const MAP = { cells: ["a"], height: 1, labels: {}, width: 1 };

const record = (
  first: number,
  last: number,
  { hasTimes = true, isStartKnown = true } = {}
): BattleReplay => {
  const [start, ...others] = ROUNDS.slice(first, last + 1).map((battle) =>
    toReplay(
      battle.round === first && !isStartKnown
        ? { ...battle, countedFromRound: first + 1, shots: [] }
        : battle,
      hasTimes ? timeOfRound(battle.round) : undefined
    )
  );
  if (start === undefined) {
    throw new Error("The battle has no such rounds");
  }
  let replay = start;
  for (const other of others) {
    replay = combineReplays(replay, other);
  }
  return replay;
};

const recorded = (replay: BattleReplay): RecordedBattle => ({
  map: null,
  replay,
  server: "ro16.the-west.ro",
});
const named = (name: string, replay: BattleReplay): NamedBattle => ({
  battle: recorded(replay),
  name,
});

test("adds the files that fit, and says why the others don't", () => {
  const stranger = { ...record(0, 8), fortId: 3 };
  const { battle, problems } = combineFiles(recorded(record(0, 3)), [
    { battle: { ...recorded(record(3, 6)), map: MAP }, name: "ada.json" },
    named("other.json", stranger),
    {
      battle: { ...recorded(record(0, 8)), server: "ro15.the-west.ro" },
      name: "world.json",
    },
  ]);
  expect(battle.replay.rounds).toHaveLength(7);
  expect(battle.map).toEqual(MAP);
  expect(problems).toEqual([
    "other.json: this is another battle.",
    "world.json: this is another battle.",
  ]);
});

test("a file can connect two others, whatever their order", () => {
  const options = { hasTimes: false };
  const end = named("end.json", record(6, 8, options));
  const middle = named("middle.json", record(2, 6, options));
  const start = recorded(record(0, 2, options));
  expect(combineFiles(start, [end, middle])).toMatchObject({
    battle: { replay: { rounds: { length: 9 } } },
    problems: [],
  });
  expect(combineFiles(start, [end]).problems[0]).toContain("can't tell");
});

test("says what was added, and what is still missing", () => {
  const partial = combineReplays(
    record(0, 2),
    record(5, 8, { isStartKnown: false })
  );
  const whole = record(0, 8);
  expect(addedText(partial, whole, true)).toBe(
    "Added 2 rounds and the shots of 1 round. No rounds are missing."
  );
  expect(addedText(record(0, 2), partial, true)).toBe(
    "Added 4 rounds. Missing: rounds 3–4. No shots in round 5."
  );
  expect(addedText(whole, whole, false)).toBe(
    "There was nothing new in it. The end may be missing."
  );
});
