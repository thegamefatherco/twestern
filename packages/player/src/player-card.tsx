import { Badge } from "@western/ui/components/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@western/ui/components/card";
import { EmptyState } from "@western/ui/components/empty-state";
import { Fact } from "@western/ui/components/fact";
import { Gauge } from "@western/ui/components/gauge";
import { capitalize, formatNumber } from "@western/ui/lib/text";
import { UserRound } from "lucide-react";

import type { PlayerSnapshot } from "./snapshot-schema.ts";

const PlayerFact = ({ label, value }: { label: string; value: string }) => (
  <Fact label={label} valueClassName="truncate">
    {value}
  </Fact>
);

/** The current player at a glance. */
export const PlayerCard = ({ player }: { player: PlayerSnapshot | null }) => {
  if (player === null) {
    return (
      <EmptyState
        description="Open a world in The West, or reload its page if it is already open."
        icon={UserRound}
        title="No player yet"
      />
    );
  }
  const { experience, position } = player;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="truncate">{player.name}</CardTitle>
        <CardDescription>
          {[capitalize(player.characterClass), player.world]
            .filter((part) => part !== "")
            .join(" · ")}
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">Level {player.level}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row">
        <Gauge
          value={player.health.current}
          label="Health"
          max={player.health.max}
          className="w-full"
        />
        <Gauge
          value={player.energy.current}
          label="Energy"
          max={player.energy.max}
          className="w-full"
        />
        {experience === null ? (
          <p className="text-muted-foreground">Highest level reached</p>
        ) : (
          <Gauge
            value={experience.current}
            label="Experience"
            max={experience.max}
            className="w-full"
          />
        )}
      </CardContent>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4">
          <PlayerFact label="Cash" value={`$${formatNumber(player.cash)}`} />
          <PlayerFact label="Bank" value={`$${formatNumber(player.deposit)}`} />
          <PlayerFact label="Nuggets" value={formatNumber(player.nuggets)} />
          <PlayerFact label="Bonds" value={formatNumber(player.bonds)} />
          <PlayerFact
            label="Veteran points"
            value={formatNumber(player.veteranPoints)}
          />
          <PlayerFact
            label="Duel level"
            value={formatNumber(player.duelLevel)}
          />
          <PlayerFact label="Position" value={`${position.x}, ${position.y}`} />
          <PlayerFact
            label="Town"
            value={player.townId === null ? "None" : `#${player.townId}`}
          />
        </dl>
      </CardContent>
    </Card>
  );
};
