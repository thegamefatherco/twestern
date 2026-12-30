import type { HeatOptions } from "./heat.ts";
import type { FortBattlesState } from "./state.ts";

/**
 * The fort battle windows open on each game server, by host, with the latest round of a battle.
 * In memory only, as the windows are gone once the browser is closed. All rounds are on the disk:
 * see `battle-store.ts`.
 */
export const fortBattlesItem = storage.defineItem<
  Record<string, FortBattlesState>
>("session:fort-battles", { fallback: {} });

/** Whether battles are saved while they run. The same for all worlds. Only the panel writes it. */
export const recordBattlesItem = storage.defineItem<boolean>(
  "local:record-fort-battles",
  { fallback: true }
);

/** What the user can turn on and off on the map. */
export interface FortMapOptions {
  /** The lines around every cell. */
  hasGrid: boolean;
  /** The names of the sectors. */
  hasLabels: boolean;
  /** The arrows that show who moved in the round. */
  hasMoves: boolean;
  /** Who stands out as a tank or a damage dealer. Newer than the others, so it can be missing. */
  hasRoles?: boolean;
  /** Where the team is about to go. Can be missing, too. */
  hasTeamMoves?: boolean;
}

/** The same for all worlds. Only the panel writes it. */
export const fortMapOptionsItem = storage.defineItem<FortMapOptions>(
  "local:fort-map-options",
  { fallback: { hasGrid: true, hasLabels: true, hasMoves: true } }
);

/** Whether to show a part of the map. Nothing until the choices have loaded; new parts are on. */
export const isOnMap = (
  options: FortMapOptions | undefined,
  option: keyof FortMapOptions
): boolean => options !== undefined && (options[option] ?? true);

/** The heatmap on the map, and what it counts. The same for all worlds. Only the panel writes it. */
export const fortHeatOptionsItem = storage.defineItem<HeatOptions>(
  "local:fort-heat-options",
  { fallback: { isOn: false, measure: "taken", range: "until", side: null } }
);

/** What there is room for on a big screen. */
export const LAYOUT_VIEWS = ["map", "both", "table"] as const;

export type LayoutView = (typeof LAYOUT_VIEWS)[number];

/** How the map shares the room with what is next to it. */
export interface FortBattleLayout {
  /** The map's part of the width in the "map" view, in percent. Newer than the other. */
  mapOnlyShare?: number;
  /** The same in the "both" view, where the table needs more room. */
  mapShare: number;
  view: LayoutView;
}

/** The same for all worlds. Only the panel writes it. */
export const fortBattleLayoutItem = storage.defineItem<FortBattleLayout>(
  "local:fort-battle-layout",
  { fallback: { mapShare: 40, view: "both" } }
);
