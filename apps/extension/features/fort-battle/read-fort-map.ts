import type {
  FortBattleMapInfo,
  FortBattleWindow,
} from "@western/types/parent/window.d";

import type { FortMap } from "./battle.ts";

/** Copies a fort's grid out of the game's data, which has the same fields before and in a battle. */
export const readFortMap = (
  { cells: sectorOfCell, height, sectors, width }: FortBattleMapInfo,
  labelOf: FortBattleWindow["getSectorLabelText"]
): FortMap => {
  const cells = Array.from<number | string, string>(sectorOfCell, String);
  const labels: Record<string, string> = {};
  for (const id of new Set(cells)) {
    const sector = sectors[id];
    const label = sector === undefined ? false : labelOf(sector.sourceId);
    if (label !== false) {
      labels[id] = label;
    }
  }
  return { cells, height, labels, width };
};
