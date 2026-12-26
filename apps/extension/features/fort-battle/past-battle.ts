/**
 * A battle that is over, rebuilt from the log the game sends with its results. The log has every
 * round, also for players who weren't in the battle. No zod: the panel uses this too.
 */
import type { FortMap } from "./battle.ts";
import { withShot } from "./combine-replays.ts";
import type {
  BattleReplay,
  FighterState,
  ReplayFighter,
  ReplayRound,
  ReplayShot,
} from "./replay.ts";
import type { SavedBattle } from "./saved-battle.ts";

export interface PastFighter {
  fighter: ReplayFighter;
  startCell: number;
  startHealth: number;
}

/** What the game says about a past battle. Many times smaller than the replay made from it. */
export interface PastBattle {
  /** Real time, in milliseconds. */
  endedAt: number;
  fighters: PastFighter[];
  fortId: number;
  /** The same each time the battle is opened, and different on each world. */
  id: string;
  /** Pairs of a type, by its place in `logTypes`, and a value. */
  log: number[];
  logTypes: string[];
  /** The host of the battle's world. */
  server: string;
}

/** What a player did when it was their turn in a round. */
interface Turn {
  /** `null` for a miss, and without a shot. */
  damage: number | null;
  /** After the shots of those before them in the same round. */
  health?: number;
  isOnline?: boolean;
  /** Left out when they stayed where they were. */
  movedTo?: number;
  playerId: number;
  targetId?: number;
}

interface LoggedRound {
  round: number;
  turns: Turn[];
}

/** Adds what one entry of the log says to the turn it is about. */
const addToTurn = (
  turn: Turn,
  type: string | undefined,
  value: number
): void => {
  switch (type) {
    case "CHARHEALTH": {
      turn.health = value;
      break;
    }
    case "CHARONLINE": {
      turn.isOnline = value === 1;
      break;
    }
    case "SHOOTAT": {
      turn.targetId = value;
      break;
    }
    case "HIT":
    case "KILLED": {
      turn.damage = value;
      break;
    }
    case "MOVED": {
      turn.movedTo = value;
      break;
    }
    default: {
      // Such as "CHARTARGET", the cell someone is on their way to, or a type that is new.
      break;
    }
  }
};

const roundsOf = ({
  log,
  logTypes,
}: Pick<PastBattle, "log" | "logTypes">): LoggedRound[] => {
  const rounds: LoggedRound[] = [];
  for (let index = 0; index + 1 < log.length; index += 2) {
    const type = logTypes[log[index] ?? -1];
    const value = log[index + 1] ?? 0;
    const turns = rounds.at(-1)?.turns;
    const turn = turns?.at(-1);
    if (type === "ROUNDSTART") {
      rounds.push({ round: value, turns: [] });
    } else if (type === "CHARTURN") {
      turns?.push({ damage: null, playerId: value });
    } else if (turn !== undefined) {
      addToTurn(turn, type, value);
    }
  }
  return rounds;
};

const withCell = (state: FighterState, cell: number): FighterState => {
  const [, ...rest] = state;
  return [cell, ...rest];
};

const withHealth = (state: FighterState, health: number): FighterState => {
  const [cell, , ...rest] = state;
  return [cell, health, ...rest];
};

const withDamageDealt = (state: FighterState, damage: number): FighterState => {
  const [cell, health, damageDealt, ...rest] = state;
  return [cell, health, damageDealt + damage, ...rest];
};

const withOnline = (state: FighterState, isOnline: boolean): FighterState => {
  const [cell, health, dealt, hits, misses, last, biggest, leadership] = state;
  return [
    cell,
    health,
    dealt,
    hits,
    misses,
    last,
    biggest,
    leadership,
    isOnline,
  ];
};

