import type { FortMap } from "../fort-battle/battle.ts";
import type { MapPlayer } from "../fort-battle/map-layout.ts";
import type { MemberState } from "./member-state.ts";

/**
 * What the map shows of a team. Members' states come from other players, and can be late or made
 * up, so everything is checked against what the game itself says.
 */

/** A captain. The game's ranks go from -2, traitor, to 5, general. */
const LEADER_RANK = 3;

/** Whether a rank makes someone a leader before the battle. */
export const canLead = (rank: number): boolean => rank >= LEADER_RANK;

/** Where a player is about to go, by their own choice. */
export interface TeamMove {
  from: number;
  playerId: number;
  to: number;
}

/** Where a leader wants a player to go. */
export interface TeamPlan {
  /** `null` for someone who hasn't picked a cell to start on. */
  from: number | null;
  leaderId: number;
  playerId: number;
  to: number;
}

export interface TeamMoves {
  moves: readonly TeamMove[];
  plans: readonly TeamPlan[];
}

export const NO_TEAM_MOVES: TeamMoves = { moves: [], plans: [] };

type TeamPlayer = Pick<MapPlayer, "cell" | "health" | "id"> & {
  /** Only known before the battle. */
  rank?: number;
};

/** The last one for each player: somebody can have the game open in two browsers. */
const newestOf = <T extends { at: number; playerId: number }>(
  entries: readonly T[]
): Map<number, T> => {
  const newest = new Map<number, T>();
  for (const entry of entries) {
    const known = newest.get(entry.playerId);
    if (known === undefined || known.at < entry.at) {
      newest.set(entry.playerId, entry);
    }
  }
  return newest;
};

/** The players with the starts they told the team, which the game only sends once a minute. */
export const withSharedStarts = <T extends TeamPlayer>(
  players: readonly T[],
  members: readonly MemberState[]
): T[] => {
  const newest = newestOf(members);
  return players.map((player) => {
    const start = newest.get(player.id)?.start ?? null;
    return start === null ? player : { ...player, cell: start };
  });
};

/** What the team is about to do. */
export const teamMovesOf = (
  { cells }: Pick<FortMap, "cells">,
  /** Those on the user's side. */
  players: readonly TeamPlayer[],
  members: readonly MemberState[],
  hasStarted: boolean
): TeamMoves => {
  const standing = new Map(
    players
      .filter(({ health }) => health > 0)
      .map((player) => [player.id, player])
  );
  const isOnGrid = (cell: number): boolean => cells[cell] !== undefined;
  /** During a battle, the game doesn't tell the ranks of others. */
  const isLeader = (member: MemberState): boolean => {
    const rank = players.find(({ id }) => id === member.playerId)?.rank;
    return rank === undefined ? member.isLeader : canLead(rank);
  };
  // Whoever passed out can still lead.
  const known = [
    ...newestOf(
      members.filter(
        (member) =>
          // One extension can hear of the start a little earlier than another.
          member.hasStarted === hasStarted &&
          players.some(({ id }) => id === member.playerId)
      )
    ).values(),
  ];

  const moves = known.flatMap(({ playerId, target }): TeamMove[] => {
    const from = standing.get(playerId)?.cell ?? null;
    return from === null ||
      target === null ||
      target === from ||
      !isOnGrid(target)
      ? []
      : [{ from, playerId, to: target }];
  });

  const planned = newestOf(
    known
      .filter(isLeader)
      .flatMap(({ plans, playerId: leaderId }) =>
        plans.map((plan) => ({ ...plan, leaderId }))
      )
  );
  const plans = [...planned.values()].flatMap(
    ({ cell, leaderId, playerId }): TeamPlan[] => {
      const player = standing.get(playerId);
      return player === undefined || player.cell === cell || !isOnGrid(cell)
        ? []
        : [{ from: player.cell, leaderId, playerId, to: cell }];
    }
  );
  return { moves, plans };
};

/** The cells more than one player goes to, although only one fits. */
export const crowdedCells = (
  moves: readonly TeamMove[]
): Map<number, number> => {
  const counts = new Map<number, number>();
  for (const { to } of moves) {
    counts.set(to, (counts.get(to) ?? 0) + 1);
  }
  return new Map([...counts].filter(([, count]) => count > 1));
};
