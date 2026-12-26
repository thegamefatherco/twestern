import { CaretLeftIcon } from "@phosphor-icons/react/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/CaretRight";
import { PauseIcon } from "@phosphor-icons/react/Pause";
import { PlayIcon } from "@phosphor-icons/react/Play";
import { Button } from "@western/ui/components/button";
import { Slider } from "@western/ui/components/slider";
import { useId } from "react";

import type { ReplayPosition } from "./use-replay.ts";

/** Goes through the recorded rounds. Nothing while there is only one. */
export const ReplayControls = ({
  isLive,
  lastRound,
  position: {
    battle,
    index,
    isLatest,
    isPlaying,
    lastIndex,
    show,
    togglePlaying,
  },
}: {
  /** Whether the battle goes on, with new rounds coming in. */
  isLive: boolean;
  /** The number of the last recorded round. */
  lastRound: number;
  position: ReplayPosition;
}) => {
  const labelId = useId();
  if (lastIndex === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-1.5 border p-2">
      <div className="flex items-center gap-1">
        <Button
          aria-label="Previous round"
          disabled={index === 0}
          onClick={() => {
            show(index - 1);
          }}
          size="icon-sm"
          title="Previous round"
          variant="ghost"
        >
          <CaretLeftIcon aria-hidden weight="bold" />
        </Button>
        <Button
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={togglePlaying}
          size="icon-sm"
          title={isPlaying ? "Pause" : "Play"}
          variant="ghost"
        >
          {isPlaying ? (
            <PauseIcon aria-hidden weight="fill" />
          ) : (
            <PlayIcon aria-hidden weight="fill" />
          )}
        </Button>
        <Button
          aria-label="Next round"
          disabled={isLatest}
          onClick={() => {
            show(index + 1);
          }}
          size="icon-sm"
          title="Next round"
          variant="ghost"
        >
          <CaretRightIcon aria-hidden weight="bold" />
        </Button>
        <span className="text-xs tabular-nums" id={labelId}>
          Round {battle.round} of {lastRound}
        </span>
        {isLive && !isLatest ? (
          <Button
            className="ml-auto"
            onClick={() => {
              show(lastIndex);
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
        max={lastIndex}
        onValueChange={(value) => {
          const [next] = [value].flat();
          if (next !== undefined) {
            show(next);
          }
        }}
        value={[index]}
      />
    </div>
  );
};
