import { Checkbox } from "@western/ui/components/checkbox";
import { Label } from "@western/ui/components/label";

import { createQueuedUpdater } from "@/core/queued-update";

import { fortMapOptionsItem } from "./storage.ts";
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
};

const updateOptions = createQueuedUpdater(
  fortMapOptionsItem,
  "the map's options"
);

/** Turns parts of the map on and off, and remembers it. */
export const MapSwitches = ({
  options,
  shown,
}: {
  /** `undefined` until they have loaded. */
  options: FortMapOptions | undefined;
  /** Those that make a difference right now. */
  shown: readonly (keyof FortMapOptions)[];
}) => (
  <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
    <legend className="sr-only">Shown on the map</legend>
    {shown.map((option) => (
      <Label className="gap-1.5" key={option} title={TEXTS[option].title}>
        <Checkbox
          checked={options?.[option] ?? false}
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
  </fieldset>
);
