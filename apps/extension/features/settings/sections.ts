import { FaroSwitch } from "../faro/faro-switch.tsx";
import type { SettingsSection } from "../types.ts";

/** Blocks on the Settings tool, in order. Features with a switch but no screen add one here. */
export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  { component: FaroSwitch, id: "faro" },
];
