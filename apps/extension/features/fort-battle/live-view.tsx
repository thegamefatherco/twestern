import { Fact } from "@western/ui/components/fact";
import { useMemo } from "react";

import { Countdown } from "@/core/countdown";

import { TeamBar } from "../fort-team/team-bar.tsx";
import { useTeamOnMap } from "../fort-team/use-team.ts";
import { TableSection } from "./battle-layout.tsx";
import { Facts, SIDE_NAMES, SideBoxes, SideCard } from "./battle-parts.tsx";
import { playersBySide } from "./battle.ts";
import type { BattleSide, FortMap } from "./battle.ts";
import { DAMAGE_DEALT_COLUMN } from "./fighter-columns.tsx";
import { liveColumns } from "./live-columns.tsx";
import type { LivePlayer } from "./messages.ts";
import { PlayerTable } from "./player-table.tsx";
import { ReplayMap } from "./replay-map.tsx";
import type { BattleReplay } from "./replay.ts";
import { isStanding, livePlayerWarnings, summarize } from "./summary.ts";
import { useHighlight } from "./use-highlight.ts";
import { useReplay } from "./use-replay.ts";
import { useTowns } from "./use-towns.ts";

const isPassedOut = (player: LivePlayer): boolean => !isStanding(player);

const LiveSide = ({
  isOwn,
  players,
  side,
}: {
  isOwn: boolean;
  players: readonly LivePlayer[];
  side: BattleSide;
}) => {
  const standing = players.filter(isStanding);
  return (
    <SideCard
      playerCount={`${standing.length} of ${players.length} standing`}
      side={side}
      summary={summarize(standing)}
      title={isOwn ? `${SIDE_NAMES[side]} (you)` : SIDE_NAMES[side]}
    />
  );
};

/**
 * A battle in progress as of its last round, or a replay. Everything in it is about the round
 * that is shown.
 */
export const LiveView = ({
  map,
  nextRoundAt,
  ownId,
  replay,
  startRound,
}: {
  map: FortMap | null;
  /** Real time, in milliseconds; `null` for a battle that is over. */
  nextRoundAt: number | null;
  ownId: number | null;
  replay: BattleReplay;
  /** The round to begin with; the latest when left out. */
  startRound?: number;
}) => {
  const position = useReplay(replay, startRound);
  const highlight = useHighlight();
  const { pickedId, setRowId, tableIds, togglePicked } = highlight;
  const { battle, players } = position;
  const { countedFromRound, flagRounds, maxFlagRounds } = battle;
  const towns = useTowns(players);
  const columns = useMemo(() => liveColumns(map, towns), [map, towns]);
  const isLive = nextRoundAt !== null;
  const team = useTeamOnMap({
    hasStarted: true,
    isShown: isLive && position.isLatest,
    map,
    players,
    side: battle.ownSide,
  });
  const table = (
    <>
      {countedFromRound > 1 ? (
        <p className="text-muted-foreground text-xs">
          Hits and misses counted since round {countedFromRound}.
        </p>
      ) : null}
      <PlayerTable
        columns={columns}
        highlightedIds={tableIds}
        isFaded={isPassedOut}
        label="Players on both sides"
        onPick={togglePicked}
        onPoint={setRowId}
        pickedId={pickedId}
        players={players}
        sortedBy={DAMAGE_DEALT_COLUMN.id}
        warningsOf={livePlayerWarnings}
      />
    </>
  );
  return (
    <>
      <Facts>
        <Fact label="Round">{battle.round}</Fact>
        {isLive ? (
          <Fact label="Next round in">
            <Countdown endsAt={nextRoundAt} />
          </Fact>
        ) : null}
        {flagRounds === null ? null : (
          <Fact label="Flag held by attackers">
            {flagRounds}
            {maxFlagRounds === null ? null : ` of ${maxFlagRounds}`} rounds
          </Fact>
        )}
      </Facts>
      <SideBoxes>
        {playersBySide(players).map(({ players: ofSide, side }) => (
          <LiveSide
            isOwn={side === battle.ownSide}
            key={side}
            players={ofSide}
            side={side}
          />
        ))}
      </SideBoxes>
      {/* Only worth a warning while something can still be done about it. */}
      {/* {isLive && isLatest ? <Warnings warnings={liveWarnings(battle)} /> : null} */}
      {isLive && battle.ownSide !== null ? <TeamBar /> : null}
      {map === null ? (
        <TableSection>{table}</TableSection>
      ) : (
        <ReplayMap
          highlight={highlight}
          isLive={isLive}
          map={map}
          ownId={ownId}
          position={position}
          replay={replay}
          table={table}
          team={team}
        />
      )}
    </>
  );
};
