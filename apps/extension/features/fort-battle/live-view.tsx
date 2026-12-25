import { Countdown } from "@/core/countdown";

import {
  CLASS_FILTER,
  Fact,
  Facts,
  PlayerHealth,
  SIDE_NAMES,
  Section,
  SideCard,
  Warnings,
  capitalize,
} from "./battle-parts.tsx";
import { battleSideSchema } from "./messages.ts";
import type { BattleSide, LiveBattle, LivePlayer } from "./messages.ts";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import { livePlayerWarnings, liveWarnings, summarize } from "./summary.ts";

const COLUMNS: readonly PlayerColumn<LivePlayer>[] = [
  {
    id: "health",
    label: "Health",
    render: ({ health, maxHealth }) => (
      <PlayerHealth health={health} maxHealth={maxHealth} />
    ),
    value: ({ health }) => health,
    width: 140,
  },
  {
    id: "damage-dealt",
    label: "Damage dealt",
    value: ({ damageDealt }) => damageDealt,
    width: 130,
  },
  { id: "level", label: "Level", value: ({ level }) => level, width: 80 },
  {
    filter: CLASS_FILTER,
    id: "class",
    label: "Class",
    render: ({ characterClass }) => capitalize(characterClass),
    value: ({ characterClass }) => characterClass,
    width: 120,
  },
  {
    id: "damage",
    label: "Weapon damage",
    render: ({ damage }) => `${damage.min}–${damage.max}`,
    value: ({ damage }) => damage.max,
    width: 140,
  },
  { id: "town", label: "Town", value: ({ town }) => town, width: 140 },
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
export const LiveView = ({ battle }: { battle: LiveBattle }) => {
  const sides = battleSideSchema.options.map((side) => ({
    players: battle.players.filter((player) => player.side === side),
    side,
  }));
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
