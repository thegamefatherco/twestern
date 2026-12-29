import { FlagPennantIcon } from "@phosphor-icons/react/FlagPennant";
import { TrashIcon } from "@phosphor-icons/react/Trash";
import { XIcon } from "@phosphor-icons/react/X";
import { Button } from "@western/ui/components/button";
import { cn } from "@western/ui/lib/utils";

import type { MapPlayer } from "../fort-battle/map-layout.ts";
import { SIDE_CLASSES } from "../fort-battle/map-marker.tsx";

/** Lets a leader plan where a player should go, or take that back. */
export const PlanButtons = ({
  hasPlan,
  isPlanning,
  onChange,
  onRemove,
}: {
  /** Whether the player has a plan that they haven't followed yet. */
  hasPlan: boolean;
  isPlanning: boolean;
  onChange: (isPlanning: boolean) => void;
  onRemove: () => void;
}) => (
  <>
    {hasPlan ? (
      <Button onClick={onRemove} size="xs" variant="outline">
        <TrashIcon aria-hidden weight="bold" />
        Remove plan
      </Button>
    ) : null}
    <Button
      aria-pressed={isPlanning}
      onClick={() => {
        onChange(!isPlanning);
      }}
      size="xs"
      title="Show your team where this player should go"
      variant="outline"
    >
      <FlagPennantIcon aria-hidden weight="bold" />
      {isPlanning ? "Stop planning" : "Plan move"}
    </Button>
  </>
);

/** What to do next, while the map waits for a cell. */
export const PlanningBar = ({
  hasStarted,
  onStop,
  player: { name, side },
  sector,
}: {
  hasStarted: boolean;
  onStop: () => void;
  player: Pick<MapPlayer, "name" | "side">;
  /** Of the cell that is pointed at. */
  sector: string | undefined;
}) => (
  <div className="flex min-w-0 items-center gap-1 text-xs">
    <output className="min-w-0">
      Planning for{" "}
      <span className={cn("font-medium", SIDE_CLASSES[side])}>{name}</span>.
      Click where they should {hasStarted ? "go" : "start"}
      {sector === undefined ? "." : `: ${sector}`}
    </output>
    <Button
      aria-label="Stop planning"
      onClick={onStop}
      size="icon-xs"
      title="Stop planning"
      variant="ghost"
    >
      <XIcon aria-hidden weight="bold" />
    </Button>
  </div>
);
