import { useMemo, useState } from "react";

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

/** Which players the map and the table next to it point out to each other. */
export interface Highlight {
  /** What is under the pointer in the list of the round's actions. */
  action: RoundAction | null;
  /** By player, not by cell: the selection follows them from round to round. */
  pickedId: number | null;
  /** Who is under the pointer on the map. */
  pointedCell: OccupiedCell | null;
  /** Whose row in the table is under the pointer. */
  rowId: number | null;
  setAction: (action: RoundAction | null) => void;
  setPickedId: (playerId: number | null) => void;
  setPointedCell: (cell: OccupiedCell | null) => void;
  setRowId: (playerId: number | null) => void;
  /** The rows the table points out. */
  tableIds: readonly number[];
}

export const useHighlight = (): Highlight => {
  const [action, setAction] = useState<RoundAction | null>(null);
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [pointedCell, setPointedCell] = useState<OccupiedCell | null>(null);
  const [rowId, setRowId] = useState<number | null>(null);
  const tableIds = useMemo(
    () => idsOf(action, pointedCell, pickedId),
    [action, pickedId, pointedCell]
  );
  return {
    action,
    pickedId,
    pointedCell,
    rowId,
    setAction,
    setPickedId,
    setPointedCell,
    setRowId,
    tableIds,
  };
};
