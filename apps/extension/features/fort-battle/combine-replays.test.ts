import { expect, test } from "bun:test";

import type { BattleSide } from "./battle.ts";
import { combineReplays, compareBattles, hasShots } from "./combine-replays.ts";
import type { LivePlayer } from "./messages.ts";
import { battleAt, toReplay } from "./replay.ts";
import type { BattleReplay, BattleRound } from "./replay.ts";
import { LAST_ROUND, sampleRounds, timeOfRound } from "./sample-battle.ts";

const WHOLE_BATTLE = sampleRounds();

const combineAll = (...replays: readonly BattleReplay[]): BattleReplay => {
  const [first, ...others] = replays;
  if (first === undefined) {
    throw new Error("There is nothing to combine");
  }
  let combined = first;
  for (const replay of others) {
    combined = combineReplays(combined, replay);
  }
  return combined;
};

/**
 * What a player records who connects after round `from`: how it left everyone, and then the shots
 * of each round, counted from there.
 */
const recordFrom = (
  from: number,
  to = LAST_ROUND,
  side: BattleSide = "attack",
  clockAheadMs = 0
): BattleReplay => {
  const counted = new Map<number, Partial<LivePlayer>>();
  const start = WHOLE_BATTLE[from];
  const rounds = WHOLE_BATTLE.slice(from, to + 1).map(
    (battle): BattleRound => ({
      ...battle,
      countedFromRound: from + 1,
      ownSide: side,
      players: battle.players.map((player) => {
        const before = start?.players.find(({ id }) => id === player.id);
        const own = {
          hits: player.hits - (before?.hits ?? 0),
          misses: player.misses - (before?.misses ?? 0),
        };
        const shot = battle.shots.find(
          ({ shooterId }) => shooterId === player.id
        );
        const earlier = counted.get(player.id);
        const damage = battle.round > from ? (shot?.damage ?? null) : null;
        const stats = {
          ...own,
          biggestHit:
            damage === null
              ? (earlier?.biggestHit ?? null)
              : Math.max(earlier?.biggestHit ?? 0, damage),
          lastHit: damage ?? earlier?.lastHit ?? null,
        };
        counted.set(player.id, stats);
        return {
          ...player,
          ...stats,
          leadership: player.side === side ? player.leadership : null,
        };
      }),
      shots: battle.round > from ? battle.shots : [],
    })
  );
  return combineAll(
    ...rounds.map((battle) =>
      toReplay(battle, timeOfRound(battle.round) + clockAheadMs)
    )
  );
};

const battlesOf = (replay: BattleReplay): BattleRound[] =>
  replay.rounds.map((_, index) => battleAt(replay, index));

const byId = (battle: BattleRound): BattleRound => ({
  ...battle,
  players: battle.players.toSorted((a, b) => a.id - b.id),
});

const roundsOf = ({ rounds }: BattleReplay): number[] =>
  rounds.map(({ round }) => round);

/** The whole battle, as only both sides together know it. */
const EVERYTHING = combineReplays(
  recordFrom(0, LAST_ROUND, "defense"),
  recordFrom(0)
);

test("both sides together know everything about the battle", () => {
  expect(battlesOf(EVERYTHING)).toEqual(WHOLE_BATTLE);
  const [round] = battlesOf(recordFrom(0));
  expect(round?.players.some(({ leadership }) => leadership === null)).toBe(
    true
  );
});

test("adding the same thing again changes nothing", () => {
  expect(combineReplays(EVERYTHING, EVERYTHING)).toEqual(EVERYTHING);
  expect(combineReplays(EVERYTHING, recordFrom(3, 6))).toEqual(EVERYTHING);
  expect(combineReplays(EVERYTHING, recordFrom(4, 4))).toEqual(EVERYTHING);
});

test("goes on after the game was loaded again, without a gap", () => {
  // Rounds 0 to 4, then connected again before round 5 ended.
  const resumed = combineReplays(recordFrom(0, 4), recordFrom(4));
  expect(resumed).toEqual(recordFrom(0));
});

