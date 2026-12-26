/**
 * A battle round by round, so that any round can be shown again. The game never sends a round
 * twice: only those that ended while the battle's window was open are in here.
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
  countedFromRound: number;
  flagRounds: number;
  round: number;
  shots: ReplayShot[];
  /** In the order of `BattleReplay.fighters`; `null` or missing for those the game left out. */
  states: (FighterState | null)[];
}

export interface BattleReplay {
  fighters: ReplayFighter[];
  fortId: number;
  maxFlagRounds: number | null;
  /** `null` for spectators. */
  ownSide: BattleSide | null;
  /** The oldest first. Rounds are missing in between when the connection was lost. */
  rounds: [ReplayRound, ...ReplayRound[]];
}

/** A battle as it was after a round. */
export type BattleRound = Omit<LiveBattle, "nextRoundAt">;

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

/** The earlier players keep their places, which the earlier rounds refer to. */
const mergeFighters = (
  earlier: readonly ReplayFighter[],
  players: readonly LivePlayer[]
): ReplayFighter[] => {
  const known = new Set(earlier.map(({ id }) => id));
  return [
    ...earlier,
    ...players.filter(({ id }) => !known.has(id)).map(toFighter),
  ];
};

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

const startReplay = (battle: BattleRound): BattleReplay => {
  const fighters = battle.players.map(toFighter);
  return {
    fighters,
    fortId: battle.fortId,
    maxFlagRounds: battle.maxFlagRounds,
    ownSide: battle.ownSide,
    rounds: [toRound(battle, fighters)],
  };
};

/** Adds the latest round, or brings it up to date when it is there already. */
export const recordRound = (
  replay: BattleReplay | undefined,
  battle: BattleRound
): BattleReplay => {
  const last = replay?.rounds.at(-1);
  // Rounds only go back when another battle starts in the same window.
  if (
    replay === undefined ||
    last === undefined ||
    battle.round < last.round ||
    battle.fortId !== replay.fortId
  ) {
    return startReplay(battle);
  }
  const isSameRound = battle.round === last.round;
  // Whoever started counting later, such as a second tab, knows less about this round.
  if (isSameRound && battle.countedFromRound > last.countedFromRound) {
    return replay;
  }
  const fighters = mergeFighters(replay.fighters, battle.players);
  const [first, ...others] = replay.rounds;
  const next = toRound(battle, fighters);
  const earlier = isSameRound ? others.slice(0, -1) : others;
  return {
    ...replay,
    fighters,
    maxFlagRounds: battle.maxFlagRounds,
    ownSide: battle.ownSide,
    rounds:
      isSameRound && others.length === 0 ? [next] : [first, ...earlier, next],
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
