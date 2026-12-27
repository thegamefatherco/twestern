import type { ReactNode } from "react";

import { ShortNumber } from "./battle-parts.tsx";
import type { FortMap } from "./battle.ts";
import { cellHeatOf, hottestCell } from "./heat.ts";
import type { HeatMeasure } from "./heat.ts";
import { MAX_HEAT_OPACITY } from "./map-layers.tsx";
import { sectorNameAt } from "./map-layout.ts";

/** What the numbers count. */
const UNITS: Readonly<Record<HeatMeasure, string>> = {
  dealt: "damage dealt",
  taken: "damage taken",
  targeted: "shots",
};

/** The exact numbers of a cell: nobody can read those from a color. */
const CellNumbers = ({
  cell,
  children,
  map,
  totals,
}: {
  cell: number;
  /** What comes before the numbers. */
  children: ReactNode;
  map: FortMap;
  totals: readonly number[];
}) => {
  const { sectorTotal, total } = cellHeatOf(map, totals, cell);
  return (
    <span className="tabular-nums">
      {children} <ShortNumber value={total} /> in the cell,{" "}
      <ShortNumber value={sectorTotal} /> in{" "}
      {sectorNameAt(map, cell) ?? "the sector"}
    </span>
  );
};

/** What the colors of the heatmap mean, with the numbers of the cell under the pointer. */
export const HeatLegend = ({
  cell,
  map,
  measure,
  totals,
}: {
  /** The one under the pointer. */
  cell: number | undefined;
  map: FortMap;
  measure: HeatMeasure;
  totals: readonly number[];
}) => {
  const hottest = hottestCell(totals);
  return (
    <div className="text-muted-foreground flex min-h-4 flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      {hottest === undefined ? (
        <span>Nothing to show in these rounds.</span>
      ) : (
        <>
          <span className="flex items-center gap-1.5">
            Less
            <span
              aria-hidden
              className="to-heat h-2 w-16 border bg-linear-to-r from-transparent"
              style={{ opacity: MAX_HEAT_OPACITY }}
            />
            More {UNITS[measure]}
          </span>
          <CellNumbers cell={cell ?? hottest} map={map} totals={totals}>
            {cell === undefined ? "Most:" : "Here:"}
          </CellNumbers>
        </>
      )}
    </div>
  );
};
