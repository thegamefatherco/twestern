import { useMemo } from "react";
import type { ReactNode } from "react";

import type { TeamOnMap } from "../fort-team/use-team.ts";
import { BATTLE_SIDES } from "./battle.ts";
import type { FortMap } from "./battle.ts";
import { FortLayout } from "./fort-layout.tsx";
import { placedShotsOf } from "./heat.ts";
import type { HeatSource } from "./heat.ts";
import { LIVE_DETAILS } from "./live-columns.tsx";
import { ReplayControls } from "./replay-controls.tsx";
import type { BattleReplay } from "./replay.ts";
import { actionsOf } from "./round-actions.ts";
import { isStanding, livePlayerWarnings } from "./summary.ts";
import { trackLog, trailOf } from "./track.ts";
import type { PlayerTrack } from "./track.ts";
import type { Highlight } from "./use-highlight.ts";
import type { ReplayPosition } from "./use-replay.ts";

/** A battle that started, at any of its recorded rounds: its map, with all that is next to it. */
export const ReplayMap = ({
  highlight,
  isLive,
  map,
  ownId,
  position,
  replay,
  table,
  team,
}: {
  /** Shared with the table. */
  highlight: Highlight;
  isLive: boolean;
  map: FortMap;
  ownId: number | null;
  position: ReplayPosition;
  replay: BattleReplay;
  /** The players, of the round or of the whole battle. */
  table: ReactNode;
  /** The next moves of the user's team; left out when there are none to show. */
  team?: TeamOnMap;
}) => {
  const { battle, index, moves, players, showRound } = position;
  const actions = useMemo(() => actionsOf(battle, moves), [battle, moves]);
  const standing = useMemo(() => players.filter(isStanding), [players]);
  // Going to another round only changes which of them count.
  const shots = useMemo(() => placedShotsOf(replay), [replay]);
  const heat = useMemo((): HeatSource => ({ index, shots }), [index, shots]);
  const { isTracking, pickedId } = highlight;
  const trackedId = isTracking ? pickedId : null;
  // Going to another round only changes the trail.
  const log = useMemo(
    () => (trackedId === null ? [] : trackLog(replay, trackedId)),
    [replay, trackedId]
  );
  const trail = useMemo(
    () => (trackedId === null ? [] : trailOf(replay, trackedId, index)),
    [index, replay, trackedId]
  );
  const track: PlayerTrack | null =
    trackedId === null ? null : { log, round: battle.round, showRound, trail };
  return (
    <FortLayout
      columns={LIVE_DETAILS}
      sides={BATTLE_SIDES}
      source={{
        actions,
        everyone: players,
        heat,
        highlight,
        map,
        moves,
        ownId,
        players: standing,
        team,
        track,
      }}
      table={table}
      timeline={
        <ReplayControls isLive={isLive} position={position} replay={replay} />
      }
      warningsOf={livePlayerWarnings}
    />
  );
};
