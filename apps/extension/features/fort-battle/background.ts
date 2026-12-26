import { createServerUpdater } from "../../core/queued-update.ts";
import type { BackgroundFeature } from "../types.ts";
import type { FortMap } from "./battle.ts";
import type { LiveBattle } from "./messages.ts";
import { readBattleCall, readFinishedBattle } from "./read-calls.ts";
import { updateFortBattles } from "./state.ts";
import type { FortBattlesChange } from "./state.ts";
import { fortBattlesItem } from "./storage.ts";

const updateBattles = createServerUpdater(fortBattlesItem, "the fort battles");

const applyChange = async (
  server: string,
  change: FortBattlesChange
): Promise<void> => {
  await updateBattles(server, (state = []) => updateFortBattles(state, change));
};

/** Keeps which fort battle windows are open, and forgets the battles of the others. */
export const saveBattleWindows = async (
  server: string,
  uids: readonly string[]
): Promise<void> => {
  await applyChange(server, { type: "windows", uids });
};

/** Keeps the grid of a fort whose battle window is open. */
export const saveFortMap = async (
  server: string,
  fortId: number,
  map: FortMap
): Promise<void> => {
  await applyChange(server, { fortId, map, type: "fort-map" });
};

/** Keeps the latest round of a battle in progress. */
export const saveLiveBattle = async (
  server: string,
  battle: LiveBattle
): Promise<void> => {
  await applyChange(server, { battle, type: "live" });
};

/** Keeps the results of a battle that ended while its window was open. */
export const saveFinishedBattle = async (
  server: string,
  fortId: number,
  json: string
): Promise<void> => {
  try {
    const results = readFinishedBattle(json);
    await applyChange(server, { fortId, results, type: "finished" });
  } catch (error) {
    console.error("[western] Could not read a battle's results", error);
  }
};

/** Follows battles that haven't started, and past ones, in the game's own requests. */
export const fortBattleTracking: BackgroundFeature = {
  id: "fort-battle",
  onGameCall: async (call, server) => {
    const reading = readBattleCall(call, Date.now());
    if (reading !== null) {
      await applyChange(server, reading);
    }
  },
};
