import { Fact } from "@western/ui/components/fact";

import { Countdown } from "@/core/countdown";

import {
  Facts,
  SIDE_NAMES,
  Section,
  SideCard,
  Warnings,
} from "./battle-parts.tsx";
import { BATTLE_SIDES, playersBySide } from "./battle.ts";
import type { BattleSide, FortMap } from "./battle.ts";
import {
  CLASS_COLUMN,
  DAMAGE_COLUMN,
  HEALTH_COLUMN,
  LEVEL_COLUMN,
  TOWN_COLUMN,
} from "./fighter-columns.tsx";
import { FortMapSection } from "./fort-map.tsx";
import type { LiveBattle, LivePlayer } from "./messages.ts";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import { livePlayerWarnings, liveWarnings, summarize } from "./summary.ts";

const COLUMNS: readonly PlayerColumn<LivePlayer>[] = [
  HEALTH_COLUMN,
  {
    id: "damage-dealt",
    label: "Damage dealt",
    value: ({ damageDealt }) => damageDealt,
    width: 130,
  },
  LEVEL_COLUMN,
  CLASS_COLUMN,
  DAMAGE_COLUMN,
  TOWN_COLUMN,
];

const isStanding = ({ health }: LivePlayer): boolean => health > 0;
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
      summary={summarize(standing)}
      title={isOwn ? `${SIDE_NAMES[side]} (you)` : SIDE_NAMES[side]}
    />
  );
};

/** A battle in progress, as of its last round. */
export const LiveView = ({
  battle,
  map,
  ownId,
}: {
  battle: LiveBattle;
  map: FortMap | null;
  ownId: number | null;
}) => {
  const sides = playersBySide(battle.players);
  return (
    <>
      <Facts>
        <Fact label="Round">{battle.round}</Fact>
        <Fact label="Next round in">
          <Countdown endsAt={battle.nextRoundAt} />
        </Fact>
        <Fact label="Flag held by attackers">
          {battle.flagRounds}
          {battle.maxFlagRounds === null
            ? null
            : ` of ${battle.maxFlagRounds}`}{" "}
          rounds
        </Fact>
      </Facts>
      <div className="flex flex-wrap gap-2">
        {sides.map(({ players, side }) => (
          <LiveSide
            isOwn={side === battle.ownSide}
            key={side}
            players={players}
            side={side}
          />
        ))}
      </div>
      <Warnings warnings={liveWarnings(battle)} />
      {map === null ? null : (
        <FortMapSection
          map={map}
          ownId={ownId}
          players={battle.players.filter(isStanding)}
          sides={BATTLE_SIDES}
        />
      )}
      {sides.map(({ players, side }) => (
        <Section key={side} title={SIDE_NAMES[side]}>
          <PlayerTable
            columns={COLUMNS}
            isFaded={isPassedOut}
            label={SIDE_NAMES[side]}
            players={players}
            warningsOf={livePlayerWarnings}
          />
        </Section>
      ))}
    </>
  );
};
