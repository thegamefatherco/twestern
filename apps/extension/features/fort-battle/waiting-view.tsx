import { Fact } from "@western/ui/components/fact";
import { useMemo } from "react";

import { Countdown } from "@/core/countdown";

import {
  Facts,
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
  HEALTH_COLUMN,
  {
    id: "distance",
    label: "Place",
    value: (player) => DISTANCE_TEXTS[distanceTo(fort, player)],
    width: 110,
  },
  LEVEL_COLUMN,
  CLASS_COLUMN,
  {
    id: "rank",
    label: "Rank",
    render: ({ rank }) => RANK_NAMES[rank] ?? rank,
    value: ({ rank }) => rank,
    width: 120,
  },
  DAMAGE_COLUMN,
  TOWN_COLUMN,
];

const WaitingPlayers = ({
  fort: { x, y },
  players,
}: Pick<Extract<BattleView, { stage: "waiting" }>, "fort" | "players">) => {
  // Every update brings a new `fort` object for the same place.
  const { columns, warningsOf } = useMemo(() => {
    const fort = { x, y };
    return {
      columns: columnsFor(fort),
      warningsOf: (player: WaitingPlayer) =>
        waitingPlayerWarnings(player, fort),
    };
  }, [x, y]);
  return (
    <PlayerTable
      columns={columns}
      label="Players on your side"
      players={players}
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
  view: Extract<BattleView, { stage: "waiting" }>;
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
      summary={summarize(view.players)}
      title={`Your side: ${SIDE_NAMES[view.ownSide]}`}
    />
    <Warnings warnings={waitingWarnings(view.players, view.fort)} />
    {map === null ? null : (
      <FortMapSection
        map={map}
        ownId={ownId}
        players={view.players.map((player) => ({
          ...player,
          side: view.ownSide,
        }))}
        sides={[view.ownSide]}
      />
    )}
    <Section title="Players">
      <WaitingPlayers fort={view.fort} players={view.players} />
    </Section>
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
