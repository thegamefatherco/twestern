import type { FortBattlesState } from "./state.ts";

/**
 * The fort battle windows open on each game server, by host, with the latest round of a battle.
 * In memory only, as the windows are gone once the browser is closed. All rounds are on the disk:
 * see `battle-store.ts`.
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
  /** The arrows that show who moved in the round. */
  hasMoves: boolean;
}

/** The same for all worlds. Only the panel writes it. */
export const fortMapOptionsItem = storage.defineItem<FortMapOptions>(
  "local:fort-map-options",
  { fallback: { hasGrid: true, hasLabels: true, hasMoves: true } }
);
