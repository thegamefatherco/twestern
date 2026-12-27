/** What happened in a round, one thing after another. */
import type { BattleRound, Move } from "./replay.ts";
import type { Shot } from "./shot-stats.ts";

export interface ShotAction extends Shot {
  /** Whether the target passed out from it. */
  isKnockout: boolean;
  type: "shot";
}

interface MoveAction {
  move: Move;
  type: "move";
}

export type RoundAction = MoveAction | ShotAction;

/** What came of an action, in the order the filter lists them. */
export const ACTION_KINDS = ["hit", "knockout", "miss", "move"] as const;

export type ActionKind = (typeof ACTION_KINDS)[number];

export type ShotKind = Exclude<ActionKind, "move">;

export const shotKindOf = ({
  damage,
  isKnockout,
}: Pick<ShotAction, "damage" | "isKnockout">): ShotKind => {
  if (damage === null) {
    return "miss";
  }
  return isKnockout ? "knockout" : "hit";
};

/** The last shot that took health off each player who is out after the round. */
const knockoutsOf = ({
  players,
  shots,
}: Pick<BattleRound, "players" | "shots">): Set<Shot> => {
  const out = new Set(
    players.filter(({ health }) => health <= 0).map(({ id }) => id)
  );
  const lastShots = new Map<number, Shot>();
  for (const shot of shots) {
    if (out.has(shot.targetId) && (shot.damage ?? 0) > 0) {
      lastShots.set(shot.targetId, shot);
    }
  }
  return new Set(lastShots.values());
};

/**
 * Everything players did in a round, in the game's order: one player after another, and each of
 * them shoots before they move. The shots are recorded in that order; whoever only moved goes
 * where they are in the list of players, which the game goes through from the start.
 */
export const actionsOf = (
  { players, shots }: Pick<BattleRound, "players" | "shots">,
  moves: readonly Move[]
): RoundAction[] => {
  const places = new Map(players.map(({ id }, place) => [id, place]));
  const known = shots.filter(
    ({ shooterId, targetId }) => places.has(shooterId) && places.has(targetId)
  );
  const shooters = new Set(known.map(({ shooterId }) => shooterId));
  const turns = [...shooters];
  for (const { playerId } of moves) {
    if (shooters.has(playerId)) {
      continue;
    }
    const place = places.get(playerId) ?? players.length;
    const next = turns.findIndex((id) => (places.get(id) ?? 0) > place);
    turns.splice(next === -1 ? turns.length : next, 0, playerId);
  }
  const knockouts = knockoutsOf({ players, shots: known });
  return turns.flatMap((id): RoundAction[] => [
    ...known
      .filter(({ shooterId }) => shooterId === id)
      .map((shot): ShotAction => ({
        ...shot,
        isKnockout: knockouts.has(shot),
        type: "shot",
      })),
    ...moves
      .filter(({ playerId }) => playerId === id)
      .map((move): MoveAction => ({ move, type: "move" })),
  ]);
};

/** Who an action is about: whoever moved, or the shooter and the target. */
export const playerIdsOf = (action: RoundAction): number[] => {
  switch (action.type) {
    case "move": {
      return [action.move.playerId];
    }
    case "shot": {
      return [action.shooterId, action.targetId];
    }
    default: {
      // A new kind of action fails type-checking here until it has a case.
      const unhandled: never = action;
      throw new Error(`Unhandled action: ${JSON.stringify(unhandled)}`);
    }
  }
};

/** What a player did in the round, and the shots at them. */
export const actionsAbout = (
  actions: readonly RoundAction[],
  playerId: number
): RoundAction[] =>
  actions.filter((action) => playerIdsOf(action).includes(playerId));
