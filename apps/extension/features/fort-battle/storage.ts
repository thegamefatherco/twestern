import type { FortBattlesState } from "./state.ts";

/**
 * The fort battle windows open on each game server, by host. Kept in memory only: they are full
 * of other players' details, and of no use once the browser is closed.
 */
export const fortBattlesItem = storage.defineItem<
  Record<string, FortBattlesState>
>("session:fort-battles", { fallback: {} });
