import { CrosshairSimpleIcon } from "@phosphor-icons/react/CrosshairSimple";
import { XIcon } from "@phosphor-icons/react/X";
import { Button } from "@western/ui/components/button";
import { VirtualList } from "@western/ui/components/virtual-list";
import { cn } from "@western/ui/lib/utils";
import { useEffect, useState } from "react";

import { ActionText } from "./action-list.tsx";
import type { FortMap } from "./battle.ts";
import type { MapPlayer } from "./map-layout.ts";
import { SIDE_CLASSES } from "./map-marker.tsx";
import type { RoundAction } from "./round-actions.ts";
import type { PlayerNames } from "./round-text.ts";
import type { PlayerTrack, TrackedRound } from "./track.ts";

/** Starts to track a player, or stops. */
export const TrackButton = ({
  isTracking,
  onChange,
}: {
  isTracking: boolean;
  onChange: (isTracking: boolean) => void;
}) => (
  <Button
    onClick={() => {
      onChange(!isTracking);
    }}
    size="xs"
    title={isTracking ? undefined : "Show their way and shots, round by round"}
    variant="outline"
  >
    <CrosshairSimpleIcon aria-hidden weight="bold" />
    {isTracking ? "Stop tracking" : "Track"}
  </Button>
);

/** Who is tracked, also while the details are about someone else. */
export const TrackingBar = ({
  onStop,
  player: { name, side },
}: {
  onStop: () => void;
  player: Pick<MapPlayer, "name" | "side">;
}) => (
  <p className="flex min-w-0 items-center gap-1 text-xs">
    <span className="truncate">
      Tracking{" "}
      <span className={cn("font-medium", SIDE_CLASSES[side])}>{name}</span>
    </span>
    <Button
      aria-label="Stop tracking"
      onClick={onStop}
      size="icon-xs"
      title="Stop tracking"
      variant="ghost"
    >
      <XIcon aria-hidden weight="bold" />
    </Button>
  </p>
);

/** Pixels: a round with two actions, which is about the average. */
const ROUND_HEIGHT = 48;
const keyOf = ({ round }: TrackedRound): number => round;

/** The whole battle of one player. Clicking a line goes to its round. */
export const TrackLog = ({
  map,
  names,
  onPoint,
  playerId,
  track: { log, round, showRound },
}: {
  map: FortMap;
  names: PlayerNames;
  /** Called with the action to point out on the map, and with `null` after. */
  onPoint: (action: RoundAction | null) => void;
  playerId: number;
  track: PlayerTrack;
}) => {
  const [hovered, setHovered] = useState<{
    action: RoundAction;
    round: number;
  } | null>(null);
  // The map only has everyone where they were in the round that is shown.
  const pointed = hovered?.round === round ? hovered.action : null;
  /** Nothing may have happened to them in the round that is shown. */
  const nearest = log.findLastIndex((entry) => entry.round <= round);

  useEffect(() => {
    onPoint(pointed);
    return () => {
      onPoint(null);
    };
  }, [onPoint, pointed]);

  return log.length === 0 ? (
    <p className="text-muted-foreground">
      Nothing is known about them in the recorded rounds.
    </p>
  ) : (
    <VirtualList
      className="min-h-0 flex-1 border-t"
      estimatedSize={ROUND_HEIGHT}
      getItemProps={({ round: number }) => ({
        "aria-current": number === round ? "true" : undefined,
        className: cn(
          "flex gap-2 border-l-2 border-transparent py-0.5 pl-1",
          number === round && "border-foreground bg-muted/60"
        ),
      })}
      getKey={keyOf}
      items={log}
      label="Their whole battle"
      onPointerLeave={() => {
        setHovered(null);
      }}
      renderItem={({ actions, round: number }) => (
        <>
          <span className="text-muted-foreground w-16 shrink-0 py-0.5 tabular-nums">
            Round {number}
          </span>
          <ul className="min-w-0 flex-1">
            {actions.map((action, index) => {
              const point = () => {
                setHovered({ action, round: number });
              };
              return (
                // oxlint-disable-next-line react/no-array-index-key -- An action is its place in the round.
                <li key={index}>
                  <button
                    className="hover:bg-muted focus-visible:ring-ring w-full px-1 py-0.5 text-left outline-none focus-visible:ring-1"
                    onBlur={() => {
                      setHovered(null);
                    }}
                    onClick={() => {
                      showRound(number);
                      point();
                    }}
                    onFocus={point}
                    onPointerEnter={point}
                    type="button"
                  >
                    <ActionText
                      action={action}
                      map={map}
                      names={names}
                      playerId={playerId}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      scrollToIndex={nearest}
    />
  );
};
