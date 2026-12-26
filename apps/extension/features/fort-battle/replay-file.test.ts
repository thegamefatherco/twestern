import { expect, test } from "bun:test";

import { combineReplays } from "./combine-replays.ts";
import { parseReplay } from "./read-replay-file.ts";
import { replayFileName, toReplayText } from "./replay-file.ts";
import type { SavedReplay } from "./replay-file.ts";
import { toReplay } from "./replay.ts";
import { LIVE_PLAYER } from "./sample.ts";

const BATTLE = {
  countedFromRound: 1,
  flagRounds: 0,
  fortId: 12,
  maxFlagRounds: 5,
  ownSide: "attack",
  players: [LIVE_PLAYER, { ...LIVE_PLAYER, id: 2, leadership: null }],
  round: 0,
  shots: [],
} as const;

/** With a player who joins late, so that the rounds don't all have as many. */
const REPLAY = combineReplays(
  toReplay({ ...BATTLE, players: [LIVE_PLAYER], shots: [] }, 1000),
  toReplay(
    {
      ...BATTLE,
      players: [...BATTLE.players],
      round: 1,
      shots: [{ damage: null, shooterId: 1, targetId: 2 }],
    },
    2000
  )
);

const SAVED: SavedReplay = {
  map: { cells: ["a", "b"], height: 1, labels: { a: "N1" }, width: 2 },
  replay: REPLAY,
  savedAt: 1000,
  server: "ro16.the-west.ro",
};

const withReplay = (changes: object): string =>
  JSON.stringify({
    ...JSON.parse(toReplayText(SAVED)),
    replay: { ...REPLAY, ...changes },
  });

test("reads back what it saved", () => {
  expect(parseReplay(toReplayText(SAVED))).toMatchObject({ file: SAVED });
});

test("reads files from before rounds had a time", () => {
  // JSON leaves out what is undefined.
  const text = withReplay({
    isFinished: undefined,
    rounds: REPLAY.rounds.map((round) => ({ ...round, at: undefined })),
  });
  const result = parseReplay(text);
  expect("file" in result && result.file.replay.rounds).toHaveLength(2);
});

test("reads files of the first version", () => {
  const text = JSON.stringify({
    ...JSON.parse(toReplayText(SAVED)),
    version: 1,
  });
  expect(parseReplay(text)).toMatchObject({ file: { replay: REPLAY } });
});

test("keeps what the log of a past battle leaves open", () => {
  const [round] = REPLAY.rounds;
  const past = { firstRound: 1, rounds: [{ ...round, flagRounds: null }] };
  expect(parseReplay(withReplay(past))).toMatchObject({
    file: { replay: past },
  });
});

test("names the file after the fort and the time", () => {
  const savedAt = new Date(2026, 0, 5, 8, 3).getTime();
  expect(replayFileName({ replay: REPLAY, savedAt })).toBe(
    "fort-12-2026-01-05-0803.json"
  );
});

test("refuses anything else", () => {
  const [fighter] = REPLAY.fighters;
  const [round] = REPLAY.rounds;
  for (const text of [
    "",
    "not JSON",
    "null",
    "{}",
    withReplay({ rounds: [] }),
    // Shots and places of players who aren't in the battle, and the same player twice.
    withReplay({ rounds: [{ ...round, shots: [[0, 2, 5]] }] }),
    withReplay({ rounds: [{ ...round, states: [null, null, null] }] }),
    withReplay({ fighters: [fighter, fighter] }),
    // The same round twice, and one so late that marking those before it would take forever.
    withReplay({ rounds: [round, round] }),
    withReplay({ rounds: [{ ...round, round: 1e9 }] }),
  ]) {
    expect(parseReplay(text)).toEqual({
      problem: "That file isn't a saved battle.",
    });
  }
});

test("says so when the file is from a newer version", () => {
  const text = JSON.stringify({ format: "western-fort-battle", version: 3 });
  expect(parseReplay(text)).toMatchObject({
    problem: expect.stringContaining("newer version"),
  });
});
