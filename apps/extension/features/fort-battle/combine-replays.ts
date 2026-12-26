/**
 * Puts what is known of one battle together: a new round with those before it, and what several
 * players recorded. Nothing ends up in it twice, so adding the same thing again changes nothing.
 */
import type {
  BattleReplay,
  FighterState,
  ReplayFighter,
  ReplayRound,
  ReplayShot,
} from "./replay.ts";

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const MAX_BATTLE_HOURS = 3;
/** No battle takes this long, and the next one at the same fort is at least as far away. */
export const MAX_BATTLE_MS =
  MAX_BATTLE_HOURS * MINUTES_PER_HOUR * MS_PER_MINUTE;
/** How far apart the clocks of two players may be. */
const MAX_CLOCK_DIFFERENCE_MS = 2 * MS_PER_MINUTE;
/** Of the smaller group. Two battles at a fort often have some players in common. */
const MIN_SHARED_FIGHTERS = 0.5;
/** Of the players both know. Not all, in case someone's round was cut off in the middle. */
const MIN_SAME_HEALTH = 0.9;

/**
 * Whether a round's shots are known. They aren't for whoever connected after it: the game then
 * only says how it left the players.
 */
export const hasShots = ({
  countedFromRound,
  round,
}: Pick<ReplayRound, "countedFromRound" | "round">): boolean =>
  round === 0 || countedFromRound <= round;

const idsOf = ({ fighters }: BattleReplay): Set<number> =>
  new Set(fighters.map(({ id }) => id));

/** Whether at least half of the players are the same. */
export const hasSameFighters = (a: BattleReplay, b: BattleReplay): boolean => {
  const [ofA, ofB] = [idsOf(a), idsOf(b)];
  const shared = [...ofA].filter((id) => ofB.has(id)).length;
  return (
    shared >= Math.max(1, Math.min(ofA.size, ofB.size) * MIN_SHARED_FIGHTERS)
  );
};

/** The same battle with other numbers for its rounds. */
const shiftRounds = (replay: BattleReplay, by: number): BattleReplay => {
  const shift = (round: ReplayRound): ReplayRound => ({
    ...round,
    countedFromRound: round.countedFromRound + by,
    round: round.round + by,
  });
  const [first, ...others] = replay.rounds;
  return {
    ...replay,
    ...(replay.firstRound === undefined
      ? {}
      : { firstRound: replay.firstRound + by }),
    rounds: [shift(first), ...others.map(shift)],
  };
};

const healthById = (
  { fighters }: BattleReplay,
  { states }: ReplayRound
): Map<number, number> =>
  new Map(
    fighters.flatMap(({ id }, place) => {
      const state = states[place] ?? null;
      return state === null ? [] : [[id, state[1]] as const];
    })
  );

const hasSameHealth = (
  a: ReadonlyMap<number, number>,
  b: ReadonlyMap<number, number>
): boolean => {
  const shared = [...a].filter(([id]) => b.has(id));
  const same = shared.filter(([id, health]) => b.get(id) === health);
  return same.length >= shared.length * MIN_SAME_HEALTH;
};

/** How many of the players both know had the same health, from 0 to 1, over all rounds in both. */
const sameHealthShare = (a: BattleReplay, b: BattleReplay): number => {
  const byRound = new Map(b.rounds.map((round) => [round.round, round]));
  let [shared, same] = [0, 0];
  for (const round of a.rounds) {
    const other = byRound.get(round.round);
    if (other === undefined) {
      continue;
    }
    const healths = healthById(b, other);
    for (const [id, health] of healthById(a, round)) {
      shared += healths.has(id) ? 1 : 0;
      same += healths.get(id) === health ? 1 : 0;
    }
  }
  return shared === 0 ? 0 : same / shared;
};

/** Tried in this order, so that the numbers stay as they are unless others fit better. */
const ROUND_SHIFTS = [0, -1, 1] as const;

/**
 * A past battle from the game's log, with its rounds numbered as in a recording of it; `null` when
 * the recording is of another battle. Nobody has compared the two numberings yet: the log of a
 * battle begins with round 2.
 */
