import { createServerUpdater } from "../../core/queued-update.ts";
import type { BackgroundFeature } from "../types.ts";
import { changeBattle, saveRound } from "./battle-store.ts";
import type { FortMap } from "./battle.ts";
import type { LiveBattle } from "./messages.ts";
import { readBattleCall, readFinishedBattle } from "./read-calls.ts";
import { updateFortBattles, windowOfFort } from "./state.ts";
import type { FortBattlesChange, FortBattlesState, SavedId } from "./state.ts";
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

const stateOf = async (server: string): Promise<FortBattlesState> => {
  const servers = await fortBattlesItem.getValue();
  return servers[server] ?? [];
};

/** Adds a round to the battle on the disk; `null` when that fails. */
const saveToDisk = async (
  server: string,
  battle: LiveBattle
): Promise<SavedId> => {
  try {
    const state = await stateOf(server);
    return await saveRound({
      at: Date.now(),
      battle,
      map: windowOfFort(state, battle.fortId)?.map ?? null,
      server,
    });
  } catch (error) {
    console.error("[western] Could not save a fort battle", error);
    return null;
  }
};

/** Shows the latest round of a battle in progress, and saves it. */
export const saveLiveBattle = async (
  server: string,
  battle: LiveBattle
): Promise<void> => {
  // Shown first, so that a problem with the disk doesn't hide it.
  await applyChange(server, { battle, type: "live" });
  const savedId = await saveToDisk(server, battle);
  await applyChange(server, {
    fortId: battle.fortId,
    savedId,
    type: "saved",
  });
};

/** The rounds in the saved battle are then known to be all there are. */
const markFinished = async (server: string, fortId: number): Promise<void> => {
  const view = windowOfFort(await stateOf(server), fortId)?.view;
  if (view?.stage === "live" && typeof view.savedId === "string") {
    await changeBattle(view.savedId, (saved) => ({
      ...saved,
      replay: { ...saved.replay, isFinished: true },
    }));
  }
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
    await markFinished(server, fortId);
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
