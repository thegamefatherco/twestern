import { useStorageItem } from "@/core/use-storage-item";

import { SettingSwitch } from "../settings/setting-switch.tsx";
import { recordBattlesItem } from "./storage.ts";

export const RecordingSwitch = () => (
  <SettingSwitch
    isOn={useStorageItem(recordBattlesItem)}
    label="Record fort battles"
    onChange={(isOn) => {
      void recordBattlesItem.setValue(isOn);
    }}
  >
    Saves every round of the battles you watch, so you can play them again.
    Battles you already saved stay.
  </SettingSwitch>
);
