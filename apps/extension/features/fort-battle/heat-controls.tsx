import { Checkbox } from "@western/ui/components/checkbox";
import { Label } from "@western/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@western/ui/components/select";

import { createQueuedUpdater } from "@/core/queued-update";

import { SIDE_NAMES } from "./battle-parts.tsx";
import { BATTLE_SIDES } from "./battle.ts";
import type { BattleSide } from "./battle.ts";
import { HEAT_MEASURES, HEAT_RANGES } from "./heat.ts";
import type { HeatMeasure, HeatOptions, HeatRange } from "./heat.ts";
import { fortHeatOptionsItem } from "./storage.ts";

const MEASURE_NAMES: Readonly<Record<HeatMeasure, string>> = {
  dealt: "Damage dealt from",
  taken: "Damage taken",
  targeted: "Times targeted",
};

const RANGE_NAMES: Readonly<Record<HeatRange, string>> = {
  battle: "Whole battle",
  round: "This round",
  until: "Up to this round",
};

type SideChoice = BattleSide | "both";

interface Choice<Value extends string> {
  label: string;
  value: Value;
}

const MEASURES = HEAT_MEASURES.map((value): Choice<HeatMeasure> => ({
  label: MEASURE_NAMES[value],
  value,
}));
const RANGES = HEAT_RANGES.map((value): Choice<HeatRange> => ({
  label: RANGE_NAMES[value],
  value,
}));
const SIDES: readonly Choice<SideChoice>[] = [
  { label: "Both sides", value: "both" },
  ...BATTLE_SIDES.map((value) => ({ label: SIDE_NAMES[value], value })),
];

const updateOptions = createQueuedUpdater(
  fortHeatOptionsItem,
  "the heatmap's options"
);

const change = (changed: Partial<HeatOptions>): void => {
  void updateOptions((current) => ({ ...current, ...changed }));
};

/** Turns the heatmap on and off, next to the map's other switches. */
export const HeatSwitch = ({
  options,
}: {
  /** `undefined` until they have loaded. */
  options: HeatOptions | undefined;
}) => (
  <Label className="gap-1.5" title="Where most of the shots and damage were">
    <Checkbox
      checked={options?.isOn ?? false}
      disabled={options === undefined}
      onCheckedChange={(isOn) => {
        change({ isOn });
      }}
    />
    Heatmap
  </Label>
);

const ChoiceSelect = <Value extends string>({
  choices,
  label,
  onChange,
  value,
}: {
  choices: readonly Choice<Value>[];
  label: string;
  onChange: (value: Value) => void;
  value: Value;
}) => (
  <Select
    items={choices}
    onValueChange={(next: Value | null) => {
      if (next !== null) {
        onChange(next);
      }
    }}
    value={value}
  >
    <SelectTrigger aria-label={label} size="sm" title={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {choices.map((choice) => (
        <SelectItem key={choice.value} value={choice.value}>
          {choice.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/** What the heatmap counts, for whom and in which rounds. */
export const HeatControls = ({
  options: { measure, range, side },
}: {
  options: HeatOptions;
}) => (
  <div className="flex flex-wrap gap-1.5">
    <ChoiceSelect
      choices={MEASURES}
      label="What the heatmap shows"
      onChange={(next) => {
        change({ measure: next });
      }}
      value={measure}
    />
    <ChoiceSelect
      choices={SIDES}
      label="Whose cells count"
      onChange={(next) => {
        change({ side: next === "both" ? null : next });
      }}
      value={side ?? "both"}
    />
    <ChoiceSelect
      choices={RANGES}
      label="Which rounds count"
      onChange={(next) => {
        change({ range: next });
      }}
      value={range}
    />
  </div>
);
