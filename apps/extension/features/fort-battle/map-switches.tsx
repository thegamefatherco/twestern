import { Checkbox } from "@western/ui/components/checkbox";
import { Label } from "@western/ui/components/label";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import { createQueuedUpdater } from "@/core/queued-update";

import { fortMapOptionsItem, isOnMap } from "./storage.ts";
import type { FortMapOptions } from "./storage.ts";

const TEXTS: Readonly<
  Record<keyof FortMapOptions, { label: string; title: string }>
> = {
  hasGrid: { label: "Grid", title: "Lines around every cell" },
  hasLabels: { label: "Labels", title: "The names of the sectors" },
  hasMoves: {
    label: "Moves",
    title: "Arrows from where players were a round earlier",
  },
  hasRoles: {
    label: "Roles",
    title: "Who stands out as a tank or a damage dealer",
  },
  hasTeamMoves: {
    label: "Team moves",
    title: "Where your team is about to go, and what its leaders plan",
  },
};

const updateOptions = createQueuedUpdater(
  fortMapOptionsItem,
  "the map's options"
);

/** Turns parts of the map on and off, and remembers it. */
export const MapSwitches = ({
  children,
  options,
  shown,
}: {
  /** Switches that remember their choice elsewhere. */
  children?: ReactNode;
  /** `undefined` until they have loaded. */
  options: FortMapOptions | undefined;
  /** Those that make a difference right now. */
  shown: readonly (keyof FortMapOptions)[];
}) => (
  <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
    <legend className="sr-only">Shown on the map</legend>
    {shown.map((option) => (
      <Label
        className={cn(
          "gap-1.5",
          // A narrow map has no room for them.
          option === "hasRoles" && "hidden @min-[30rem]/map:flex"
        )}
        key={option}
        title={TEXTS[option].title}
      >
        <Checkbox
          checked={isOnMap(options, option)}
          disabled={options === undefined}
          onCheckedChange={(isChecked) => {
            void updateOptions((current) => ({
              ...current,
              [option]: isChecked,
            }));
          }}
        />
        {TEXTS[option].label}
      </Label>
    ))}
    {children}
  </fieldset>
);
