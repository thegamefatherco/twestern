import type { FortBattlesState } from "./state.ts";

/**
 * The fort battle windows open on each game server, by host, with the rounds recorded so far.
 * Kept in memory only: they are full of other players' details, and of no use once the browser
 * is closed.
 */
export const fortBattlesItem = storage.defineItem<
  Record<string, FortBattlesState>
>("session:fort-battles", { fallback: {} });

/** What the user can turn on and off on the map. */
export interface FortMapOptions {
  /** The lines around every cell. */
  hasGrid: boolean;
  /** The names of the sectors. */
  hasLabels: boolean;
  /** The lines that show who moved in the round. */
  hasMoves: boolean;
}

/** The same for all worlds. Only the panel writes it. */
export const fortMapOptionsItem = storage.defineItem<FortMapOptions>(
  "local:fort-map-options",
  { fallback: { hasGrid: true, hasLabels: true, hasMoves: true } }
);
