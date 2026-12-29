import { useEffect, useRef } from "react";
import type { KeyboardEvent, RefObject } from "react";

import type { TeamMoves } from "../fort-team/team-moves.ts";
import type { MapPoint } from "./battle.ts";
import { cellBeside } from "./map-layout.ts";
import type { MapPlayer } from "./map-layout.ts";
import type { FortMapModel } from "./use-fort-map.ts";

/** The arrow keys go from cell to cell. */
const CELL_STEPS: Readonly<Record<string, MapPoint>> = {
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
};

export interface Planning {
  /** The plan as it would be with a click; `null` until a cell is pointed at. */
  draft: TeamMoves | null;
  /** Goes on the map, which gets the keyboard once planning begins. */
  mapRef: RefObject<HTMLButtonElement | null>;
  onKey: (event: KeyboardEvent) => void;
  /** Plans a cell, or with `null` the one the keyboard is on. */
  planAt: (cell: number | null) => void;
}

/** Lets a leader pick a cell for a player; `null` while they don't. */
export const usePlanning = <T extends MapPlayer>(
  { highlight: { setIsPlanning }, map, ownId, planned, team }: FortMapModel<T>,
  pointedPlace: number | undefined,
  setPointedPlace: (cell: number) => void
): Planning | null => {
  const mapRef = useRef<HTMLButtonElement>(null);
  const isPlanning = planned !== undefined;
  useEffect(() => {
    // So that the arrow keys pick a cell right away.
    if (isPlanning) {
      mapRef.current?.focus();
    }
  }, [isPlanning]);
  if (planned === undefined) {
    return null;
  }

  const place = pointedPlace ?? planned.cell ?? 0;
  return {
    draft:
      pointedPlace === undefined
        ? null
        : {
            moves: [],
            plans: [
              {
                from: planned.cell,
                leaderId: ownId ?? planned.id,
                playerId: planned.id,
                to: pointedPlace,
              },
            ],
          },
    mapRef,
    onKey: (event) => {
      const step = CELL_STEPS[event.key];
      if (step !== undefined) {
        event.preventDefault();
        setPointedPlace(cellBeside(map, place, step));
      } else if (event.key === "Escape") {
        setIsPlanning(false);
      }
    },
    planAt: (cell) => {
      const to = cell ?? place;
      if (map.cells[to] !== undefined) {
        team?.plan?.(planned.id, to);
        setIsPlanning(false);
      }
    },
  };
};
