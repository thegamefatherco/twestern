import { useMemo } from "react";

import type { TeamOnMap } from "../fort-team/use-team.ts";
import type { BattleSide, FortMap } from "./battle.ts";
import type { HeatSource } from "./heat.ts";
import { focusOf } from "./map-focus.ts";
import type { MapFocus } from "./map-focus.ts";
import { cellOfPlayer, occupiedCells, sectorOwners } from "./map-layout.ts";
import type { MapPlayer, OccupiedCell } from "./map-layout.ts";
import type { Move } from "./replay.ts";
import type { RoundAction } from "./round-actions.ts";
import type { PlayerNames } from "./round-text.ts";
import type { PlayerTrack } from "./track.ts";
import type { Highlight } from "./use-highlight.ts";

/** Before a battle, nobody has moved or shot yet. */
const NO_ACTIONS: readonly RoundAction[] = [];
const NO_MOVES: readonly Move[] = [];

/** What there is to show on the map and in the details next to it. */
export interface FortMapSource<T extends MapPlayer> {
  /** What happened in the round. Left out before the battle. Keep the same array between renders. */
  actions?: readonly RoundAction[];
  /** Those the table can point at, including players who aren't on the map. Keep the same array between renders. */
  everyone: readonly T[];
  /** What the heatmap is made from. Left out before the battle. Keep the same object between renders. */
  heat?: HeatSource;
  /** Shared with the table of the same players. */
  highlight: Highlight;
  map: FortMap;
  /** Left out before the battle. Keep the same array between renders. */
  moves?: readonly Move[];
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
  /** Those to show; the ones without a place on the grid are left out. Keep the same array between renders. */
  players: readonly T[];
  /** The next moves of the user's team; left out when there are none to show. */
  team?: TeamOnMap;
  /** The whole battle of the player who is tracked; `null` for nobody. Left out before the battle. */
  track?: PlayerTrack | null;
}

export interface FortMapModel<T extends MapPlayer> extends FortMapSource<T> {
  /** Whom the details are about. Several when they share a cell, which only happens before the battle. */
  detailed: readonly T[];
  focus: MapFocus<T>;
  hasStarted: boolean;
  /** Whether everyone who doesn't stand out steps back. */
  isFaded: boolean;
  names: PlayerNames;
  occupied: OccupiedCell<T>[];
  /** The player whose row in the table is pointed at. */
  ofRow: T | undefined;
  owners: ReadonlyMap<string, BattleSide>;
  /** Whom the user is planning a move for. */
  planned: T | undefined;
  tracked: T | undefined;
}

/** Who and what stands out, for the map and for the details, wherever those are. */
export const useFortMap = <T extends MapPlayer>(
  source: FortMapSource<T>
): FortMapModel<T> => {
  const { actions, everyone, highlight, map, moves, ownId, players, track } =
    source;
  const canPlan = typeof source.team?.plan === "function";
  const { action, isPlanning, pickedId, pointedCell, rowId } = highlight;
  const occupied = useMemo(
    () => occupiedCells(map, players, ownId),
    [map, ownId, players]
  );
  const owners = useMemo(() => sectorOwners(map, players), [map, players]);
  const names = useMemo(
    (): PlayerNames =>
      new Map(everyone.map(({ id, name, side }) => [id, { name, side }])),
    [everyone]
  );

  const playerOf = (playerId: number | null): T | undefined =>
    everyone.find(({ id }) => id === playerId);
  const ofRow = playerOf(rowId);
  // Looked up again: the players may have moved since they were pointed at.
  const pointed = cellOfPlayer(occupied, pointedCell?.players[0].id ?? null);
  const pickedPlayer = playerOf(pickedId);
  const planned = canPlan && isPlanning ? pickedPlayer : undefined;
  const tracked = track ? pickedPlayer : undefined;
  // Whoever passed out has a row in the table, but no marker on the map.
  const shownPlayer = ofRow ?? (pointed ? undefined : pickedPlayer);
  const shown =
    shownPlayer === undefined
      ? pointed
      : cellOfPlayer(occupied, shownPlayer.id);

  // The details don't follow the action: the list would change under the pointer.
  const focus = focusOf({
    action,
    actions: actions ?? NO_ACTIONS,
    everyone,
    map,
    moves: moves ?? NO_MOVES,
    occupied,
    ownId,
    shown,
    trackedId: tracked?.id ?? null,
  });

  return {
    ...source,
    // Before the battle, several players can share the cell that was clicked.
    detailed:
      ofRow === undefined && shown !== undefined
        ? shown.players
        : [shownPlayer].filter((player) => player !== undefined),
    focus,
    hasStarted: moves !== undefined,
    // Among many markers, the one from the table or the list is hard to find.
    isFaded:
      focus.large.length > 0 &&
      (ofRow !== undefined || action !== null || tracked !== undefined),
    names,
    occupied,
    ofRow,
    owners,
    planned,
    tracked,
  };
};
