import { Slider } from "@western/ui/components/slider";
import { useId, useState } from "react";

import { createQueuedUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";

import { SettingSwitch } from "../settings/setting-switch.tsx";
import { MAX_VOLUME } from "./options.ts";
import { alertOptionsItem } from "./storage.ts";

const VOLUME_STEP = 5;

const updateOptions = createQueuedUpdater(
  alertOptionsItem,
  "the alerts' settings"
);

const VolumeSlider = ({
  onChange,
  volume,
}: {
  /** Resolves to whether it was saved. */
  onChange: (volume: number) => Promise<boolean>;
  /** `undefined` until it has loaded. */
  volume: number | undefined;
}) => {
  const labelId = useId();
  /** Where the slider was moved to; null once that is stored. */
  const [draft, setDraft] = useState<number | null>(null);
  // Not earlier: with several quick steps, the volume of the first is stored after the last.
  if (draft !== null && draft === volume) {
    setDraft(null);
  }
  const shown = draft ?? volume ?? MAX_VOLUME;
  const save = async (next: number): Promise<void> => {
    if (!(await onChange(next))) {
      setDraft(null);
    }
  };
  return (
    <div className="flex flex-col gap-2 text-xs">
      <div className="flex flex-col gap-1">
        <div className="flex justify-between gap-4 leading-none">
          <span id={labelId}>Sound volume</span>
          <span className="tabular-nums">{shown}%</span>
        </div>
        <p className="text-muted-foreground">
          For the sounds you added to your alerts. The browser&apos;s own sound
          stays as it is.
        </p>
      </div>
      <Slider
        aria-labelledby={labelId}
        disabled={volume === undefined}
        max={MAX_VOLUME}
        min={0}
        onValueChange={(value) => {
          const [next] = [value].flat();
          if (next !== undefined) {
            setDraft(next);
          }
        }}
        onValueCommitted={(value) => {
          const [next] = [value].flat();
          if (next !== undefined) {
            void save(next);
          }
        }}
        step={VOLUME_STEP}
        value={[shown]}
      />
    </div>
  );
};

/** What counts for all alerts, on every world. */
export const AlertSettings = () => {
  const options = useStorageItem(alertOptionsItem);
  return (
    <>
      <SettingSwitch
        isOn={options?.isPaused}
        label="Pause alerts"
        onChange={(isPaused) => {
          void updateOptions((current) => ({ ...current, isPaused }));
        }}
      >
        Sends no notifications for any world. Your alerts stay as they are.
      </SettingSwitch>
      <VolumeSlider
        onChange={async (volume) =>
          await updateOptions((current) => ({ ...current, volume }))
        }
        volume={options?.volume}
      />
    </>
  );
};
