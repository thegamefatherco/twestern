import type { UpcomingBattle } from "./state.ts";

/**
 * The fort battles the player joined on each game server, by host. On the disk, so that reminders
 * still come after the browser was closed. Only the background writes it.
 */
export const upcomingBattlesItem = storage.defineItem<
  Record<string, UpcomingBattle[]>
>("local:upcoming-battles", { fallback: {} });
