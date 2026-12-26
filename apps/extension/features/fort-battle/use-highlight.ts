import { useMemo, useState } from "react";

import type { OccupiedCell } from "./map-layout.ts";

const idsOf = (
  pointedCell: OccupiedCell | null,
  pickedId: number | null
): readonly number[] => {
  if (pointedCell !== null) {
    return pointedCell.players.map(({ id }) => id);
  }
  return pickedId === null ? [] : [pickedId];
};

/** Which players the map and the table next to it point out to each other. */
export interface Highlight {
  /** By player, not by cell: the selection follows them from round to round. */
  pickedId: number | null;
  /** Who is under the pointer on the map. */
  pointedCell: OccupiedCell | null;
  /** Whose row in the table is under the pointer. */
  rowId: number | null;
  setPickedId: (playerId: number | null) => void;
  setPointedCell: (cell: OccupiedCell | null) => void;
  setRowId: (playerId: number | null) => void;
  /** The rows the table points out. */
  tableIds: readonly number[];
}

export const useHighlight = (): Highlight => {
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [pointedCell, setPointedCell] = useState<OccupiedCell | null>(null);
  const [rowId, setRowId] = useState<number | null>(null);
  const tableIds = useMemo(
    () => idsOf(pointedCell, pickedId),
    [pickedId, pointedCell]
  );
  return {
    pickedId,
    pointedCell,
    rowId,
    setPickedId,
    setPointedCell,
    setRowId,
    tableIds,
  };
};
