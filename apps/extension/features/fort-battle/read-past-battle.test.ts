import { expect, test } from "bun:test";

import { replayOf } from "./past-battle.ts";
import { readFinishedBattle, readPastResults } from "./read-calls.ts";
import { readPastBattle } from "./read-past-battle.ts";
import { PAST_RESULT_JSON } from "./sample-past-battle.ts";

const { log } = PAST_RESULT_JSON;
const [attacker] = PAST_RESULT_JSON.attackerlist;

const read = (changes: object) =>
  readPastBattle(
    { ...PAST_RESULT_JSON, ...changes },
    { endedAt: 1000, fortId: 12, server: "ro16.the-west.ro" }
  );

test("refuses a log it can't rely on", () => {
  for (const changes of [
    { log: undefined },
    { logtypes: undefined },
    { log: [] },
    // Half an entry.
    { log: log.slice(0, -1) },
    // Rounds out of order, and more of them than any battle has.
    { log: [...log, 0, 3] },
    { log: [...log, 0, 1e9] },
    // Off the map of 12 cells.
    { log: [...log, 8, 12] },
    { log: [...log, 8, -1] },
    { attackerlist: [{ ...attacker, firstroundpos: 12 }] },
  ]) {
    expect(() => read(changes)).toThrow();
  }
});

test("reads the log in both kinds of results", () => {
  const about = { endedAt: 1000, fortId: 12, server: "ro16.the-west.ro" };
  const stats = {
    battle_outcome: "ATTACKER_WIPED",
    fort_id: 12,
    result: PAST_RESULT_JSON,
    result_date: 1,
  };
  const past = readPastResults(JSON.stringify({ stats }));
  const finished = readFinishedBattle(JSON.stringify(PAST_RESULT_JSON));
  for (const { result, results } of [past, finished]) {
    expect(results.players).toHaveLength(4);
    expect(readPastBattle(result, about)).toEqual(read({}));
  }
});

test("ignores players who aren't in the battle", () => {
  const strangers = [1, 99, 5, 21, 7, 100, 1, 11, 5, 98, 7, 100];
  const replay = replayOf(read({ log: [...log, 0, 4, ...strangers] }));
  expect(replay.rounds.at(-1)?.shots).toEqual([]);
  expect(replay.rounds.at(-1)?.states).toEqual(
    replay.rounds.at(-2)?.states ?? []
  );
});
