import { Fact } from "@western/ui/components/fact";
import { useMemo } from "react";

import { Countdown } from "@/core/countdown";

import { TeamBar } from "../fort-team/team-bar.tsx";
import { withSharedStarts } from "../fort-team/team-moves.ts";
import { useTeamMembers, useTeamOnMap } from "../fort-team/use-team.ts";
import { TableSection } from "./battle-layout.tsx";
import { Facts, SIDE_NAMES, SideCard } from "./battle-parts.tsx";
import { distanceTo } from "./battle.ts";
import type {
  FortDistance,
  FortMap,
  MapPoint,
  WaitingPlayer,
} from "./battle.ts";
import {
  CLASS_COLUMN,
  DAMAGE_COLUMN,
  HEALTH_COLUMN,
  LEVEL_COLUMN,
  sectorColumn,
  townColumn,
} from "./fighter-columns.tsx";
import { FortLayout } from "./fort-layout.tsx";
import { PlayerTable } from "./player-table.tsx";
import type { BattleView } from "./state.ts";
import { summarize, waitingPlayerWarnings } from "./summary.ts";
import type { PlayerColumn } from "./table-columns.tsx";
import { useHighlight } from "./use-highlight.ts";
import { useTowns } from "./use-towns.ts";

type WaitingBattle = Extract<BattleView, { stage: "waiting" }>;

const DISTANCE_TEXTS: Readonly<Record<FortDistance, string>> = {
  at: "At the fort",
  away: "Away",
  near: "Near",
};

const RANK_NAMES: Readonly<Record<string, string>> = {
  "-1": "Reservist",
  "-2": "Traitor",
  0: "Recruit",
  1: "Private",
  2: "Sergeant",
  3: "Captain",
  4: "Major general",
  5: "General",
};

const toOptions = (names: readonly string[]) =>
  names.map((name) => ({ label: name, value: name }));

const rankName = (rank: number): string => RANK_NAMES[rank] ?? String(rank);

const columnsFor = (
  fort: MapPoint,
  map: FortMap | null,
  towns: readonly string[]
): PlayerColumn<WaitingPlayer>[] => [
  CLASS_COLUMN,
  HEALTH_COLUMN,
  {
    filter: {
      options: toOptions(Object.values(DISTANCE_TEXTS)),
      variant: "select",
    },
    group: "player",
    id: "distance",
    label: "Place",
    value: (player) => DISTANCE_TEXTS[distanceTo(fort, player)],
    width: 90,
  },
  ...(map === null ? [] : [sectorColumn(map)]),
  LEVEL_COLUMN,
  {
    // By the number: that is what the column sorts by.
    filter: {
      isSecondary: true,
      options: Object.keys(RANK_NAMES)
        .toSorted((a, b) => Number(b) - Number(a))
        .map((value) => ({ label: rankName(Number(value)), value })),
      variant: "select",
    },
    group: "player",
    id: "rank",
    label: "Rank",
    render: ({ rank }) => rankName(rank),
    value: ({ rank }) => rank,
    width: 100,
  },
  DAMAGE_COLUMN,
  townColumn(towns),
];

const WaitingPlayers = ({
  map,
  ownId,
  view: { fort, ownSide, players: joined },
}: {
  map: FortMap | null;
  ownId: number | null;
  view: WaitingBattle;
}) => {
  const highlight = useHighlight();
  const { pickedId, setRowId, tableIds, togglePicked } = highlight;
  // Every update brings a new `fort` object for the same place.
  const { x, y } = fort;
  const members = useTeamMembers();
  const players = useMemo(
    () => withSharedStarts(joined, members),
    [joined, members]
  );
  const towns = useTowns(players);
  const { columns, warningsOf } = useMemo(() => {
    const place = { x, y };
    return {
      columns: columnsFor(place, map, towns),
      warningsOf: (player: WaitingPlayer) =>
        waitingPlayerWarnings(player, place),
    };
  }, [map, towns, x, y]);
  const mapPlayers = useMemo(
    () => players.map((player) => ({ ...player, side: ownSide })),
    [ownSide, players]
  );
  const team = useTeamOnMap({
    hasStarted: false,
    isShown: true,
    map,
    players: mapPlayers,
    side: ownSide,
  });
  const table = (
    <PlayerTable
      columns={columns}
      highlightedIds={tableIds}
      label="Players on your side"
      onPick={togglePicked}
      onPoint={setRowId}
      pickedId={pickedId}
      players={players}
      warningsOf={warningsOf}
    />
  );
  return map === null ? (
    <TableSection>{table}</TableSection>
  ) : (
    <FortLayout
      columns={columns}
      sides={[ownSide]}
      source={{
        everyone: mapPlayers,
        highlight,
        map,
        ownId,
        players: mapPlayers,
        team,
      }}
      table={table}
      warningsOf={warningsOf}
    />
  );
};

/** A battle the player joined, before it starts. The game only sends the player's own side. */
export const WaitingView = ({
  map,
  ownId,
  view,
}: {
  map: FortMap | null;
  ownId: number | null;
  view: WaitingBattle;
}) => (
  <>
    <Facts>
      <Fact label="Starts in">
        <Countdown endsAt={view.startsAt} />
      </Fact>
    </Facts>
    <SideCard
      // More players can sign up than there are places.
      playerCount={`${view.players.length} for ${view.limits[view.ownSide]} places`}
      side={view.ownSide}
      summary={summarize(view.players)}
      title={`Your side: ${SIDE_NAMES[view.ownSide]}`}
    />
    {/* <Warnings warnings={waitingWarnings(view.players, view.fort)} /> */}
    <TeamBar />
    <WaitingPlayers map={map} ownId={ownId} view={view} />
  </>
);

/** A battle the player can still join. The game doesn't say who else did. */
export const OpenView = ({
  view,
}: {
  view: Extract<BattleView, { stage: "open" }>;
}) => (
  <>
    <Facts>
      <Fact label="Starts in">
        <Countdown endsAt={view.startsAt} />
      </Fact>
      <Fact label="Player limit">
        {view.limits.attack} against {view.limits.defense}
      </Fact>
      <Fact label="Attacking towns">{view.towns.attack}</Fact>
      <Fact label="Defending towns">{view.towns.defense}</Fact>
    </Facts>
    <p className="text-muted-foreground text-xs">
      Join the battle in the game to see the players on your side.
    </p>
  </>
);
