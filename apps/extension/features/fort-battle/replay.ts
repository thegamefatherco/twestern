/**
 * A battle round by round, so that any round can be shown again. During a battle the game never
 * sends a round twice, so rounds can be missing. Its log of a past battle has all of them: see
 * `past-battle.ts`.
 */
import type { BattleSide } from "./battle.ts";
import type { LiveBattle, LivePlayer } from "./messages.ts";

/** What stays the same about a player for the whole battle. */
export type ReplayFighter = Pick<
  LivePlayer,
  | "characterClass"
  | "damage"
  | "id"
  | "level"
  | "maxHealth"
  | "name"
  | "side"
  | "town"
>;

/**
 * A player after a round. A list instead of an object, because a battle has more than ten
 * thousand of these, and the names would take most of the space.
 */
export type FighterState = [
  cell: number,
  health: number,
  damageDealt: number,
  hits: number,
  misses: number,
  lastHit: number | null,
  biggestHit: number | null,
  leadership: number | null,
  isOnline: boolean,
];

/** The players by their place in `BattleReplay.fighters`. The damage is as in a `Shot`. */
export type ReplayShot = [
  shooter: number,
  target: number,
  damage: number | null,
];

export interface ReplayRound {
  /** When it was received: real time, in milliseconds. Not in the first files players saved. */
  at?: number;
  countedFromRound: number;
  /** `null` when unknown: the log of a past battle doesn't say. */
  flagRounds: number | null;
  round: number;
  shots: ReplayShot[];
  /** In the order of `BattleReplay.fighters`; `null` or missing for those the game left out. */
  states: (FighterState | null)[];
}

export interface BattleReplay {
  fighters: ReplayFighter[];
  /** The number of the battle's first round, when known. Left out for 0, too. */
  firstRound?: number;
  fortId: number;
  /** Whether the last round is the battle's last. Left out when unknown. */
  isFinished?: boolean;
  maxFlagRounds: number | null;
  /** `null` for spectators. */
  ownSide: BattleSide | null;
  /** The oldest first. Rounds are missing in between when the connection was lost. */
  rounds: [ReplayRound, ...ReplayRound[]];
}

/** A battle as it was after a round. */
export type BattleRound = Omit<LiveBattle, "flagRounds" | "nextRoundAt"> &
  Pick<ReplayRound, "flagRounds">;

/** A player who went to another cell. */
export interface Move {
  from: number;
  playerId: number;
  side: BattleSide;
  to: number;
}

const toFighter = ({
  characterClass,
  damage,
  id,
  level,
  maxHealth,
  name,
  side,
  town,
}: LivePlayer): ReplayFighter => ({
  characterClass,
  damage,
  id,
  level,
  maxHealth,
  name,
  side,
  town,
});

const toState = (player: LivePlayer): FighterState => [
  player.cell,
  player.health,
  player.damageDealt,
  player.hits,
  player.misses,
  player.lastHit,
  player.biggestHit,
  player.leadership,
  player.isOnline,
];

const toPlayer = (
  fighter: ReplayFighter,
  [
    cell,
    health,
    damageDealt,
    hits,
    misses,
    lastHit,
    biggestHit,
    leadership,
    isOnline,
  ]: FighterState
): LivePlayer => ({
  ...fighter,
  biggestHit,
  cell,
  damageDealt,
  health,
  hits,
  isOnline,
  lastHit,
  leadership,
  misses,
});

const toRound = (
  { countedFromRound, flagRounds, players, round, shots }: BattleRound,
  fighters: readonly ReplayFighter[]
): ReplayRound => {
  const places = new Map(fighters.map(({ id }, place) => [id, place]));
  const byId = new Map(players.map((player) => [player.id, player]));
  return {
    countedFromRound,
    flagRounds,
    round,
    shots: shots.flatMap(({ damage, shooterId, targetId }): ReplayShot[] => {
      const shooter = places.get(shooterId);
      const target = places.get(targetId);
      return shooter === undefined || target === undefined
        ? []
        : [[shooter, target, damage]];
    }),
    states: fighters.map(({ id }) => {
      const player = byId.get(id);
      return player === undefined ? null : toState(player);
    }),
  };
};

/** A recording of one round. */
export const toReplay = (
  battle: BattleRound,
  /** When the round was received; left out when it doesn't matter. */
  at?: number
): BattleReplay => {
  const fighters = battle.players.map(toFighter);
  return {
    fighters,
    fortId: battle.fortId,
    maxFlagRounds: battle.maxFlagRounds,
    ownSide: battle.ownSide,
    rounds: [
      { ...toRound(battle, fighters), ...(at === undefined ? {} : { at }) },
    ],
  };
};

/** The battle as it was after a recorded round, by its place in `rounds`. */
export const battleAt = (
  { fighters, fortId, maxFlagRounds, ownSide, rounds }: BattleReplay,
  index: number
): BattleRound => {
  const { countedFromRound, flagRounds, round, shots, states } =
    rounds[index] ?? rounds[0];
  return {
    countedFromRound,
    flagRounds,
    fortId,
    maxFlagRounds,
    ownSide,
    players: fighters.flatMap((fighter, place) => {
      const state = states[place] ?? null;
      return state === null ? [] : [toPlayer(fighter, state)];
    }),
    round,
    shots: shots.flatMap(([shooter, target, damage]) => {
      const shooterId = fighters[shooter]?.id;
      const targetId = fighters[target]?.id;
      return shooterId === undefined || targetId === undefined
        ? []
        : [{ damage, shooterId, targetId }];
    }),
  };
};

/**
 * Who went to another cell in a recorded round, without those who passed out in it. Empty when
 * the round before wasn't recorded: nobody knows when they moved.
 */
export const movesAt = (
  { fighters, rounds }: BattleReplay,
  index: number
): Move[] => {
  const before = rounds[index - 1];
  const after = rounds[index];
  if (
    before === undefined ||
    after === undefined ||
    before.round + 1 !== after.round
  ) {
    return [];
  }
  return fighters.flatMap(({ id, side }, place): Move[] => {
    const [from] = before.states[place] ?? [];
    const [to, health = 0] = after.states[place] ?? [];
    return from === undefined || to === undefined || from === to || health <= 0
      ? []
      : [{ from, playerId: id, side, to }];
  });
};
