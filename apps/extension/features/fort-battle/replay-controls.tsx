import { CaretLeftIcon } from "@phosphor-icons/react/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
import { PauseIcon } from "@phosphor-icons/react/Pause";
import { PlayIcon } from "@phosphor-icons/react/Play";
import { Button } from "@western/ui/components/button";
import { Slider } from "@western/ui/components/slider";
import { useId } from "react";
import type { ReactNode } from "react";

import type { BattleReplay } from "./replay.ts";
import { RoundStrip } from "./round-strip.tsx";
import { gapsText, timelineOf } from "./timeline.ts";
import type { ReplayPosition } from "./use-replay.ts";

const IconButton = ({
  children,
  isDisabled = false,
  label,
  onClick,
}: {
  children: ReactNode;
  isDisabled?: boolean;
  label: string;
  onClick: () => void;
}) => (
  <Button
    aria-label={label}
    disabled={isDisabled}
    onClick={onClick}
    size="icon-sm"
    title={label}
    variant="ghost"
  >
    {children}
  </Button>
);

/** Goes through the rounds of a battle, and says which of them are missing. */
export const ReplayControls = ({
  isLive,
  position: {
    battle,
    isFirst,
    isLatest,
    isPlaying,
    showRound,
    step,
    togglePlaying,
  },
  replay,
}: {
  /** Whether the battle goes on, with new rounds coming in. */
  isLive: boolean;
  position: ReplayPosition;
  replay: BattleReplay;
}) => {
  const labelId = useId();
  const lastRound = replay.rounds.at(-1)?.round ?? battle.round;
  const spans = timelineOf(replay);
  const hasGaps = spans.some(({ coverage }) => coverage !== "complete");
  const gaps = gapsText(replay, isLive);
  const hasRounds = replay.rounds.length > 1;
  if (!hasRounds && gaps === "") {
    return null;
  }
  return (
    <div className="flex flex-col gap-1.5 border p-2 text-xs">
      {hasRounds ? (
        <>
          <div className="flex items-center gap-1">
            <IconButton
              isDisabled={isFirst}
              label="Previous round"
              onClick={() => {
                step(-1);
              }}
            >
              <CaretLeftIcon aria-hidden weight="bold" />
            </IconButton>
            <IconButton
              label={isPlaying ? "Pause" : "Play"}
              onClick={togglePlaying}
            >
              {isPlaying ? (
                <PauseIcon aria-hidden weight="fill" />
              ) : (
                <PlayIcon aria-hidden weight="fill" />
              )}
            </IconButton>
            <IconButton
              isDisabled={isLatest}
              label="Next round"
              onClick={() => {
                step(1);
              }}
            >
              <CaretRightIcon aria-hidden weight="bold" />
            </IconButton>
            <span className="tabular-nums" id={labelId}>
              Round {battle.round} of {lastRound}
            </span>
            {isLive && !isLatest ? (
              <Button
                className="ml-auto"
                onClick={() => {
                  showRound(lastRound);
                }}
                size="sm"
                variant="outline"
              >
                Back to live
              </Button>
            ) : null}
          </div>
          <Slider
            aria-labelledby={labelId}
            max={lastRound}
            min={spans[0]?.first ?? 0}
            onValueChange={(value) => {
              const [next] = [value].flat();
              if (next !== undefined) {
                showRound(next);
              }
            }}
            value={[battle.round]}
          />
        </>
      ) : null}
      {hasGaps ? <RoundStrip spans={spans} /> : null}
      {gaps === "" ? null : (
        <p className="text-muted-foreground tabular-nums">{gaps}</p>
      )}
    </div>
  );
};
