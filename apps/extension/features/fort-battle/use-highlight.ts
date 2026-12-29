import { useCallback, useMemo, useState } from "react";

import type { OccupiedCell } from "./map-layout.ts";
import { playerIdsOf } from "./round-actions.ts";
import type { RoundAction } from "./round-actions.ts";

const idsOf = (
  action: RoundAction | null,
  pointedCell: OccupiedCell | null,
  pickedId: number | null
): readonly number[] => {
  if (action !== null) {
    return playerIdsOf(action);
  }
  if (pointedCell !== null) {
    return pointedCell.players.map(({ id }) => id);
  }
  return pickedId === null ? [] : [pickedId];
};

/** What is open next to the map: the actions or a player's details, or the table. */
export type SideTab = "details" | "players";

/** Which players the map and the table next to it point out to each other. */
export interface Highlight {
  /** What is under the pointer in the list of the round's actions. */
  action: RoundAction | null;
  /** Whether the map and the list are about the whole battle of the picked player. */
  isTracking: boolean;
  /** Whether the next click on the map says where the picked player should go. */
  isPlanning: boolean;
  /**
   * Picks a player on the map and opens their details, or lets go with `null`. While tracking, that
   * only goes from one player to another: a stray click shouldn't end it.
   */
  pickOnMap: (playerId: number | null) => void;
  /** By player, not by cell: the selection follows them from round to round. */
  pickedId: number | null;
  /** Who is under the pointer on the map. */
  pointedCell: OccupiedCell | null;
  /** Whose row in the table is under the pointer. */
  rowId: number | null;
  setAction: (action: RoundAction | null) => void;
  setIsPlanning: (isPlanning: boolean) => void;
  setIsTracking: (isTracking: boolean) => void;
  setPointedCell: (cell: OccupiedCell | null) => void;
  setRowId: (playerId: number | null) => void;
  setTab: (tab: SideTab) => void;
  tab: SideTab;
  /** The rows the table points out. */
  tableIds: readonly number[];
  /** Picks a player in the table, or lets go of the one already picked. */
  togglePicked: (playerId: number) => void;
}

export const useHighlight = (): Highlight => {
  const [action, setAction] = useState<RoundAction | null>(null);
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [pointedCell, setPointedCell] = useState<OccupiedCell | null>(null);
  const [rowId, setRowId] = useState<number | null>(null);
  const togglePicked = useCallback(
    (playerId: number): void => {
      // A plan is for the player it was begun for.
      setIsPlanning(false);
      setPickedId((current) =>
        current === playerId && !isTracking ? null : playerId
      );
    },
    [isTracking]
  );
  const [tab, setTab] = useState<SideTab>("details");
  const pickOnMap = useCallback(
    (playerId: number | null): void => {
      setIsPlanning(false);
      if (playerId !== null) {
        setPickedId(playerId);
        setTab("details");
      } else if (!isTracking) {
        setPickedId(null);
      }
    },
    [isTracking]
  );
  const tableIds = useMemo(
    () => idsOf(action, pointedCell, pickedId),
    [action, pickedId, pointedCell]
  );
  return {
    action,
    isPlanning,
    isTracking,
    pickOnMap,
    pickedId,
    pointedCell,
    rowId,
    setAction,
    setIsPlanning,
    setIsTracking,
    setPointedCell,
    setRowId,
    setTab,
    tab,
    tableIds,
    togglePicked,
  };
};
