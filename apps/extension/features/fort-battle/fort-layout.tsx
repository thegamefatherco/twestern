import type { ReactNode } from "react";

import { BattleLayout } from "./battle-layout.tsx";
import type { BattleSide } from "./battle.ts";
import { FortMapSection } from "./fort-map.tsx";
import { MapDetails } from "./map-details.tsx";
import type { MapPlayer } from "./map-layout.ts";
import type { PlayerWarning } from "./summary.ts";
import type { PlayerColumn } from "./table-columns.tsx";
import { useFortMap } from "./use-fort-map.ts";
import type { FortMapSource } from "./use-fort-map.ts";

/** A battle with a map: before it, during it and after it. */
export const FortLayout = <T extends MapPlayer>({
  columns,
  sides,
  source,
  table,
  timeline = null,
  warningsOf,
}: {
  /** Those of the table of the same players, for the details. */
  columns: readonly PlayerColumn<T>[];
  /** The sides the game tells about. */
  sides: readonly BattleSide[];
  source: FortMapSource<T>;
  table: ReactNode;
  timeline?: ReactNode;
  warningsOf: (player: T) => readonly PlayerWarning[];
}) => {
  const model = useFortMap(source);
  return (
    <BattleLayout
      highlight={source.highlight}
      parts={{
        details: (
          <MapDetails columns={columns} model={model} warningsOf={warningsOf} />
        ),
        detailsLabel: model.hasStarted ? "Actions" : "Details",
        map: <FortMapSection model={model} sides={sides} />,
        table,
        timeline,
      }}
    />
  );
};
