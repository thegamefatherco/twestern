import { DEFAULT_ALERT_OPTIONS } from "./options.ts";
import type { AlertOptions } from "./options.ts";
import type { AlertRule } from "./rules.ts";
import type { AlertSound } from "./sound-file.ts";
import type { AlertState } from "./update-alerts.ts";

/** Each game server's alerts, by host. Only the Alerts screen writes them. */
export const alertRulesItem = storage.defineItem<Record<string, AlertRule[]>>(
  "local:alerts",
  { fallback: {} }
);

/**
 * What was already reported on each game server, by host. Only the background writes it: kept
 * apart from the rules, so the two never overwrite each other.
 */
export const alertStateItem = storage.defineItem<Record<string, AlertState>>(
  "local:alert-state",
  { fallback: {} }
);

/** The same for all worlds. Only the panel writes it. */
export const alertOptionsItem = storage.defineItem<AlertOptions>(
  "local:alert-options",
  { fallback: DEFAULT_ALERT_OPTIONS }
);

/** The user's sounds by id, shared by all worlds. Only the Alerts screen writes them. */
export const alertSoundsItem = storage.defineItem<Record<string, AlertSound>>(
  "local:alert-sounds",
  { fallback: {} }
);
