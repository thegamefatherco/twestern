import { AlertSettings } from "../alerts/alert-settings.tsx";
import { FaroSwitch } from "../faro/faro-switch.tsx";
import { RecordingSwitch } from "../fort-battle/recording-switch.tsx";
import { RelayForm } from "../fort-team/relay-form.tsx";
import type { SettingsSection } from "../types.ts";
import { DataSettings } from "./data-settings.tsx";

/** Blocks on the Settings tool, in order. Features with a switch but no screen add one here. */
export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  { component: FaroSwitch, id: "faro" },
  { component: RecordingSwitch, id: "recording" },
  { component: AlertSettings, id: "alerts" },
  { component: RelayForm, id: "relay" },
  { component: DataSettings, id: "data" },
];
