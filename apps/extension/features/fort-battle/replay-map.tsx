import { useMemo } from "react";

import { BATTLE_SIDES } from "./battle.ts";
import type { FortMap } from "./battle.ts";
import { FortMapSection } from "./fort-map.tsx";
import { LIVE_COLUMNS } from "./live-columns.tsx";
import { ReplayControls } from "./replay-controls.tsx";
import type { BattleReplay } from "./replay.ts";
import { actionsOf } from "./round-actions.ts";
import { isStanding, livePlayerWarnings } from "./summary.ts";
import type { Highlight } from "./use-highlight.ts";
import type { ReplayPosition } from "./use-replay.ts";

/** The map of a battle that started, at any of its recorded rounds. */
export const ReplayMap = ({
  highlight,
  isLive,
  map,
  ownId,
  position,
  replay,
}: {
  /** Shared with the table of the same players. */
  highlight: Highlight;
  isLive: boolean;
  map: FortMap;
  ownId: number | null;
  position: ReplayPosition;
  replay: BattleReplay;
}) => {
  const { battle, moves } = position;
  const { players } = battle;
  const actions = useMemo(() => actionsOf(battle, moves), [battle, moves]);
  const standing = useMemo(() => players.filter(isStanding), [players]);
  return (
    <FortMapSection
      actions={actions}
      columns={LIVE_COLUMNS}
      controls={
        <ReplayControls isLive={isLive} position={position} replay={replay} />
      }
      everyone={players}
      highlight={highlight}
      map={map}
      moves={moves}
      ownId={ownId}
      players={standing}
      sides={BATTLE_SIDES}
      warningsOf={livePlayerWarnings}
    />
  );
};
