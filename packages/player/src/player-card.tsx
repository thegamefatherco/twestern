import { Badge } from "@western/ui/components/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@western/ui/components/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@western/ui/components/empty";
import { Progress, ProgressLabel } from "@western/ui/components/progress";
import { cn } from "@western/ui/lib/utils";
import { UserRound } from "lucide-react";
import type { ComponentProps } from "react";

import type { PlayerSnapshot } from "./snapshot-schema.ts";

const NUMBER = new Intl.NumberFormat("en");
const PERCENT = 100;

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

export type GaugeProps = ComponentProps<typeof Progress> & {
  label: string;
  max: number;
};

const Gauge = ({ label, max, value, className, ...props }: GaugeProps) => {
  const share = max > 0 ? Math.min((value ?? 0) / max, 1) : 0;
  const text = `${NUMBER.format(value ?? 0)} / ${NUMBER.format(max)}`;
  return (
    <Progress
      {...props}
      className={cn("gap-x-3 gap-y-1.5", className)}
      getAriaValueText={() => text}
      value={share * PERCENT}
    >
      <ProgressLabel>{label}</ProgressLabel>
      <span
        aria-hidden
        className="text-muted-foreground ml-auto text-xs tabular-nums"
      >
        {text}
      </span>
    </Progress>
  );
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex min-w-0 flex-col">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="truncate text-sm font-medium tabular-nums">{value}</dd>
  </div>
);

const NoPlayer = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <UserRound aria-hidden />
      </EmptyMedia>
      <EmptyTitle>No player yet</EmptyTitle>
      <EmptyDescription>
        Open a world in The West, or reload its page if it is already open.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
);

/** The current player at a glance. */
export const PlayerCard = ({ player }: { player: PlayerSnapshot | null }) => {
  if (player === null) {
    return <NoPlayer />;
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
          <Fact label="Cash" value={`$${NUMBER.format(player.cash)}`} />
          <Fact label="Bank" value={`$${NUMBER.format(player.deposit)}`} />
          <Fact label="Nuggets" value={NUMBER.format(player.nuggets)} />
          <Fact label="Bonds" value={NUMBER.format(player.bonds)} />
          <Fact
            label="Veteran points"
            value={NUMBER.format(player.veteranPoints)}
          />
          <Fact label="Duel level" value={NUMBER.format(player.duelLevel)} />
          <Fact label="Position" value={`${position.x}, ${position.y}`} />
          <Fact
            label="Town"
            value={player.townId === null ? "None" : `#${player.townId}`}
          />
        </dl>
      </CardContent>
    </Card>
  );
};
