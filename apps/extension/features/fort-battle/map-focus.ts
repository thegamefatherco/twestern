/** What stands out on the map, and what happened to it. */
import type { FortMap } from "./battle.ts";
import { cellOfPlayer, occupiedCells } from "./map-layout.ts";
import type { MapPlayer, OccupiedCell } from "./map-layout.ts";
import type { Move } from "./replay.ts";
import { actionsAbout, playerIdsOf } from "./round-actions.ts";
import type { RoundAction, ShotAction } from "./round-actions.ts";

const NO_ACTIONS: readonly RoundAction[] = [];

/** A shot with the players as they are after the round. */
interface FocusedShot<T extends MapPlayer> {
  action: ShotAction;
  shooter: T & { cell: number };
  target: T & { cell: number };
}

export interface MapFocus<T extends MapPlayer> {
  /** Those who shot at the tracked player or were shot by them. They don't fade, but don't grow. */
  involved: readonly OccupiedCell<T>[];
  /** Those whose markers grow. */
  large: readonly OccupiedCell<T>[];
  moves: readonly Move[];
  shots: readonly FocusedShot<T>[];
}

const hasCell = <T extends MapPlayer>(
  player: T | undefined
): player is T & { cell: number } => typeof player?.cell === "number";

/**
 * An action that is pointed at comes first. Without one, it is about the tracked player, with
 * their shots, and whoever is pointed at or picked.
 */
export const focusOf = <T extends MapPlayer>({
  action,
  actions,
  everyone,
  map,
  moves,
  occupied,
  ownId,
  shown,
  trackedId,
}: {
  action: RoundAction | null;
  /** Those of the round. */
  actions: readonly RoundAction[];
  /** Including those who passed out. */
  everyone: readonly T[];
  map: Pick<FortMap, "cells">;
  moves: readonly Move[];
  occupied: readonly OccupiedCell<T>[];
  ownId: number | null;
  /** The cell that is pointed at or picked. */
  shown: OccupiedCell<T> | undefined;
  trackedId: number | null;
}): MapFocus<T> => {
  /** Where players are; for those who passed out, where they fell. */
  const entriesOf = (playerIds: readonly number[]): OccupiedCell<T>[] =>
    [...new Set(playerIds)]
      .flatMap((playerId) => {
        const entry = cellOfPlayer(occupied, playerId);
        return entry === undefined
          ? occupiedCells(
              map,
              everyone.filter(({ id }) => id === playerId),
              ownId
            )
          : [entry];
      })
      // Someone may have moved to the cell of whoever passed out, and goes on top.
      .toSorted((a, b) => a.players[0].health - b.players[0].health);
  const shotsAmong = (among: readonly RoundAction[]): FocusedShot<T>[] =>
    among.flatMap((entry) => {
      if (entry.type !== "shot") {
        return [];
      }
      const shooter = everyone.find(({ id }) => id === entry.shooterId);
      const target = everyone.find(({ id }) => id === entry.targetId);
      return hasCell(shooter) && hasCell(target)
        ? [{ action: entry, shooter, target }]
        : [];
    });

  if (action !== null) {
    return {
      involved: [],
      large: entriesOf(playerIdsOf(action)),
      moves: action.type === "move" ? [action.move] : [],
      shots: shotsAmong([action]),
    };
  }
  const about =
    trackedId === null ? NO_ACTIONS : actionsAbout(actions, trackedId);
  const tracked = trackedId === null ? [] : entriesOf([trackedId]);
  const isShownTracked = shown?.players.some(({ id }) => id === trackedId);
  const large =
    shown === undefined || isShownTracked ? tracked : [...tracked, shown];
  const largeIds = new Set(
    large.flatMap(({ players }) => players.map(({ id }) => id))
  );
  return {
    involved: entriesOf(about.flatMap(playerIdsOf)).filter(
      ({ players: [player] }) => !largeIds.has(player.id)
    ),
    large,
    moves: moves.filter(({ playerId }) => largeIds.has(playerId)),
    shots: shotsAmong(about),
  };
};
