import { ScrollArea } from "@western/ui/components/scroll-area";
import { cn } from "@western/ui/lib/utils";

import { PlanButtons } from "../fort-team/planning.tsx";
import { nextMoveTexts } from "../fort-team/team-text.ts";
import { ActionList } from "./action-list.tsx";
import { ActionTable } from "./action-table.tsx";
import { sectorNameAt } from "./map-layout.ts";
import type { MapPlayer } from "./map-layout.ts";
import { PlayerDetails } from "./player-details.tsx";
import type { PlayerWarning } from "./summary.ts";
import type { PlayerColumn } from "./table-columns.tsx";
import { TrackButton, TrackLog } from "./tracking.tsx";
import type { FortMapModel } from "./use-fort-map.ts";

/** Whoever is pointed at or picked, or else everything that happened in the round. */
export const MapDetails = <T extends MapPlayer>({
  columns,
  model: {
    actions,
    detailed: players,
    highlight: {
      isPlanning,
      isTracking,
      pickedId,
      setAction,
      setIsPlanning,
      setIsTracking,
    },
    map,
    names,
    ownId,
    team,
    track,
  },
  warningsOf,
}: {
  columns: readonly PlayerColumn<T>[];
  model: FortMapModel<T>;
  warningsOf: (player: T) => readonly PlayerWarning[];
}) => {
  const [player] = players;
  const isEmpty = player === undefined;
  /** Only for the one who stays when the pointer goes to the button. */
  const showButtons = ({ health, id }: T) => {
    if (id !== pickedId) {
      return null;
    }
    const isTeammate = team?.plannable.has(id) === true && health > 0;
    return (
      <span className="flex flex-wrap gap-1.5">
        {isTeammate && team.plan !== null ? (
          <PlanButtons
            hasPlan={team.plans.some(({ playerId }) => playerId === id)}
            isPlanning={isPlanning}
            onChange={setIsPlanning}
            onRemove={() => {
              team.plan?.(id, null);
            }}
          />
        ) : null}
        {track === undefined ? null : (
          <TrackButton isTracking={isTracking} onChange={setIsTracking} />
        )}
      </span>
    );
  };
  const showPlayers = () => (
    <output className="flex shrink-0 flex-col gap-3">
      {isEmpty ? (
        <span className="text-muted-foreground">
          Point at a player on the map or in the table to see who it is. Click
          one to keep them here.
        </span>
      ) : (
        players.map((shown) => (
          <PlayerDetails
            action={showButtons(shown)}
            columns={columns}
            isOwn={shown.id === ownId}
            key={shown.id}
            notes={team === undefined ? [] : nextMoveTexts(map, team, shown.id)}
            player={shown}
            sector={sectorNameAt(map, shown.cell)}
            warnings={warningsOf(shown)}
          />
        ))
      )}
    </output>
  );
  return (
    // Below the map it is always as high, so that the table doesn't jump. Next to it, it gets all the room.
    <div
      className={cn(
        "flex min-h-0 flex-col gap-1.5 border p-2 text-xs group-data-[layout=wide]/layout:h-full",
        actions === undefined ? "h-44" : "h-96"
      )}
    >
      {actions === undefined ? (
        <ScrollArea className="min-h-0 flex-1">{showPlayers()}</ScrollArea>
      ) : (
        showPlayers()
      )}
      {/* None of these are in the output: a screen reader would read all of it after every round. */}
      {isEmpty || actions === undefined ? null : track &&
        player.id === pickedId ? (
        <TrackLog
          key={player.id}
          map={map}
          names={names}
          onPoint={setAction}
          playerId={player.id}
          track={track}
        />
      ) : (
        <ActionList
          actions={actions}
          map={map}
          names={names}
          onPoint={setAction}
          playerId={player.id}
        />
      )}
      {/* Only hidden, so that its filters are still there when the pointer leaves a player. */}
      {actions === undefined ? null : (
        <div className={cn("min-h-0 flex-1", !isEmpty && "hidden")}>
          <ActionTable
            actions={actions}
            map={map}
            names={names}
            onPoint={setAction}
          />
        </div>
      )}
    </div>
  );
};
