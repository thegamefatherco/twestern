import type { AlertRule } from "./rules.ts";

/** What the user set for all alerts together. */
export interface AlertOptions {
  isPaused: boolean;
  /** Of the user's own sounds, in percent. The browser's sound can't be changed. */
  volume: number;
}

export const MAX_VOLUME = 100;

export const DEFAULT_ALERT_OPTIONS: AlertOptions = {
  isPaused: false,
  volume: MAX_VOLUME,
};

/**
 * The alerts to check; none while they are paused. So a pause does the same as turning all of them
 * off: what is still true after it is reported then.
 */
export const rulesToCheck = (
  { isPaused }: AlertOptions,
  rules: readonly AlertRule[] = []
): readonly AlertRule[] => (isPaused ? [] : rules);
