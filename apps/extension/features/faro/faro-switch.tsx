import { useStorageItem } from "@/core/use-storage-item";

import { SettingSwitch } from "../settings/setting-switch.tsx";
import { blockFaroItem } from "./storage.ts";

export const FaroSwitch = () => (
  <SettingSwitch
    isOn={useStorageItem(blockFaroItem)}
    label="Block Faro"
    onChange={(isOn) => {
      void blockFaroItem.setValue(isOn);
    }}
  >
    Stops the game&apos;s telemetry. Changes apply when the game reloads.
  </SettingSwitch>
);