export const alignRounds = (
  past: BattleReplay,
  recorded: BattleReplay
): BattleReplay | null => {
  if (past.fortId !== recorded.fortId || !hasSameFighters(past, recorded)) {
    return null;
  }
  let best: BattleReplay | null = null;
  let bestShare = 0;
  for (const by of ROUND_SHIFTS) {
    if (past.rounds[0].round + by < 0) {
      continue;
    }
    const shifted = shiftRounds(past, by);
    const share = sameHealthShare(shifted, recorded);
    if (share >= MIN_SAME_HEALTH && share > bestShare) {
      best = shifted;
      bestShare = share;
    }
  }
  return best;
};

/** When rounds were received, for those that say so. */
const timesOf = ({ rounds }: BattleReplay): { at: number; round: number }[] =>
  rounds.flatMap(({ at, round }) => (at === undefined ? [] : [{ at, round }]));

/** Whether later rounds were also later in time; `null` when either doesn't say when it was. */
const doTimesFit = (a: BattleReplay, b: BattleReplay): boolean | null => {
  const [ofA, ofB] = [timesOf(a), timesOf(b)];
  if (ofA.length === 0 || ofB.length === 0) {
    return null;
  }
  return ofA.every((one) =>
    ofB.every((other) => {
      const [first, last] =
        one.round <= other.round ? [one, other] : [other, one];
      const between = last.at - first.at;
      // Whoever opens the battle early has its start for longer than a round.
      const earliest =
        first.round === last.round ? -MAX_BATTLE_MS : -MAX_CLOCK_DIFFERENCE_MS;
      return between >= earliest && between <= MAX_BATTLE_MS;
    })
  );
};

/** "unknown" when nothing in either can tell. */
export type BattleComparison = "different" | "same" | "unknown";

/** Whether two recordings are of the same battle. */
export const compareBattles = (
  a: BattleReplay,
  b: BattleReplay
): BattleComparison => {
  const doFit = doTimesFit(a, b);
  if (a.fortId !== b.fortId || doFit === false || !hasSameFighters(a, b)) {
    return "different";
  }
  const byRound = new Map(b.rounds.map((round) => [round.round, round]));
  let isShared = false;
  for (const round of a.rounds) {
    const other = byRound.get(round.round);
    if (other === undefined) {
      continue;
    }
    if (!hasSameHealth(healthById(a, round), healthById(b, other))) {
      return "different";
    }
    isShared = true;
  }
  return isShared || doFit === true ? "same" : "unknown";
};

/** The same round, with its players in the places they have in `fighters`. */
const withPlaces = (
  round: ReplayRound,
  from: readonly ReplayFighter[],
  places: ReadonlyMap<number, number>
): ReplayRound => {
  const states = Array.from<FighterState | null>({ length: places.size }).fill(
    null
  );
  for (const [place, state] of round.states.entries()) {
    const next = places.get(from[place]?.id ?? Number.NaN);
    if (next !== undefined) {
      states[next] = state;
    }
  }
  const shots = round.shots.flatMap(
    ([shooter, target, damage]): ReplayShot[] => {
      const nextShooter = places.get(from[shooter]?.id ?? Number.NaN);
      const nextTarget = places.get(from[target]?.id ?? Number.NaN);
      return nextShooter === undefined || nextTarget === undefined
        ? []
        : [[nextShooter, nextTarget, damage]];
    }
  );
  return { ...round, shots, states };
};

/** A state with the shots that another one of the same player has counted. */
const withCount = (
  state: FighterState,
  counted: FighterState
): FighterState => [
  state[0],
  state[1],
  state[2],
  counted[3],
  counted[4],
  counted[5],
  counted[6],
  state[7],
  state[8],
];

/** The state of the later one, with the shots counted by the other, and what only one of them knows. */
const mergeState = (
  earlier: FighterState | null,
  later: FighterState | null,
  isEarlierCount: boolean
): FighterState | null => {
  if (earlier === null || later === null) {
    return later ?? earlier;
  }
  const merged = withCount(later, isEarlierCount ? earlier : later);
  // The game hides the bonus of the other side.
  merged[7] ??= earlier[7];
  return merged;
};