test("doesn't make up for a round that ended in between", () => {
  const resumed = combineReplays(recordFrom(0, 3), recordFrom(5));
  expect(roundsOf(resumed)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
  expect(resumed.rounds.map(hasShots)).toEqual([
    true,
    true,
    true,
    true,
    false,
    true,
    true,
    true,
  ]);
  expect(resumed.rounds.at(-1)?.countedFromRound).toBe(6);
});

test("fills the gaps from other players, in any order", () => {
  const parts = [
    recordFrom(0, 2),
    recordFrom(5, 8, "defense", 30_000),
    recordFrom(2, 6, "defense", -20_000),
  ];
  const [first, second, third] = parts;
  if (!(first && second && third)) {
    throw new Error("Three parts are needed");
  }
  for (const combined of [
    combineAll(first, second, third),
    combineAll(third, second, first),
    combineAll(second, first, third),
  ]) {
    expect(roundsOf(combined)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(combined.rounds.every(hasShots)).toBe(true);
    const complete = combineReplays(combined, recordFrom(0));
    // Without the leadership of the defenders in the first two rounds, which nobody recorded.
    expect(
      battlesOf(combined).map((battle) =>
        byId({
          ...battle,
          ownSide: "attack",
          players: battle.players.map((player) => ({
            ...player,
            leadership: null,
          })),
        })
      )
    ).toEqual(
      battlesOf(complete).map((battle) =>
        byId({
          ...battle,
          players: battle.players.map((player) => ({
            ...player,
            leadership: null,
          })),
        })
      )
    );
  }
});

test("takes the latest news about a round it already has", () => {
  const [start] = WHOLE_BATTLE;
  if (start === undefined) {
    throw new Error("The battle has no rounds");
  }
  const news = {
    ...start,
    players: start.players.map((player) => ({ ...player, isOnline: false })),
  };
  const replay = combineReplays(toReplay(start, 1000), toReplay(news, 5000));
  expect(battlesOf(replay)).toEqual([news]);
  expect(replay.rounds[0].at).toBe(1000);
});

test("remembers that the battle is over", () => {
  const over = { ...recordFrom(6), isFinished: true };
  expect(combineReplays(over, recordFrom(0, 3)).isFinished).toBe(true);
  expect(combineReplays(recordFrom(0, 3), over).isFinished).toBe(true);
  expect(combineReplays(recordFrom(0, 3), recordFrom(6)).isFinished).toBe(
    false
  );
});

const withoutTimes = (replay: BattleReplay): BattleReplay => {
  const copy = structuredClone(replay);
  for (const round of copy.rounds) {
    delete round.at;
  }
  return copy;
};

test("knows the same battle by its rounds, or by when they were", () => {
  expect(compareBattles(recordFrom(0, 4), recordFrom(3, 8, "defense"))).toBe(
    "same"
  );
  expect(compareBattles(recordFrom(0, 2), recordFrom(5))).toBe("same");
  // Files from before rounds had a time.
  expect(compareBattles(withoutTimes(recordFrom(0, 4)), recordFrom(3))).toBe(
    "same"
  );
  expect(compareBattles(withoutTimes(recordFrom(0, 2)), recordFrom(5))).toBe(
    "unknown"
  );
});

test("whoever opened the battle early still has the same battle", () => {
  const early = recordFrom(0, 0);
  early.rounds[0].at = timeOfRound(0) - 20 * 60_000;
  expect(compareBattles(early, recordFrom(0))).toBe("same");
});

test("keeps battles at the same fort apart", () => {
  const battle = recordFrom(0);
  const day = 24 * 60 * 60_000;
  expect(compareBattles(battle, { ...battle, fortId: 3 })).toBe("different");
  // The same players, a day later.
  expect(compareBattles(battle, recordFrom(0, LAST_ROUND, "attack", day))).toBe(
    "different"
  );
  // The same players, but not as they were hit in this battle.
  const other = withoutTimes(recordFrom(4));
  for (const { states } of other.rounds) {
    for (const state of states) {
      if (state !== null) {
        state[1] += 7;
      }
    }
  }
  expect(compareBattles(battle, other)).toBe("different");
  const strangers = battle.fighters.map((fighter) => ({
    ...fighter,
    id: fighter.id + 100,
  }));
  expect(compareBattles(battle, { ...battle, fighters: strangers })).toBe(
    "different"
  );
});