/** Plays the turns in the game's order: each one sees what those before it did. */
const playRound = (
  before: readonly FighterState[],
  turns: readonly Turn[],
  places: ReadonlyMap<number, number>
): { shots: ReplayShot[]; states: FighterState[] } => {
  const states = [...before];
  const shots: ReplayShot[] = [];
  const change = (
    place: number | undefined,
    update: (state: FighterState) => FighterState
  ): void => {
    const state = place === undefined ? undefined : states[place];
    if (place !== undefined && state !== undefined) {
      states[place] = update(state);
    }
  };
  for (const {
    damage,
    health,
    isOnline,
    movedTo,
    playerId,
    targetId,
  } of turns) {
    const place = places.get(playerId);
    const own = place === undefined ? undefined : states[place];
    if (place === undefined || own === undefined) {
      continue;
    }
    change(place, (state) =>
      withOnline(withHealth(state, health ?? state[1]), isOnline ?? state[8])
    );
    const target = targetId === undefined ? undefined : places.get(targetId);
    if (target !== undefined) {
      shots.push([place, target, damage]);
      change(place, (state) =>
        withDamageDealt(withShot(state, damage), damage ?? 0)
      );
      // The damage of a knockout can be more than what was left.
      change(target, (state) =>
        withHealth(state, Math.max(0, state[1] - (damage ?? 0)))
      );
    }
    if (movedTo !== undefined) {
      // Two players who trade places have only one entry in the log, for the first to move.
      const other = states.findIndex(
        ([cell, left], index) => index !== place && left > 0 && cell === movedTo
      );
      change(other, (state) => withCell(state, own[0]));
      change(place, (state) => withCell(state, movedTo));
    }
  }
  return { shots, states };
};

/** As in a recording, where the players are in the order the game goes through them. */
const inTurnOrder = (
  fighters: readonly PastFighter[],
  turns: readonly Turn[]
): PastFighter[] => {
  const order = new Map(turns.map(({ playerId }, index) => [playerId, index]));
  const turnOf = ({ fighter }: PastFighter): number =>
    order.get(fighter.id) ?? turns.length;
  return fighters.toSorted((a, b) => turnOf(a) - turnOf(b));
};

/**
 * The whole battle, beginning with how everyone stood before the first round. The log doesn't have
 * the leadership, for how long the flag was held or when each round was.
 */
export const replayOf = (past: PastBattle): BattleReplay => {
  const { endedAt, fortId } = past;
  const logged = roundsOf(past);
  const fighters = inTurnOrder(past.fighters, logged[0]?.turns ?? []);
  const places = new Map(
    fighters.map(({ fighter }, place) => [fighter.id, place])
  );
  const firstRound = Math.max(0, (logged[0]?.round ?? 1) - 1);
  // The log only says who is online from the first turn on.
  const online = new Map(
    logged[0]?.turns.map(({ isOnline, playerId }) => [playerId, isOnline])
  );
  let states = fighters.map(
    ({ fighter, startCell, startHealth }): FighterState => [
      startCell,
      startHealth,
      0,
      0,
      0,
      null,
      null,
      null,
      online.get(fighter.id) ?? false,
    ]
  );
  const toRound = (
    round: number,
    shots: ReplayShot[],
    after: FighterState[]
  ): ReplayRound => ({
    countedFromRound: firstRound,
    flagRounds: null,
    round,
    shots,
    states: after,
  });
  const opening = toRound(firstRound, [], states);
  const rounds = logged.map(({ round, turns }) => {
    const played = playRound(states, turns, places);
    ({ states } = played);
    return toRound(round, played.shots, states);
  });
  const last = rounds.at(-1);
  if (last !== undefined) {
    last.at = endedAt;
  }
  return {
    fighters: fighters.map(({ fighter }) => fighter),
    firstRound,
    fortId,
    isFinished: true,
    maxFlagRounds: null,
    ownSide: null,
    rounds: [opening, ...rounds],
  };
};

/** A past battle in the form it is saved in. */
export const toSavedBattle = (
  past: PastBattle,
  map: FortMap | null
): SavedBattle => ({
  id: past.id,
  map,
  replay: replayOf(past),
  server: past.server,
});
