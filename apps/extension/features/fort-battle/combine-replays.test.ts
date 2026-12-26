import { expect, test } from "bun:test";

import type { BattleSide } from "./battle.ts";
import {
  alignRounds,
  combineReplays,
  compareBattles,
  hasShots,
} from "./combine-replays.ts";
import type { LivePlayer } from "./messages.ts";
import { battleAt, toReplay } from "./replay.ts";
import type { BattleReplay, BattleRound, FighterState } from "./replay.ts";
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

const withHealth = (state: FighterState, health: number): FighterState => {
  const [cell, , ...rest] = state;
  return [cell, health, ...rest];
};

/** The whole battle as the game's log has it, with other numbers for its rounds. */
const pastBattle = (shift: number): BattleReplay => {
  const replay = recordFrom(0);
  const [first, ...others] = replay.rounds.map((round) => ({
    ...round,
    countedFromRound: shift,
    flagRounds: null,
    round: round.round + shift,
    states: round.states.map((state): FighterState | null => {
      if (state === null) {
        return null;
      }
      const [cell, health, dealt, hits, misses, last, biggest, , isOnline] =
        state;
      return [cell, health, dealt, hits, misses, last, biggest, null, isOnline];
    }),
  }));
  if (first === undefined) {
    throw new Error("The battle has no rounds");
  }
  return {
    ...replay,
    firstRound: shift,
    isFinished: true,
    maxFlagRounds: null,
    ownSide: null,
    rounds: [first, ...others],
  };
};

test("fills the gaps of a recording from the log, however that numbers its rounds", () => {
  const recorded = recordFrom(3, 5);
  for (const shift of [0, 1]) {
    const aligned = alignRounds(pastBattle(shift), recorded);
    if (aligned === null) {
      throw new Error("The battles should be the same");
    }
    const filled = combineReplays(aligned, recorded);
    expect(filled.rounds.map(({ round }) => round)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(filled.rounds.every(hasShots)).toBe(true);
    expect(filled).toMatchObject({
      firstRound: 0,
      isFinished: true,
      maxFlagRounds: 5,
      ownSide: "attack",
    });
    // Only the recording knows these.
    expect(filled.rounds.map(({ flagRounds }) => flagRounds)).toEqual([
      null,
      null,
      null,
      0,
      0,
      0,
      null,
      null,
      null,
    ]);
    expect(
      battleAt(filled, 4).players.find(({ id }) => id === 1)?.leadership
    ).toBe(1);
    // Opening the past battle again changes nothing.
    const again = alignRounds(pastBattle(shift), filled);
    expect(again === null ? null : combineReplays(again, filled)).toEqual(
      filled
    );
  }
});

test("doesn't mix up two battles between the same players", () => {
  const other = pastBattle(0);
  const [first, ...others] = other.rounds.map((round) => ({
    ...round,
    states: round.states.map((state): FighterState | null =>
      state === null ? null : withHealth(state, state[1] + 7)
    ),
  }));
  if (first === undefined) {
    throw new Error("The battle has no rounds");
  }
  expect(
    alignRounds({ ...other, rounds: [first, ...others] }, recordFrom(3, 5))
  ).toBeNull();
  expect(alignRounds({ ...other, fortId: 3 }, recordFrom(3, 5))).toBeNull();
});