const earliestOf = (
  a: number | undefined,
  b: number | undefined
): { at?: number } => {
  const times = [a, b].filter((at) => at !== undefined);
  return times.length === 0 ? {} : { at: Math.min(...times) };
};

/** One round that both recorded. Whoever counted the shots for longer knows more about them. */
const mergeRound = (earlier: ReplayRound, later: ReplayRound): ReplayRound => {
  const isEarlierCount = earlier.countedFromRound < later.countedFromRound;
  const counted = isEarlierCount ? earlier : later;
  return {
    ...later,
    ...earliestOf(earlier.at, later.at),
    countedFromRound: counted.countedFromRound,
    flagRounds: later.flagRounds ?? earlier.flagRounds,
    shots: counted.shots,
    states: later.states.map((state, place) =>
      mergeState(earlier.states[place] ?? null, state, isEarlierCount)
    ),
  };
};

/** Adds a shot to a player's totals, in the same way as `countRound` does during the battle. */
export const withShot = (
  state: FighterState,
  damage: ReplayShot[2]
): FighterState => {
  const [
    cell,
    health,
    damageDealt,
    hits,
    misses,
    lastHit,
    biggestHit,
    ...rest
  ] = state;
  if (damage === null) {
    return [
      cell,
      health,
      damageDealt,
      hits,
      misses + 1,
      lastHit,
      biggestHit,
      ...rest,
    ];
  }
  return [
    cell,
    health,
    damageDealt,
    hits + 1,
    misses,
    damage === 0 ? lastHit : damage,
    damage === 0 ? biggestHit : Math.max(biggestHit ?? 0, damage),
    ...rest,
  ];
};

/**
 * Goes on counting from the round before when that one was counted for longer, such as after the
 * game was loaded again.
 */
const countedAfter = (
  before: ReplayRound | undefined,
  round: ReplayRound
): ReplayRound => {
  if (
    before === undefined ||
    before.round + 1 !== round.round ||
    before.countedFromRound >= round.countedFromRound ||
    !hasShots(round)
  ) {
    return round;
  }
  const states = round.states.map((state, place): FighterState | null => {
    const earlier = before.states[place] ?? null;
    if (state === null || earlier === null) {
      return state;
    }
    return withCount(state, earlier);
  });
  for (const [shooter, , damage] of round.shots) {
    const state = states[shooter] ?? null;
    if (state !== null) {
      states[shooter] = withShot(state, damage);
    }
  }
  return { ...round, countedFromRound: before.countedFromRound, states };
};

/**
 * Everything that either knows about the same battle. Where both do, the later one is taken for
 * what can change within a round, such as who is online, and for whose side it is seen from.
 */
export const combineReplays = (
  earlier: BattleReplay,
  later: BattleReplay
): BattleReplay => {
  const known = idsOf(earlier);
  const fighters = [
    ...earlier.fighters,
    ...later.fighters.filter(({ id }) => !known.has(id)),
  ];
  const places = new Map(fighters.map(({ id }, place) => [id, place]));
  const byNumber = new Map<number, ReplayRound>();
  for (const { fighters: from, rounds } of [earlier, later]) {
    for (const round of rounds) {
      const next = withPlaces(round, from, places);
      const other = byNumber.get(round.round);
      byNumber.set(
        round.round,
        other === undefined ? next : mergeRound(other, next)
      );
    }
  }
  const counted: ReplayRound[] = [];
  for (const round of [...byNumber.values()].toSorted(
    (a, b) => a.round - b.round
  )) {
    counted.push(countedAfter(counted.at(-1), round));
  }
  const [first = later.rounds[0], ...others] = counted;
  const firstRound = later.firstRound ?? earlier.firstRound;
  return {
    ...later,
    ...(firstRound === undefined ? {} : { firstRound }),
    fighters,
    isFinished: earlier.isFinished === true || later.isFinished === true,
    maxFlagRounds: later.maxFlagRounds ?? earlier.maxFlagRounds,
    rounds: [first, ...others],
  };
};
