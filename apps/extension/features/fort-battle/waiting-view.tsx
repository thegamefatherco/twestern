import { Fact } from "@western/ui/components/fact";
import { useMemo } from "react";

import { Countdown } from "@/core/countdown";

import {
  Facts,
  MapAndTable,
  SIDE_NAMES,
  Section,
  SideCard,
  Warnings,
} from "./battle-parts.tsx";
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
  TOWN_COLUMN,
} from "./fighter-columns.tsx";
import { FortMapSection } from "./fort-map.tsx";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import type { BattleView } from "./state.ts";
import {
  summarize,
  waitingPlayerWarnings,
  waitingWarnings,
} from "./summary.ts";
import { useHighlight } from "./use-highlight.ts";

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

const columnsFor = (fort: MapPoint): PlayerColumn<WaitingPlayer>[] => [
  CLASS_COLUMN,
  HEALTH_COLUMN,
  {
    id: "distance",
    label: "Place",
    value: (player) => DISTANCE_TEXTS[distanceTo(fort, player)],
    width: 90,
  },
  LEVEL_COLUMN,
  {
    id: "rank",
    label: "Rank",
    render: ({ rank }) => RANK_NAMES[rank] ?? rank,
    value: ({ rank }) => rank,
    width: 100,
  },
  DAMAGE_COLUMN,
  TOWN_COLUMN,
];

const WaitingPlayers = ({
  map,
  ownId,
  view: { fort, ownSide, players },
}: {
  map: FortMap | null;
  ownId: number | null;
  view: WaitingBattle;
}) => {
  const highlight = useHighlight();
  const { pickedId, setRowId, tableIds } = highlight;
  // Every update brings a new `fort` object for the same place.
  const { x, y } = fort;
  const { columns, warningsOf } = useMemo(() => {
    const place = { x, y };
    return {
      columns: columnsFor(place),
      warningsOf: (player: WaitingPlayer) =>
        waitingPlayerWarnings(player, place),
    };
  }, [x, y]);
  const mapPlayers = useMemo(
    () => players.map((player) => ({ ...player, side: ownSide })),
    [ownSide, players]
  );
  return (
    <MapAndTable
      map={
        map === null ? null : (
          <FortMapSection
            columns={columns}
            everyone={mapPlayers}
            highlight={highlight}
            map={map}
            ownId={ownId}
            players={mapPlayers}
            sides={[ownSide]}
            warningsOf={warningsOf}
          />
        )
      }
      table={
        <Section title="Players">
          <PlayerTable
            columns={columns}
            highlightedIds={tableIds}
            label="Players on your side"
            onPoint={setRowId}
            pickedId={pickedId}
            players={players}
            warningsOf={warningsOf}
          />
        </Section>
      }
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
