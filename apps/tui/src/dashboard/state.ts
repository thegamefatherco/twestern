import type { RelayTotals } from "@western/relay-server/create-relay";

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** How many seconds the chart of messages goes back. */
export const HISTORY_LENGTH = 30;

/** The relay's use over time. In memory only, and nothing but totals. */
export interface UsageState {
  at: number;
  /** Messages per second, oldest first. */
  rates: readonly number[];
  startedAt: number;
  totals: RelayTotals;
}

export const startUsage = (totals: RelayTotals, now: number): UsageState => ({
  at: now,
  rates: Array.from({ length: HISTORY_LENGTH }, () => 0),
  startedAt: now,
  totals,
});

/** Adds the totals as of `now`. */
export const updateUsage = (
  { at, rates, startedAt, totals: before }: UsageState,
  totals: RelayTotals,
  now: number
): UsageState => {
  const seconds = Math.max(now - at, 1) / MS_PER_SECOND;
  const rate = (totals.messages - before.messages) / seconds;
  return {
    at: now,
    rates: [...rates, rate].slice(-HISTORY_LENGTH),
    startedAt,
    totals,
  };
};

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** Such as "2 d 03:04:05"; without days on the first one. */
export const formatUptime = (milliseconds: number): string => {
  const seconds = Math.max(0, Math.floor(milliseconds / MS_PER_SECOND));
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const days = Math.floor(hours / HOURS_PER_DAY);
  const clock = [
    hours % HOURS_PER_DAY,
    minutes % MINUTES_PER_HOUR,
    seconds % SECONDS_PER_MINUTE,
  ]
    .map(twoDigits)
    .join(":");
  return days === 0 ? clock : `${days} d ${clock}`;
};
